import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { SupabaseClient, User as SupabaseAuthUser } from '@supabase/supabase-js';
import { ensureSupabaseClient, getSupabaseClientSync } from '../supabase';
import { trackGa4Event } from '../services/ga4';
import {
  AdminUserOverview,
  BookmarkRecord,
  DownloadRecord,
  MaterialRequestInput,
  StudentClass,
  StudentProfile,
  StudyMaterial,
} from '../types';
import { normalizeAdminEmail, validateAdminLoginInput } from '../utils/adminAuth';
import { formatStudentAuthError, isStudentAccountComplete, isValidCity, isValidMobileNumber } from '../utils/studentAuth';
import { apiUrl } from '../utils/apiUrl';

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  getIdToken: () => Promise<string>;
}

export interface PendingAction {
  type: 'download' | 'bookmark' | 'return';
  material?: StudyMaterial;
}

export interface EmailSignUpInput {
  name: string;
  email: string;
  mobileNumber: string;
  studentClass: StudentClass;
  city: string;
  password: string;
}

export interface GoogleCompletionInput {
  mobileNumber: string;
  studentClass?: StudentClass;
  city?: string;
}

export type SignInModalStep = 'auth' | 'complete-google-profile';

export interface AdminUserWithDownloads extends AdminUserOverview {
  downloads: DownloadRecord[];
  isAdminAccount?: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  studentProfile: StudentProfile | null;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  isAdmin: boolean;
  adminChecked: boolean;
  adminToken: string | null;
  adminUsername: string | null;
  adminSetupRequired: boolean;
  adminEnvManaged: boolean;
  downloads: DownloadRecord[];
  bookmarks: BookmarkRecord[];
  lockerLoading: boolean;
  pendingAction: PendingAction | null;
  signInModalOpen: boolean;
  signInStep: SignInModalStep;
  recentRedirectMaterialId: string | null;
  clearRedirectNotice: () => void;
  setReturnHandler: (
    handler: ((material: StudyMaterial, actionType: PendingAction['type']) => void) | null,
  ) => void;
  setAuthRouteHandler: (
    handler: ((step: SignInModalStep, material?: StudyMaterial) => void) | null,
  ) => void;
  setPostSignupDownloadHandler: (
    handler: ((material?: StudyMaterial, actionType?: PendingAction['type']) => void) | null,
  ) => void;
  setPendingMaterialResolver: (
    resolver: ((slugOrId: string) => StudyMaterial | undefined) | null,
  ) => void;
  openSignInModal: (action?: PendingAction) => void;
  closeSignInModal: () => void;
  clearAuthError: () => void;
  setPendingMaterialFromRoute: (material: StudyMaterial | undefined) => void;
  signInWithGoogle: () => Promise<void>;
  signUpWithEmail: (input: EmailSignUpInput) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signInAsAdminWithEmail: (email: string, password: string) => Promise<void>;
  claimAdminPassword: (email: string, password: string) => Promise<void>;
  configureAdminPassword: (newPassword: string) => Promise<void>;
  sendStudentPasswordReset: (email: string) => Promise<void>;
  fetchAdminUsersWithDownloads: () => Promise<AdminUserWithDownloads[]>;
  completeGoogleOnboarding: (input: GoogleCompletionInput) => Promise<void>;
  signOutUser: () => Promise<void>;
  downloadMaterialPdf: (material: StudyMaterial) => Promise<boolean>;
  toggleBookmark: (material: StudyMaterial) => Promise<boolean>;
  isBookmarked: (materialId: string) => boolean;
  deleteDownloadRecord: (downloadId: string) => Promise<void>;
  submitMaterialRequest: (input: MaterialRequestInput) => Promise<{ persistedToCloud: boolean }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120) || 'item';
}

function mapAuthErrorMessage(error: unknown, fallback: string): string {
  return formatStudentAuthError(error, fallback);
}

function toTimestampMs(isoOrMs: unknown): number {
  if (typeof isoOrMs === 'number' && Number.isFinite(isoOrMs)) return isoOrMs;
  if (typeof isoOrMs === 'string') {
    const parsed = Date.parse(isoOrMs);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return Date.now();
}

function extractSupabaseUserDisplay(supaUser: SupabaseAuthUser): {
  displayName: string;
  photoURL?: string;
  authProvider: StudentProfile['authProvider'];
  hasPassword: boolean;
  mobileNumber?: string;
  studentClass?: StudentClass;
  city?: string;
} {
  const meta = (supaUser.user_metadata || {}) as Record<string, unknown>;
  const appProviders = Array.isArray(supaUser.app_metadata?.providers)
    ? supaUser.app_metadata.providers.map((p) => String(p).toLowerCase())
    : typeof supaUser.app_metadata?.provider === 'string'
      ? [supaUser.app_metadata.provider.toLowerCase()]
      : [];
  const idProviders = Array.isArray(supaUser.identities)
    ? supaUser.identities.map((id) => String(id.provider || '').toLowerCase())
    : [];
  const providerSet = new Set([...appProviders, ...idProviders]);
  const hasGoogle = providerSet.has('google');
  const hasEmail = providerSet.has('email') || providerSet.has('password');
  const authProvider: StudentProfile['authProvider'] =
    hasGoogle && hasEmail ? 'google+password' : hasGoogle ? 'google' : 'password';

  const displayName = String(
    meta.full_name ||
      meta.name ||
      meta.display_name ||
      supaUser.email?.split('@')[0] ||
      'JEE Aspirant',
  ).slice(0, 120);
  const photoURL =
    typeof meta.avatar_url === 'string'
      ? meta.avatar_url.slice(0, 512)
      : typeof meta.picture === 'string'
        ? meta.picture.slice(0, 512)
        : undefined;

  const mobileNumber = isValidMobileNumber(meta.mobile_number)
    ? meta.mobile_number.trim()
    : undefined;
  const studentClass =
    meta.student_class === '11th' || meta.student_class === '12th' || meta.student_class === '12th +'
      ? meta.student_class
      : undefined;
  const city = isValidCity(meta.city) ? String(meta.city).trim() : undefined;

  return {
    displayName,
    photoURL,
    authProvider,
    hasPassword: hasEmail,
    mobileNumber,
    studentClass,
    city,
  };
}

function buildSupabaseAuthUser(
  supaUser: SupabaseAuthUser,
  getToken: () => Promise<string>,
): AuthUser {
  const info = extractSupabaseUserDisplay(supaUser);
  return {
    uid: supaUser.id,
    email: supaUser.email ?? null,
    displayName: info.displayName,
    photoURL: info.photoURL ?? null,
    getIdToken: getToken,
  };
}

function parseSupabaseStudentRow(
  uid: string,
  row: Record<string, unknown>,
  fallbackEmail: string,
  fallbackName: string,
  fallbackProvider: StudentProfile['authProvider'],
): StudentProfile {
  return {
    uid,
    displayName: String(row.display_name || row.displayName || fallbackName || 'JEE Aspirant'),
    email: String(row.email || fallbackEmail || ''),
    mobileNumber:
      typeof (row.mobile_number ?? row.mobileNumber) === 'string'
        ? String(row.mobile_number ?? row.mobileNumber)
        : undefined,
    studentClass:
      (row.student_class ?? row.studentClass) === '11th' ||
      (row.student_class ?? row.studentClass) === '12th' ||
      (row.student_class ?? row.studentClass) === '12th +'
        ? ((row.student_class ?? row.studentClass) as StudentClass)
        : undefined,
    city: typeof row.city === 'string' ? row.city : undefined,
    authProvider:
      (row.auth_provider ?? row.authProvider) === 'google' ||
      (row.auth_provider ?? row.authProvider) === 'password' ||
      (row.auth_provider ?? row.authProvider) === 'google+password'
        ? ((row.auth_provider ?? row.authProvider) as StudentProfile['authProvider'])
        : fallbackProvider,
    passwordConfigured: Boolean(row.password_configured ?? row.passwordConfigured),
    profileCompleted: Boolean(row.profile_completed ?? row.profileCompleted),
    photoURL:
      typeof (row.photo_url ?? row.photoURL) === 'string'
        ? String(row.photo_url ?? row.photoURL)
        : undefined,
  };
}

async function fetchOrCreateSupabaseProfile(
  supabase: SupabaseClient,
  supaUser: SupabaseAuthUser,
): Promise<StudentProfile> {
  const info = extractSupabaseUserDisplay(supaUser);
  const email = (supaUser.email || '').slice(0, 254);

  const { data: existingRow } = await supabase
    .from('students')
    .select('*')
    .eq('uid', supaUser.id)
    .maybeSingle();

  if (existingRow) {
    const mergedProvider: StudentProfile['authProvider'] =
      existingRow.auth_provider === 'password' && info.authProvider === 'google'
        ? 'google+password'
        : ((existingRow.auth_provider as StudentProfile['authProvider']) || info.authProvider);
    await supabase
      .from('students')
      .update({
        last_login_at: new Date().toISOString(),
        ...(info.photoURL ? { photo_url: info.photoURL } : {}),
        auth_provider: mergedProvider,
      })
      .eq('uid', supaUser.id);
    return parseSupabaseStudentRow(
      supaUser.id,
      { ...existingRow, auth_provider: mergedProvider },
      email,
      info.displayName,
      info.authProvider,
    );
  }

  const profileCompleted = Boolean(info.mobileNumber);
  const newRow = {
    uid: supaUser.id,
    display_name: info.displayName,
    email: email || `${supaUser.id}@jeestudio.local`,
    mobile_number: info.mobileNumber || null,
    student_class: info.studentClass || null,
    city: info.city || null,
    auth_provider: info.authProvider,
    password_configured: info.hasPassword,
    profile_completed: profileCompleted,
    photo_url: info.photoURL || null,
    last_login_at: new Date().toISOString(),
  };

  await supabase.from('students').upsert(newRow, { onConflict: 'uid' });
  return parseSupabaseStudentRow(supaUser.id, newRow, email, info.displayName, info.authProvider);
}

async function syncStudentProfileToServer(
  accessToken: string,
  profile: StudentProfile,
  password?: string,
): Promise<void> {
  if (!accessToken) return;
  try {
    await fetch(apiUrl('/api/students/sync'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        displayName: profile.displayName,
        email: profile.email,
        mobileNumber: profile.mobileNumber,
        studentClass: profile.studentClass,
        city: profile.city,
        authProvider: profile.authProvider,
        passwordConfigured: profile.passwordConfigured,
        profileCompleted: profile.profileCompleted,
        password,
      }),
    });
  } catch {
    // Non-blocking sync
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [downloads, setDownloads] = useState<DownloadRecord[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>([]);
  const [lockerLoading, setLockerLoading] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [signInModalOpen, setSignInModalOpen] = useState(false);
  const [signInStep, setSignInStep] = useState<SignInModalStep>('auth');
  const [recentRedirectMaterialId, setRecentRedirectMaterialId] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string | null>(null);
  const [adminSetupRequired, setAdminSetupRequired] = useState(false);
  const [adminEnvManaged, setAdminEnvManaged] = useState(false);
  const [adminChecked, setAdminChecked] = useState(false);
  const isAdmin = Boolean(adminToken);

  const studentTokenRef = useRef<string | null>(null);
  const userRef = useRef<AuthUser | null>(null);
  userRef.current = user;

  const returnHandlerRef = useRef<
    ((material: StudyMaterial, actionType: PendingAction['type']) => void) | null
  >(null);
  const authRouteHandlerRef = useRef<
    ((step: SignInModalStep, material?: StudyMaterial) => void) | null
  >(null);
  const postSignupDownloadHandlerRef = useRef<
    ((material?: StudyMaterial, actionType?: PendingAction['type']) => void) | null
  >(null);
  const pendingMaterialResolverRef = useRef<
    ((slugOrId: string) => StudyMaterial | undefined) | null
  >(null);

  const getCurrentAccessToken = useCallback(async (): Promise<string> => {
    const supabase = getSupabaseClientSync();
    if (supabase) {
      const { data } = await supabase.auth.getSession();
      if (data.session?.access_token) {
        studentTokenRef.current = data.session.access_token;
        return data.session.access_token;
      }
    }
    return studentTokenRef.current || '';
  }, []);

  const setReturnHandler = useCallback(
    (handler: ((material: StudyMaterial, actionType: PendingAction['type']) => void) | null) => {
      returnHandlerRef.current = handler;
    },
    [],
  );

  const setAuthRouteHandler = useCallback(
    (handler: ((step: SignInModalStep, material?: StudyMaterial) => void) | null) => {
      authRouteHandlerRef.current = handler;
    },
    [],
  );

  const setPostSignupDownloadHandler = useCallback(
    (handler: ((material?: StudyMaterial, actionType?: PendingAction['type']) => void) | null) => {
      postSignupDownloadHandlerRef.current = handler;
    },
    [],
  );

  const setPendingMaterialResolver = useCallback(
    (resolver: ((slugOrId: string) => StudyMaterial | undefined) | null) => {
      pendingMaterialResolverRef.current = resolver;
    },
    [],
  );

  const setPendingMaterialFromRoute = useCallback((material: StudyMaterial | undefined) => {
    if (!material) return;
    setPendingAction((prev) => prev || { type: 'download', material });
    try {
      window.sessionStorage.setItem('jeestudio_pending_material_slug', material.slug);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const clearRedirectNotice = useCallback(() => {
    setRecentRedirectMaterialId(null);
  }, []);

  const loadLockerData = useCallback(
    async (uid: string, tokenOverride?: string) => {
      setLockerLoading(true);
      try {
        const supabase = getSupabaseClientSync();
        if (supabase) {
          const [dlRes, bmRes] = await Promise.all([
            supabase
              .from('student_downloads')
              .select('*')
              .eq('user_id', uid)
              .order('downloaded_at', { ascending: false })
              .limit(50),
            supabase
              .from('student_bookmarks')
              .select('*')
              .eq('user_id', uid)
              .order('saved_at', { ascending: false })
              .limit(50),
          ]);

          if (!dlRes.error && Array.isArray(dlRes.data)) {
            setDownloads(
              dlRes.data.map((row) => ({
                downloadId: String(row.download_id),
                userId: String(row.user_id || uid),
                materialId: String(row.material_id || ''),
                materialTitle: String(row.material_title || ''),
                materialType: row.material_type,
                subject: row.subject,
                examTrack: row.exam_track,
                downloadedAtMs: toTimestampMs(row.downloaded_at),
              })),
            );
          }

          if (!bmRes.error && Array.isArray(bmRes.data)) {
            setBookmarks(
              bmRes.data.map((row) => ({
                bookmarkId: String(row.bookmark_id),
                userId: String(row.user_id || uid),
                materialId: String(row.material_id || ''),
                materialTitle: String(row.material_title || ''),
                materialType: row.material_type,
                subject: row.subject,
                examTrack: row.exam_track,
                savedAtMs: toTimestampMs(row.saved_at),
              })),
            );
          }
          if (!dlRes.error || !bmRes.error) {
            return;
          }
        }

        const token = tokenOverride || (await getCurrentAccessToken());
        if (!token) return;
        const resp = await fetch(apiUrl('/api/students/me'), {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (resp.ok) {
          const data = (await resp.json()) as {
            downloads?: DownloadRecord[];
            bookmarks?: BookmarkRecord[];
          };
          if (Array.isArray(data.downloads)) setDownloads(data.downloads);
          if (Array.isArray(data.bookmarks)) setBookmarks(data.bookmarks);
        }
      } catch {
        // Non-blocking locker refresh
      } finally {
        setLockerLoading(false);
      }
    },
    [getCurrentAccessToken],
  );

  useEffect(() => {
    let active = true;
    fetch(apiUrl('/api/admin/status'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { setupRequired?: boolean; envManaged?: boolean } | null) => {
        if (!active || !data) return;
        setAdminSetupRequired(Boolean(data.setupRequired));
        setAdminEnvManaged(Boolean(data.envManaged));
      })
      .catch(() => {
        // Ignore network errors on startup
      })
      .finally(() => {
        if (active) setAdminChecked(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    let unsubscribeAuth: (() => void) | null = null;

    if (typeof window !== 'undefined') {
      try {
        const currentUrl = new URL(window.location.href);
        const hashParams = new URLSearchParams(currentUrl.hash.replace(/^#/, ''));
        const errCode =
          currentUrl.searchParams.get('error') || hashParams.get('error') || '';
        const errDesc =
          currentUrl.searchParams.get('error_description') ||
          hashParams.get('error_description') ||
          '';
        if (errCode || errDesc) {
          const msg = decodeURIComponent(errDesc || errCode).replace(/\+/g, ' ').trim();
          setAuthError(
            formatStudentAuthError(
              new Error(msg || 'Google Sign-In could not be completed.'),
              'Google Sign-In could not be completed. Please try manual registration or verify Supabase Google OAuth settings.',
            ),
          );
          currentUrl.searchParams.delete('error');
          currentUrl.searchParams.delete('error_code');
          currentUrl.searchParams.delete('error_description');
          window.history.replaceState(
            {},
            '',
            `${currentUrl.pathname}${currentUrl.search}`,
          );
        }
      } catch {
        // Ignore URL parsing issues
      }
    }

    const hydrateSupabaseUser = async (
      supabase: SupabaseClient,
      supaUser: SupabaseAuthUser | null,
      accessToken?: string,
    ) => {
      if (!mounted) return;
      if (!supaUser) {
        studentTokenRef.current = null;
        setUser(null);
        setStudentProfile(null);
        setDownloads([]);
        setBookmarks([]);
        setAuthReady(true);
        return;
      }

      if (accessToken) {
        studentTokenRef.current = accessToken;
      }
      const nextUser = buildSupabaseAuthUser(supaUser, getCurrentAccessToken);
      setUser(nextUser);
      setAuthReady(true);

      try {
        const profile = await fetchOrCreateSupabaseProfile(supabase, supaUser);
        if (!mounted) return;
        setStudentProfile(profile);
        const token = accessToken || (await getCurrentAccessToken());
        void syncStudentProfileToServer(token, profile);
        void loadLockerData(supaUser.id, token);
      } catch (err) {
        console.error(err);
      }
    };

    void ensureSupabaseClient().then(async (supabase) => {
      if (!mounted) return;
      if (!supabase) {
        setAuthReady(true);
        return;
      }

      const { data } = await supabase.auth.getSession();
      await hydrateSupabaseUser(
        supabase,
        data.session?.user ?? null,
        data.session?.access_token,
      );

      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
        void hydrateSupabaseUser(
          supabase,
          session?.user ?? null,
          session?.access_token,
        );
      });
      unsubscribeAuth = () => listener.subscription.unsubscribe();
    });

    return () => {
      mounted = false;
      unsubscribeAuth?.();
    };
  }, [getCurrentAccessToken, loadLockerData]);

  const executePdfDownload = useCallback(
    async (material: StudyMaterial, activeUser: AuthUser): Promise<boolean> => {
      const { deliverMaterialDownload } = await import('../services/pdfGenerator');
      await deliverMaterialDownload(material);

      const uid = activeUser.uid;
      const downloadId = sanitizeId(`dl-${material.id}-${Date.now()}`);
      const nowMs = Date.now();
      const newRecord: DownloadRecord = {
        downloadId,
        userId: uid,
        materialId: material.id.slice(0, 80),
        materialTitle: material.title.slice(0, 160),
        materialType: material.materialType,
        subject: material.subject,
        examTrack: material.examTrack,
        downloadedAtMs: nowMs,
      };

      setDownloads((prev) => [newRecord, ...prev.filter((d) => d.downloadId !== downloadId)]);

      try {
        const supabase = getSupabaseClientSync();
        if (supabase) {
          await supabase.from('student_downloads').upsert(
            {
              download_id: downloadId,
              user_id: uid,
              material_id: newRecord.materialId,
              material_title: newRecord.materialTitle,
              material_type: newRecord.materialType,
              subject: newRecord.subject,
              exam_track: newRecord.examTrack,
              downloaded_at: new Date(nowMs).toISOString(),
            },
            { onConflict: 'download_id' },
          );
        }

        const token = await activeUser.getIdToken();
        if (token) {
          void fetch(apiUrl('/api/students/downloads'), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              downloadId,
              materialId: newRecord.materialId,
              materialTitle: newRecord.materialTitle,
              materialType: newRecord.materialType,
              subject: newRecord.subject,
              examTrack: newRecord.examTrack,
            }),
          }).catch(() => {});
        }

        trackGa4Event('file_download', {
          file_name: material.filename,
          material_id: material.id,
          material_type: material.materialType,
          subject: material.subject,
          exam_track: material.examTrack,
          authenticated: true,
        });
        return true;
      } catch (error) {
        setAuthError(formatStudentAuthError(error, 'Could not save download history.'));
        return true;
      }
    },
    [],
  );

  const executeBookmarkToggle = useCallback(
    async (material: StudyMaterial, activeUser: AuthUser): Promise<boolean> => {
      const uid = activeUser.uid;
      const bookmarkId = sanitizeId(`bm-${material.id}`);
      const alreadySaved = bookmarks.some((b) => b.materialId === material.id);

      try {
        const supabase = getSupabaseClientSync();
        if (supabase) {
          if (alreadySaved) {
            await supabase
              .from('student_bookmarks')
              .delete()
              .eq('user_id', uid)
              .eq('material_id', material.id);
          } else {
            await supabase.from('student_bookmarks').upsert(
              {
                bookmark_id: bookmarkId,
                user_id: uid,
                material_id: material.id.slice(0, 80),
                material_title: material.title.slice(0, 160),
                material_type: material.materialType,
                subject: material.subject,
                exam_track: material.examTrack,
                saved_at: new Date().toISOString(),
              },
              { onConflict: 'bookmark_id' },
            );
          }
        }

        const token = await activeUser.getIdToken();
        if (token) {
          const resp = await fetch(apiUrl('/api/students/bookmarks/toggle'), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              bookmarkId,
              materialId: material.id.slice(0, 80),
              materialTitle: material.title.slice(0, 160),
              materialType: material.materialType,
              subject: material.subject,
              examTrack: material.examTrack,
            }),
          });
          if (resp.ok) {
            const data = (await resp.json()) as {
              bookmarked?: boolean;
              bookmarks?: BookmarkRecord[];
            };
            if (Array.isArray(data.bookmarks)) {
              setBookmarks(data.bookmarks);
            }
          }
        } else {
          setBookmarks((prev) =>
            alreadySaved
              ? prev.filter((b) => b.materialId !== material.id)
              : [
                  {
                    bookmarkId,
                    userId: uid,
                    materialId: material.id.slice(0, 80),
                    materialTitle: material.title.slice(0, 160),
                    materialType: material.materialType,
                    subject: material.subject,
                    examTrack: material.examTrack,
                    savedAtMs: Date.now(),
                  },
                  ...prev,
                ],
          );
        }

        if (supabase) {
          setBookmarks((prev) =>
            alreadySaved
              ? prev.filter((b) => b.materialId !== material.id)
              : [
                  {
                    bookmarkId,
                    userId: uid,
                    materialId: material.id.slice(0, 80),
                    materialTitle: material.title.slice(0, 160),
                    materialType: material.materialType,
                    subject: material.subject,
                    examTrack: material.examTrack,
                    savedAtMs: Date.now(),
                  },
                  ...prev.filter((b) => b.materialId !== material.id),
                ],
          );
        }

        trackGa4Event('bookmark_material', {
          action: alreadySaved ? 'remove' : 'add',
          material_id: material.id,
          subject: material.subject,
        });
        return !alreadySaved;
      } catch (error) {
        setAuthError(formatStudentAuthError(error, 'Could not update bookmark right now.'));
        return alreadySaved;
      }
    },
    [bookmarks],
  );

  const finalizeAuthRedirect = useCallback(
    async (activeUser: AuthUser, actionToRun: PendingAction | null) => {
      setSignInModalOpen(false);
      setSignInStep('auth');
      setPendingAction(null);

      let targetMaterial = actionToRun?.material;
      if (!targetMaterial) {
        try {
          const savedSlug = window.sessionStorage.getItem('jeestudio_pending_material_slug');
          if (savedSlug) {
            targetMaterial = pendingMaterialResolverRef.current?.(savedSlug);
            if (!targetMaterial) {
              const { JEE_MATERIALS } = await import('../data/jeeMaterialsData');
              targetMaterial = JEE_MATERIALS.find(
                (m) => m.slug === savedSlug || m.id === savedSlug,
              );
            }
          }
        } catch {
          // Ignore lookup error
        }
      }

      try {
        window.sessionStorage.removeItem('jeestudio_pending_material_slug');
      } catch {
        // Ignore storage errors
      }

      if (targetMaterial) {
        setRecentRedirectMaterialId(targetMaterial.id);
        const actionType = actionToRun?.type || 'download';
        if (actionType === 'download') {
          await executePdfDownload(targetMaterial, activeUser);
        } else if (actionType === 'bookmark') {
          await executeBookmarkToggle(targetMaterial, activeUser);
        }

        if (postSignupDownloadHandlerRef.current) {
          postSignupDownloadHandlerRef.current(targetMaterial, actionType);
        } else {
          returnHandlerRef.current?.(targetMaterial, actionType);
        }
      } else if (postSignupDownloadHandlerRef.current) {
        postSignupDownloadHandlerRef.current(undefined, undefined);
      }
    },
    [executeBookmarkToggle, executePdfDownload],
  );

  const openSignInModal = useCallback(
    (action?: PendingAction) => {
      setAuthError(null);
      setPendingAction(action || null);
      if (action?.material) {
        try {
          window.sessionStorage.setItem('jeestudio_pending_material_slug', action.material.slug);
        } catch {
          // Ignore storage errors
        }
      }

      const needsStep2 = Boolean(
        userRef.current &&
          (!studentProfile?.profileCompleted || !studentProfile?.mobileNumber),
      );
      const nextStep: SignInModalStep = needsStep2 ? 'complete-google-profile' : 'auth';
      setSignInStep(nextStep);

      if (authRouteHandlerRef.current) {
        authRouteHandlerRef.current(nextStep, action?.material);
      } else {
        setSignInModalOpen(true);
      }
    },
    [studentProfile?.mobileNumber, studentProfile?.profileCompleted],
  );

  const closeSignInModal = useCallback(() => {
    setSignInModalOpen(false);
    setSignInStep('auth');
    setPendingAction(null);
    setAuthError(null);
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const supabase = await ensureSupabaseClient();
      if (!supabase) {
        setAuthError(
          'Google Sign-In requires Supabase configuration (SUPABASE_URL and SUPABASE_ANON_KEY). Use the manual student sign-up form below or add your Supabase credentials.',
        );
        return;
      }

      trackGa4Event('login', { method: 'google', role: 'student' });
      let redirectTo: string | undefined;
      if (typeof window !== 'undefined') {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('error');
        cleanUrl.searchParams.delete('error_code');
        cleanUrl.searchParams.delete('error_description');
        cleanUrl.hash = '';
        redirectTo = `${cleanUrl.origin}${cleanUrl.pathname}${cleanUrl.search}`;
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });
      if (error) throw error;
    } catch (error) {
      setAuthError(mapAuthErrorMessage(error, 'Unable to start Google Sign-In with Supabase.'));
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const completeGoogleOnboarding = useCallback(
    async (input: GoogleCompletionInput) => {
      const currentUser = userRef.current;
      if (!currentUser || !currentUser.email) {
        setAuthError('Session expired. Please sign in again.');
        setSignInStep('auth');
        return;
      }

      const cleanMobile = input.mobileNumber.trim();
      if (!isValidMobileNumber(cleanMobile)) {
        setAuthError('Please enter a valid 10-digit mobile number.');
        return;
      }

      setAuthBusy(true);
      setAuthError(null);
      try {
        const supabase = await ensureSupabaseClient();
        const baseDisplayName = (
          currentUser.displayName ||
          currentUser.email.split('@')[0] ||
          'JEE Aspirant'
        ).slice(0, 120);
        const authProviderValue = studentProfile?.authProvider || 'google';
        const hasPassword = Boolean(studentProfile?.passwordConfigured);

        if (supabase) {
          const { error: upsertErr } = await supabase.from('students').upsert(
            {
              uid: currentUser.uid,
              display_name: baseDisplayName,
              email: currentUser.email,
              mobile_number: cleanMobile,
              student_class: input.studentClass || studentProfile?.studentClass || null,
              city: isValidCity(input.city)
                ? input.city.trim().slice(0, 80)
                : studentProfile?.city || null,
              auth_provider: authProviderValue,
              password_configured: hasPassword,
              profile_completed: true,
              photo_url: currentUser.photoURL || null,
              last_login_at: new Date().toISOString(),
            },
            { onConflict: 'uid' },
          );
          if (upsertErr) throw upsertErr;
        }

        const syncedProfile: StudentProfile = {
          uid: currentUser.uid,
          displayName: baseDisplayName,
          email: currentUser.email,
          mobileNumber: cleanMobile,
          studentClass: input.studentClass || studentProfile?.studentClass,
          city: (isValidCity(input.city) ? input.city.trim() : undefined) || studentProfile?.city,
          authProvider: authProviderValue,
          passwordConfigured: hasPassword,
          profileCompleted: true,
          photoURL: currentUser.photoURL || undefined,
        };
        setStudentProfile(syncedProfile);
        const token = await currentUser.getIdToken();
        await syncStudentProfileToServer(token, syncedProfile);

        trackGa4Event('sign_up', {
          method: authProviderValue,
          student_class: input.studentClass || 'unspecified',
        });

        await finalizeAuthRedirect(currentUser, pendingAction);
      } catch (error) {
        setAuthError(
          mapAuthErrorMessage(error, 'Could not complete your student profile setup.'),
        );
      } finally {
        setAuthBusy(false);
      }
    },
    [finalizeAuthRedirect, pendingAction, studentProfile],
  );

  const signUpWithEmail = useCallback(
    async (input: EmailSignUpInput) => {
      const cleanName = input.name.trim();
      const cleanEmail = input.email.trim().toLowerCase();
      const cleanMobile = input.mobileNumber.trim();
      const cleanCity = input.city.trim();

      if (cleanName.length < 2) {
        setAuthError('Please enter your full name.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setAuthError('Please enter a valid email address.');
        return;
      }
      if (!/^[+0-9\s\-]{7,20}$/.test(cleanMobile)) {
        setAuthError('Please enter a valid mobile number (7–15 digits).');
        return;
      }
      if (cleanCity.length < 2) {
        setAuthError('Please enter your city.');
        return;
      }
      if (input.password.length < 6) {
        setAuthError('Please create a password with at least 6 characters.');
        return;
      }

      setAuthBusy(true);
      setAuthError(null);
      try {
        const supabase = await ensureSupabaseClient();
        if (supabase) {
          const { data, error } = await supabase.auth.signUp({
            email: cleanEmail,
            password: input.password,
            options: {
              data: {
                display_name: cleanName.slice(0, 120),
                full_name: cleanName.slice(0, 120),
                mobile_number: cleanMobile,
                student_class: input.studentClass,
                city: cleanCity.slice(0, 80),
              },
            },
          });
          if (error) throw error;
          if (!data.user) {
            throw new Error('Unable to create your Supabase student account.');
          }

          if (!data.session) {
            setAuthError(
              `Verification link sent to ${cleanEmail}. Confirm your email and then log in under Existing Student Log In.`,
            );
            return;
          }

          studentTokenRef.current = data.session.access_token;
          const nextUser = buildSupabaseAuthUser(data.user, getCurrentAccessToken);
          const createdProfile: StudentProfile = {
            uid: data.user.id,
            displayName: cleanName.slice(0, 120),
            email: cleanEmail.slice(0, 254),
            mobileNumber: cleanMobile,
            studentClass: input.studentClass,
            city: cleanCity.slice(0, 80),
            authProvider: 'password',
            passwordConfigured: true,
            profileCompleted: true,
          };

          await supabase.from('students').upsert(
            {
              uid: data.user.id,
              display_name: createdProfile.displayName,
              email: createdProfile.email,
              mobile_number: createdProfile.mobileNumber,
              student_class: createdProfile.studentClass,
              city: createdProfile.city,
              auth_provider: 'password',
              password_configured: true,
              profile_completed: true,
              last_login_at: new Date().toISOString(),
            },
            { onConflict: 'uid' },
          );

          setUser(nextUser);
          setStudentProfile(createdProfile);
          await syncStudentProfileToServer(data.session.access_token, createdProfile);

          trackGa4Event('sign_up', {
            method: 'supabase_email',
            student_class: input.studentClass,
            city: cleanCity,
          });

          await finalizeAuthRedirect(nextUser, pendingAction);
          return;
        }

        // Server-managed SQLite student sign-up fallback when Supabase env vars are not yet set
        const resp = await fetch(apiUrl('/api/students/register'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            mobileNumber: cleanMobile,
            studentClass: input.studentClass,
            city: cleanCity,
            password: input.password,
          }),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          token?: string;
          profile?: StudentProfile;
          downloads?: DownloadRecord[];
          bookmarks?: BookmarkRecord[];
          error?: string;
        };
        if (!resp.ok || !data.token || !data.profile) {
          throw new Error(data.error || 'Unable to create your student account.');
        }

        studentTokenRef.current = data.token;
        const nextUser: AuthUser = {
          uid: data.profile.uid,
          email: data.profile.email,
          displayName: data.profile.displayName,
          photoURL: data.profile.photoURL ?? null,
          getIdToken: async () => studentTokenRef.current || '',
        };
        setUser(nextUser);
        setStudentProfile(data.profile);
        setDownloads(data.downloads || []);
        setBookmarks(data.bookmarks || []);

        trackGa4Event('sign_up', {
          method: 'email_form',
          student_class: input.studentClass,
          city: cleanCity,
        });

        await finalizeAuthRedirect(nextUser, pendingAction);
      } catch (error) {
        setAuthError(mapAuthErrorMessage(error, 'Unable to create your student account.'));
      } finally {
        setAuthBusy(false);
      }
    },
    [finalizeAuthRedirect, getCurrentAccessToken, pendingAction],
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setAuthError('Please enter a valid email address.');
        return;
      }
      if (password.length < 6) {
        setAuthError('Please enter your password (at least 6 characters).');
        return;
      }

      setAuthBusy(true);
      setAuthError(null);
      try {
        const supabase = await ensureSupabaseClient();
        if (supabase) {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
          if (error) throw error;
          if (!data.user || !data.session) {
            throw new Error('Unable to establish Supabase session.');
          }

          studentTokenRef.current = data.session.access_token;
          const nextUser = buildSupabaseAuthUser(data.user, getCurrentAccessToken);
          const profile = await fetchOrCreateSupabaseProfile(supabase, data.user);
          setUser(nextUser);
          setStudentProfile(profile);
          void syncStudentProfileToServer(data.session.access_token, profile);
          void loadLockerData(data.user.id, data.session.access_token);

          trackGa4Event('login', { method: 'supabase_email', role: 'student' });

          if (!profile.profileCompleted || !profile.mobileNumber) {
            setSignInStep('complete-google-profile');
            return;
          }

          await finalizeAuthRedirect(nextUser, pendingAction);
          return;
        }

        const resp = await fetch(apiUrl('/api/students/login'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail, password }),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          token?: string;
          profile?: StudentProfile;
          downloads?: DownloadRecord[];
          bookmarks?: BookmarkRecord[];
          error?: string;
        };
        if (!resp.ok || !data.token || !data.profile) {
          throw new Error(data.error || 'Unable to sign in with email and password.');
        }

        studentTokenRef.current = data.token;
        const nextUser: AuthUser = {
          uid: data.profile.uid,
          email: data.profile.email,
          displayName: data.profile.displayName,
          photoURL: data.profile.photoURL ?? null,
          getIdToken: async () => studentTokenRef.current || '',
        };
        setUser(nextUser);
        setStudentProfile(data.profile);
        setDownloads(data.downloads || []);
        setBookmarks(data.bookmarks || []);

        trackGa4Event('login', { method: 'email', role: 'student' });

        if (!data.profile.profileCompleted || !data.profile.mobileNumber) {
          setSignInStep('complete-google-profile');
          return;
        }

        await finalizeAuthRedirect(nextUser, pendingAction);
      } catch (error) {
        setAuthError(mapAuthErrorMessage(error, 'Unable to sign in with email and password.'));
      } finally {
        setAuthBusy(false);
      }
    },
    [finalizeAuthRedirect, getCurrentAccessToken, loadLockerData, pendingAction],
  );

  const signInAsAdminWithEmail = useCallback(async (email: string, password: string) => {
    const validationError = validateAdminLoginInput(email, password);
    if (validationError) {
      setAuthError(validationError);
      return;
    }

    const normalizedEmail = normalizeAdminEmail(email);
    setAuthBusy(true);
    setAuthError(null);
    try {
      const resp = await fetch(apiUrl('/api/admin/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: normalizedEmail, password }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        token?: string;
        username?: string;
        envManaged?: boolean;
        code?: string;
        error?: string;
      };

      if (!resp.ok || !data.token) {
        if (data.code === 'SETUP_REQUIRED') {
          setAdminSetupRequired(true);
        }
        setAuthError(data.error || 'Invalid admin username or password.');
        return;
      }

      setAdminToken(data.token);
      setAdminUsername(data.username || normalizedEmail);
      setAdminEnvManaged(Boolean(data.envManaged));
      setAdminSetupRequired(false);
      trackGa4Event('login', { method: 'admin_server', role: 'admin' });
    } catch {
      setAuthError('Unable to reach the admin authentication service. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const claimAdminPassword = useCallback(async (email: string, password: string) => {
    const validationError = validateAdminLoginInput(email, password);
    if (validationError) {
      setAuthError(validationError);
      return;
    }

    const normalizedEmail = normalizeAdminEmail(email);
    setAuthBusy(true);
    setAuthError(null);
    try {
      const resp = await fetch(apiUrl('/api/admin/claim'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: normalizedEmail, password }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        token?: string;
        username?: string;
        envManaged?: boolean;
        error?: string;
      };
      if (!resp.ok || !data.token) {
        setAuthError(data.error || 'Unable to save admin password.');
        return;
      }
      setAdminToken(data.token);
      setAdminUsername(data.username || normalizedEmail);
      setAdminEnvManaged(Boolean(data.envManaged));
      setAdminSetupRequired(false);
      trackGa4Event('login', { method: 'admin_claim', role: 'admin' });
    } catch {
      setAuthError('Unable to complete admin setup. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const sendStudentPasswordReset = useCallback(async (email: string) => {
    if (!email) throw new Error('Student email missing.');
    const supabase = await ensureSupabaseClient();
    if (!supabase) {
      throw new Error(
        'Password reset emails require Supabase configuration (SUPABASE_URL and SUPABASE_ANON_KEY).',
      );
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
    });
    if (error) throw error;
  }, []);

  const configureAdminPassword = useCallback(
    async (newPassword: string) => {
      if (!adminToken) {
        throw new Error('Please sign in to the Admin Panel first.');
      }
      if (newPassword.length < 6) {
        throw new Error('Password must be at least 6 characters long.');
      }
      const resp = await fetch(apiUrl('/api/admin/change-password'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ newPassword }),
      });
      const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!resp.ok) {
        throw new Error(data.error || 'Unable to update admin password.');
      }
    },
    [adminToken],
  );

  const fetchAdminUsersWithDownloads = useCallback(async (): Promise<AdminUserWithDownloads[]> => {
    if (!adminToken) throw new Error('Admin sign-in required.');

    const resp = await fetch(apiUrl('/api/admin/users'), {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = (await resp.json().catch(() => ({}))) as {
      users?: AdminUserWithDownloads[];
      error?: string;
    };
    if (!resp.ok) {
      throw new Error(data.error || 'Unable to load student records.');
    }
    return data.users || [];
  }, [adminToken]);

  const signOutUser = useCallback(async () => {
    setAuthBusy(true);
    try {
      setAdminToken(null);
      setAdminUsername(null);
      studentTokenRef.current = null;
      const supabase = getSupabaseClientSync();
      if (supabase) {
        await supabase.auth.signOut();
      }
      setUser(null);
      setStudentProfile(null);
      setDownloads([]);
      setBookmarks([]);
      setSignInStep('auth');
      setAuthError(null);
      trackGa4Event('logout', { method: 'session' });
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const ensureCompleteAuthForMaterial = useCallback(
    (material: StudyMaterial, type: 'download' | 'bookmark'): boolean => {
      const currentUser = userRef.current;
      if (!currentUser) {
        openSignInModal({ type, material });
        return false;
      }
      if (!isStudentAccountComplete(true, studentProfile)) {
        setPendingAction({ type, material });
        try {
          window.sessionStorage.setItem('jeestudio_pending_material_slug', material.slug);
        } catch {
          // Ignore storage errors
        }
        setSignInStep('complete-google-profile');
        setAuthError(null);
        if (authRouteHandlerRef.current) {
          authRouteHandlerRef.current('complete-google-profile', material);
        } else {
          setSignInModalOpen(true);
        }
        return false;
      }
      return true;
    },
    [openSignInModal, studentProfile],
  );

  const downloadMaterialPdf = useCallback(
    async (material: StudyMaterial): Promise<boolean> => {
      if (!ensureCompleteAuthForMaterial(material, 'download')) {
        trackGa4Event('gated_download_prompt', {
          material_id: material.id,
          material_type: material.materialType,
          subject: material.subject,
        });
        return false;
      }
      return executePdfDownload(material, userRef.current!);
    },
    [ensureCompleteAuthForMaterial, executePdfDownload],
  );

  const toggleBookmark = useCallback(
    async (material: StudyMaterial): Promise<boolean> => {
      if (!ensureCompleteAuthForMaterial(material, 'bookmark')) {
        return false;
      }
      return executeBookmarkToggle(material, userRef.current!);
    },
    [ensureCompleteAuthForMaterial, executeBookmarkToggle],
  );

  const isBookmarked = useCallback(
    (materialId: string) => bookmarks.some((b) => b.materialId === materialId),
    [bookmarks],
  );

  const deleteDownloadRecord = useCallback(async (downloadId: string) => {
    const activeUser = userRef.current;
    if (!activeUser) return;
    setDownloads((prev) => prev.filter((d) => d.downloadId !== downloadId));
    try {
      const supabase = getSupabaseClientSync();
      if (supabase) {
        await supabase
          .from('student_downloads')
          .delete()
          .eq('user_id', activeUser.uid)
          .eq('download_id', downloadId);
      }
      const token = await activeUser.getIdToken();
      if (token) {
        await fetch(apiUrl(`/api/students/downloads/${encodeURIComponent(downloadId)}`), {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } catch (error) {
      setAuthError(formatStudentAuthError(error, 'Could not delete download entry.'));
    }
  }, []);

  const submitMaterialRequest = useCallback(
    async (input: MaterialRequestInput): Promise<{ persistedToCloud: boolean }> => {
      const activeUser = userRef.current;
      trackGa4Event('request_material', {
        subject: input.subject,
        exam_track: input.examTrack,
        authenticated: Boolean(activeUser),
      });

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (activeUser) {
        try {
          const token = await activeUser.getIdToken();
          if (token) headers.Authorization = `Bearer ${token}`;
        } catch {
          // Continue cleanly
        }
      }

      try {
        const resp = await fetch(apiUrl('/api/students/requests'), {
          method: 'POST',
          headers,
          body: JSON.stringify({
            studentName: input.studentName.trim().slice(0, 100),
            email: input.email.trim().slice(0, 254),
            materialTitle: input.materialTitle.trim().slice(0, 160),
            subject: input.subject,
            examTrack: input.examTrack,
            notes: input.notes.trim().slice(0, 1500),
          }),
        });
        if (resp.ok) {
          const data = (await resp.json().catch(() => ({}))) as { persistedToCloud?: boolean };
          return { persistedToCloud: Boolean(data.persistedToCloud || activeUser) };
        }
      } catch {
        // Fallback to direct Supabase insert below
      }

      const supabase = getSupabaseClientSync();
      if (supabase) {
        const requestId = sanitizeId(
          `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        );
        const { error } = await supabase.from('material_requests').insert({
          request_id: requestId,
          user_id: activeUser?.uid ?? null,
          student_name: input.studentName.trim().slice(0, 100),
          email: input.email.trim().slice(0, 254),
          material_title: input.materialTitle.trim().slice(0, 160),
          subject: input.subject,
          exam_track: input.examTrack,
          notes: input.notes.trim().slice(0, 1500),
        });
        if (!error) {
          return { persistedToCloud: true };
        }
      }

      try {
        const existing = JSON.parse(
          window.localStorage.getItem('jeestudio_material_requests') || '[]',
        ) as unknown[];
        existing.unshift({ ...input, submittedAt: new Date().toISOString() });
        window.localStorage.setItem(
          'jeestudio_material_requests',
          JSON.stringify(existing.slice(0, 10)),
        );
      } catch {
        // Ignore storage errors
      }
      return { persistedToCloud: false };
    },
    [],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        studentProfile,
        authReady,
        authBusy,
        authError,
        isAdmin,
        adminChecked,
        adminToken,
        adminUsername,
        adminSetupRequired,
        adminEnvManaged,
        downloads,
        bookmarks,
        lockerLoading,
        pendingAction,
        signInModalOpen,
        signInStep,
        recentRedirectMaterialId,
        clearRedirectNotice,
        setReturnHandler,
        setAuthRouteHandler,
        setPostSignupDownloadHandler,
        setPendingMaterialResolver,
        openSignInModal,
        closeSignInModal,
        clearAuthError,
        setPendingMaterialFromRoute,
        signInWithGoogle,
        signUpWithEmail,
        signInWithEmail,
        signInAsAdminWithEmail,
        claimAdminPassword,
        configureAdminPassword,
        sendStudentPasswordReset,
        fetchAdminUsersWithDownloads,
        completeGoogleOnboarding,
        signOutUser,
        downloadMaterialPdf,
        toggleBookmark,
        isBookmarked,
        deleteDownloadRecord,
        submitMaterialRequest,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
