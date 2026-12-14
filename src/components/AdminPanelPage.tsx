import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  FolderArchive,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { AdminUserWithDownloads, useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { StudentClass, StudyMaterial } from '../types';
import { apiUrl } from '../utils/apiUrl';
import { BatchRefillJobSummary } from '../utils/batchRefillProgress';
import { AdminBatchRefillProgress } from './AdminBatchRefillProgress';
import { AdminBlogspotDeployPanel } from './AdminBlogspotDeployPanel';
import { AdminBulkUploadPanel } from './AdminBulkUploadPanel';
import { AdminGeminiKeysPanel } from './AdminGeminiKeysPanel';
import { AdminUploadDraft, AdminUploadModal } from './AdminUploadModal';
import { AdminWatermarkAgent } from './AdminWatermarkAgent';

interface AdminPanelPageProps {
  onNavigateHome: (sectionId?: string) => void;
  onOpenMaterialPage: (material: StudyMaterial) => void;
}

type AdminSection =
  | 'materials'
  | 'bulk-upload'
  | 'users'
  | 'watermark-ai'
  | 'gemini-keys'
  | 'blogspot-deploy';
type ClassFilter = 'All' | StudentClass;

export function AdminPanelPage({
  onNavigateHome,
  onOpenMaterialPage,
}: AdminPanelPageProps) {
  const {
    isAdmin,
    adminToken,
    adminChecked,
    adminSetupRequired,
    adminEnvManaged,
    authBusy,
    authError,
    signInAsAdminWithEmail,
    claimAdminPassword,
    configureAdminPassword,
    sendStudentPasswordReset,
    fetchAdminUsersWithDownloads,
    signOutUser,
  } = useAuth();

  const { materials, adminMaterials, catalogLoading, refreshCatalog, deleteAdminMaterial } =
    useCatalog();

  const [section, setSection] = useState<AdminSection>('materials');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadDraft, setUploadDraft] = useState<AdminUploadDraft | null>(null);
  const [editingMaterial, setEditingMaterial] = useState<StudyMaterial | null>(null);
  const [passwordPanelOpen, setPasswordPanelOpen] = useState(false);
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [confirmAdminPassword, setConfirmAdminPassword] = useState('');
  const [showNewAdminPassword, setShowNewAdminPassword] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [materialSearch, setMaterialSearch] = useState('');
  const [deletingMaterialId, setDeletingMaterialId] = useState<string | null>(null);
  const [watermarkTargetMaterial, setWatermarkTargetMaterial] = useState<StudyMaterial | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [refillJob, setRefillJob] = useState<BatchRefillJobSummary | null>(null);
  const [startingRefill, setStartingRefill] = useState(false);
  const [geminiPoolSummary, setGeminiPoolSummary] = useState<{
    totalReady: number;
    activeLabel?: string;
  } | null>(null);

  // Admin sign-in state
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Admin Users directory state
  const [usersList, setUsersList] = useState<AdminUserWithDownloads[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [classFilter, setClassFilter] = useState<ClassFilter>('All');
  const [expandedDownloadsUid, setExpandedDownloadsUid] = useState<string | null>(null);
  const [resetSentUid, setResetSentUid] = useState<string | null>(null);
  const [resetBusyUid, setResetBusyUid] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError(null);
    try {
      const data = await fetchAdminUsersWithDownloads();
      setUsersList(data);
    } catch (err) {
      setUsersError(err instanceof Error ? err.message : 'Unable to load student records.');
    } finally {
      setUsersLoading(false);
    }
  }, [fetchAdminUsersWithDownloads]);

  useEffect(() => {
    if (isAdmin && section === 'users') {
      void loadUsers();
    }
  }, [isAdmin, section, loadUsers]);

  useEffect(() => {
    if (!isAdmin || !adminToken) return;
    let cancelled = false;
    void fetch(apiUrl('/api/admin/gemini-keys'), {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
      .then((resp) => (resp.ok ? resp.json() : null))
      .then((data: { keys?: Array<{ enabled?: boolean; isActive?: boolean; status?: string; label?: string; maskedKey?: string }> } | null) => {
        if (cancelled || !data || !Array.isArray(data.keys)) return;
        const activeKey = data.keys.find((k) => k.isActive) || data.keys.find((k) => k.status === 'active');
        const totalReady = data.keys.filter(
          (k) => k.enabled && (k.status === 'active' || k.status === 'ready'),
        ).length;
        setGeminiPoolSummary({
          totalReady,
          activeLabel: activeKey ? `${activeKey.label} (${activeKey.maskedKey})` : undefined,
        });
      })
      .catch(() => {
        // Non-blocking summary fetch
      });
    return () => {
      cancelled = true;
    };
  }, [isAdmin, adminToken]);

  const fetchRefillJobStatus = useCallback(async () => {
    if (!isAdmin || !adminToken) return null;
    try {
      const resp = await fetch(apiUrl('/api/admin/materials/refill-all'), {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!resp.ok) return null;
      const data = (await resp.json()) as { job?: BatchRefillJobSummary };
      if (data?.job) {
        setRefillJob(data.job);
        return data.job;
      }
      return null;
    } catch {
      return null;
    }
  }, [isAdmin, adminToken]);

  useEffect(() => {
    if (isAdmin && adminToken && section === 'materials') {
      void fetchRefillJobStatus();
    }
  }, [isAdmin, adminToken, section, fetchRefillJobStatus]);

  useEffect(() => {
    if (!isAdmin || !adminToken || refillJob?.status !== 'running') return;
    let cancelled = false;
    const timer = window.setInterval(() => {
      void fetchRefillJobStatus().then((latest) => {
        if (cancelled || !latest) return;
        if (latest.status !== 'running') {
          void refreshCatalog();
          setStatusNotice(
            `Gemini AI refill finished: updated ${latest.updated} of ${latest.total} uploaded materials${
              latest.failed > 0 ? ` (${latest.failed} failed)` : ''
            }.`,
          );
        } else if (latest.processed > 0 && latest.processed % 5 === 0) {
          void refreshCatalog();
        }
      });
    }, 1200);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isAdmin, adminToken, refillJob?.status, fetchRefillJobStatus, refreshCatalog]);

  const handleStartBatchRefill = useCallback(
    async (scope: 'all' | 'incomplete') => {
      if (!adminToken) return;
      setStartingRefill(true);
      try {
        const resp = await fetch(apiUrl('/api/admin/materials/refill-all'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ scope }),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          job?: BatchRefillJobSummary;
          error?: string;
        };
        if (!resp.ok || !data.job) {
          throw new Error(data.error || 'Unable to start Gemini AI batch refill.');
        }
        setRefillJob(data.job);
        if (data.job.total === 0) {
          setStatusNotice('All uploaded admin materials already have complete Gemini AI metadata.');
        } else {
          setStatusNotice(
            `Gemini 3.5 Flash Lite is refilling ${data.job.total} uploaded admin materials in the background.`,
          );
        }
      } catch (err) {
        setStatusNotice(
          err instanceof Error ? err.message : 'Unable to start Gemini AI batch refill.',
        );
      } finally {
        setStartingRefill(false);
      }
    },
    [adminToken],
  );

  const filteredMaterials = useMemo(() => {
    const q = materialSearch.trim().toLowerCase();
    if (!q) return materials;
    return materials.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.materialType.toLowerCase().includes(q) ||
        (m.tag || '').toLowerCase().includes(q),
    );
  }, [materialSearch, materials]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return usersList.filter((u) => {
      if (classFilter !== 'All' && u.studentClass !== classFilter) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.mobileNumber || '').toLowerCase().includes(q) ||
        (u.city || '').toLowerCase().includes(q)
      );
    });
  }, [classFilter, userSearch, usersList]);

  const handleAdminLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetUsername = adminEmail.trim();
    if (adminSetupRequired) {
      await claimAdminPassword(targetUsername, adminPassword);
    } else {
      await signInAsAdminWithEmail(targetUsername, adminPassword);
    }
  };

  const handleSendReset = async (student: AdminUserWithDownloads) => {
    setResetBusyUid(student.uid);
    try {
      await sendStudentPasswordReset(student.email);
      setResetSentUid(student.uid);
      setStatusNotice(`Password reset link sent to ${student.email}.`);
    } catch (err) {
      setStatusNotice(
        err instanceof Error ? err.message : 'Could not send password reset email.',
      );
    } finally {
      setResetBusyUid(null);
    }
  };

  const handleDeleteMaterial = async (material: StudyMaterial) => {
    setDeletingMaterialId(material.id);
    try {
      await deleteAdminMaterial(material.id);
      setStatusNotice(`Deleted "${material.title}" from the catalog.`);
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : 'Unable to delete material.');
    } finally {
      setDeletingMaterialId(null);
    }
  };

  const handleSaveAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (newAdminPassword.length < 6) {
      setPasswordError('Admin password must be at least 6 characters.');
      return;
    }
    if (newAdminPassword !== confirmAdminPassword) {
      setPasswordError('Password and Confirm Password do not match.');
      return;
    }
    setPasswordSaving(true);
    try {
      await configureAdminPassword(newAdminPassword);
      setNewAdminPassword('');
      setConfirmAdminPassword('');
      setPasswordPanelOpen(false);
      setStatusNotice('Admin password updated successfully.');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Unable to update admin password.');
    } finally {
      setPasswordSaving(false);
    }
  };

  // Protected Admin Gate
  if (!adminChecked || !isAdmin) {
    return (
      <section
        aria-labelledby="admin-login-heading"
        className="min-h-[calc(100vh-8rem)] bg-gradient-to-b from-[#FFF7ED] via-[#FFFBF7] to-[#FFFBF7] dark:from-[#1C1511] dark:via-[#120F0D] dark:to-[#120F0D] py-10 px-4 sm:px-6"
      >
        <div className="max-w-md mx-auto space-y-5">
          <button
            type="button"
            onClick={() => onNavigateHome('library')}
            className="inline-flex items-center gap-2 min-h-[44px] text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to JEESTUDIO Library
          </button>

          <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] flex items-center justify-center text-[#EA580C] dark:text-[#FB923C] shrink-0">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                  JEESTUDIO Administration
                </p>
                <h1
                  id="admin-login-heading"
                  className="font-display text-2xl font-bold text-[#1C1917] dark:text-[#F5F0EB]"
                >
                  {adminSetupRequired ? 'Activate Admin Access' : 'Admin Sign In'}
                </h1>
              </div>
            </div>

            <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
              {adminSetupRequired
                ? 'First-time administrator setup. Enter your administrator email and choose a password once to activate direct login.'
                : 'Sign in with your administrator email and password to upload JEE materials, attach PDFs or Drive links, and manage student accounts.'}
            </p>

            {authError && (
              <div
                role="alert"
                className="p-3.5 text-xs font-medium text-red-800 dark:text-red-200 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl break-words [overflow-wrap:anywhere]"
              >
                {authError}
              </div>
            )}

            <form onSubmit={handleAdminLoginSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-email-input"
                  className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
                >
                  Admin Email
                </label>
                <input
                  id="admin-email-input"
                  type="email"
                  autoComplete="username"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="Enter administrator email"
                  className="w-full min-h-[46px] px-3.5 py-2.5 text-sm bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password-input"
                  className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
                >
                  {adminSetupRequired ? 'Set Admin Password' : 'Admin Password'}
                </label>
                <div className="relative">
                  <input
                    id="admin-password-input"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={adminSetupRequired ? 'new-password' : 'current-password'}
                    required
                    minLength={6}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder={
                      adminSetupRequired ? 'Create admin password (min 6 chars)' : 'Enter admin password'
                    }
                    className="w-full min-h-[46px] pl-3.5 pr-10 py-2.5 text-sm bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-[#57534E] dark:text-[#B8ACA3] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={authBusy || !adminChecked}
                className="w-full min-h-[48px] flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-2xl shadow-sm disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4" aria-hidden="true" />
                {!adminChecked
                  ? 'Checking Admin Service...'
                  : authBusy
                    ? adminSetupRequired
                      ? 'Saving Password...'
                      : 'Signing In...'
                    : adminSetupRequired
                      ? 'Save Password & Enter Admin Panel'
                      : 'Sign In to Admin Panel'}
              </button>
            </form>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="admin-panel-heading"
      className="min-h-[calc(100vh-8rem)] bg-[#FFFBF7] dark:bg-[#120F0D] py-8 px-4 sm:px-6 lg:px-10 pb-24 md:pb-16"
    >
      <div className="max-w-[1280px] mx-auto space-y-6">
        {/* Top Workspace Header */}
        <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#57534E] dark:text-[#B8ACA3]">
                <button
                  type="button"
                  onClick={() => onNavigateHome('library')}
                  className="font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline cursor-pointer"
                >
                  JEESTUDIO
                </button>
                <span aria-hidden="true">/</span>
                <span>Admin Panel</span>
                <span aria-hidden="true">·</span>
                <span>Administrator</span>
              </div>
              <h1
                id="admin-panel-heading"
                className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB]"
              >
                Catalog &amp; Student Management
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setEditingMaterial(null);
                  setUploadDraft(null);
                  setUploadOpen(true);
                }}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Upload Material
              </button>

              <button
                type="button"
                onClick={() => setSection('bulk-upload')}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] hover:bg-[#FFEDD5] dark:hover:bg-[#352C26] rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FolderArchive className="w-3.5 h-3.5" aria-hidden="true" />
                Bulk Links &amp; ZIP
              </button>

              <button
                type="button"
                onClick={() => setSection('gemini-keys')}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] hover:bg-[#FFEDD5] dark:hover:bg-[#352C26] rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                Gemini AI Keys
              </button>

              <button
                type="button"
                onClick={() => {
                  setPasswordPanelOpen((prev) => !prev);
                  setPasswordError(null);
                }}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] hover:bg-[#FFEDD5] dark:hover:bg-[#352C26] rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                Admin Password
              </button>

              <button
                type="button"
                onClick={() => void signOutUser()}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#57534E] dark:text-[#B8ACA3] bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] hover:text-[#1C1917] dark:hover:text-[#F5F0EB] rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Sign Out
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E7E5E4] dark:border-[#352C26] flex items-center justify-between gap-3 overflow-x-auto">
            <div
              role="tablist"
              aria-label="Admin panel sections"
              className="inline-flex items-center gap-1 p-1 bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] rounded-xl"
            >
              <button
                type="button"
                role="tab"
                aria-selected={section === 'materials'}
                onClick={() => setSection('materials')}
                className={`inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  section === 'materials'
                    ? 'bg-[#EA580C] text-white shadow-xs'
                    : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                Materials ({materials.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={section === 'bulk-upload'}
                onClick={() => setSection('bulk-upload')}
                className={`inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  section === 'bulk-upload'
                    ? 'bg-[#EA580C] text-white shadow-xs'
                    : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                }`}
              >
                <FolderArchive className="w-3.5 h-3.5" aria-hidden="true" />
                Bulk Links &amp; ZIP
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={section === 'users'}
                onClick={() => setSection('users')}
                className={`inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  section === 'users'
                    ? 'bg-[#EA580C] text-white shadow-xs'
                    : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                }`}
              >
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                Users ({usersList.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={section === 'watermark-ai'}
                onClick={() => setSection('watermark-ai')}
                className={`inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  section === 'watermark-ai'
                    ? 'bg-[#EA580C] text-white shadow-xs'
                    : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Watermark AI
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={section === 'gemini-keys'}
                onClick={() => setSection('gemini-keys')}
                className={`inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  section === 'gemini-keys'
                    ? 'bg-[#EA580C] text-white shadow-xs'
                    : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                Gemini AI Keys{geminiPoolSummary ? ` (${geminiPoolSummary.totalReady})` : ''}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={section === 'blogspot-deploy'}
                onClick={() => setSection('blogspot-deploy')}
                className={`inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  section === 'blogspot-deploy'
                    ? 'bg-[#EA580C] text-white shadow-xs'
                    : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                }`}
              >
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                Blogspot &amp; Render
              </button>
            </div>
          </div>
        </div>

        {passwordPanelOpen && (
          <form
            onSubmit={handleSaveAdminPassword}
            className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-5 sm:p-6 space-y-4 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                  Update Admin Password
                </h2>
                <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">
                  {adminEnvManaged
                    ? 'The administrator password is managed through server secrets and must be updated there.'
                    : 'Change your administrator login password.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPasswordPanelOpen(false)}
                className="text-xs font-semibold text-[#57534E] dark:text-[#B8ACA3] hover:underline cursor-pointer"
              >
                Close
              </button>
            </div>

            {!adminEnvManaged && (
              <>
                {passwordError && (
                  <div
                    role="alert"
                    className="p-3 text-xs font-medium text-red-800 dark:text-red-200 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl break-words [overflow-wrap:anywhere]"
                  >
                    {passwordError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="new-admin-password"
                      className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1"
                    >
                      New Admin Password
                    </label>
                    <div className="relative">
                      <input
                        id="new-admin-password"
                        type={showNewAdminPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={newAdminPassword}
                        onChange={(e) => setNewAdminPassword(e.target.value)}
                        placeholder="Enter new password"
                        className="w-full min-h-[44px] pl-3.5 pr-10 py-2 text-sm bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                      />
                      <button
                        type="button"
                        aria-label={showNewAdminPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowNewAdminPassword((prev) => !prev)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-[#57534E] dark:text-[#B8ACA3] cursor-pointer"
                      >
                        {showNewAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="confirm-admin-password"
                      className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1"
                    >
                      Confirm Admin Password
                    </label>
                    <input
                      id="confirm-admin-password"
                      type={showNewAdminPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmAdminPassword}
                      onChange={(e) => setConfirmAdminPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={passwordSaving}
                    className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl disabled:opacity-60 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                    {passwordSaving ? 'Saving Password...' : 'Save Admin Password'}
                  </button>
                </div>
              </>
            )}
          </form>
        )}

        {statusNotice && (
          <div className="p-4 bg-[#FFEDD5] dark:bg-[#2E2118] border border-[#FDBA74] dark:border-[#6B3E21] rounded-2xl flex items-center justify-between gap-3 text-xs text-[#9A3412] dark:text-[#FDBA74]">
            <span className="inline-flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-[#EA580C] shrink-0" aria-hidden="true" />
              {statusNotice}
            </span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              className="underline font-semibold cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* MATERIALS SECTION */}
        {section === 'materials' && (
          <div className="space-y-5">
            {/* Compact KPI row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-4">
                <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">Total Catalog Packs</p>
                <p className="mt-1 font-mono text-2xl font-bold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
                  {materials.length}
                </p>
              </div>
              <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-4">
                <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">Uploaded via Admin</p>
                <p className="mt-1 font-mono text-2xl font-bold text-[#EA580C] dark:text-[#FB923C] tabular-nums">
                  {adminMaterials.length}
                </p>
              </div>
              <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-4">
                <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">Subjects Active</p>
                <p className="mt-1 font-mono text-2xl font-bold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
                  3 (PCM)
                </p>
              </div>
            </div>

            {/* Materials Table Card */}
            <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl overflow-hidden shadow-xs">
              <div className="px-5 py-4 bg-[#FFF7ED] dark:bg-[#261F1B] border-b border-[#FED7AA] dark:border-[#352C26] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search
                    className="w-4 h-4 text-[#EA580C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={materialSearch}
                    onChange={(e) => setMaterialSearch(e.target.value)}
                    placeholder="Filter materials by title, subject, category, tag..."
                    className="w-full min-h-[42px] pl-10 pr-4 py-2 text-xs bg-white dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  <button
                    type="button"
                    disabled={startingRefill || refillJob?.status === 'running'}
                    onClick={() => void handleStartBatchRefill('all')}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    {refillJob?.status === 'running' || startingRefill ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {refillJob?.status === 'running'
                      ? `Refilling ${refillJob.processed}/${refillJob.total}...`
                      : startingRefill
                        ? 'Starting AI Refill...'
                        : 'Re-fill All with AI'}
                  </button>

                  <button
                    type="button"
                    disabled={startingRefill || refillJob?.status === 'running'}
                    onClick={() => void handleStartBatchRefill('incomplete')}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#4A3325] hover:bg-[#FFEDD5] dark:hover:bg-[#352C26] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    Fix Incomplete Only
                  </button>

                  <button
                    type="button"
                    onClick={() => void refreshCatalog()}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#4A3325] rounded-xl cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${catalogLoading ? 'animate-spin' : ''}`} />
                    Refresh Catalog
                  </button>
                </div>
              </div>

              <AdminBatchRefillProgress
                job={refillJob}
                starting={startingRefill}
                onDismiss={() => setRefillJob(null)}
              />

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FFFBF7] dark:bg-[#17120F] text-[#57534E] dark:text-[#B8ACA3] border-b border-[#FED7AA] dark:border-[#352C26]">
                    <tr>
                      <th scope="col" className="px-5 py-3.5 font-semibold">Title</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Category</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Subject</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Tag</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Delivery</th>
                      <th scope="col" className="px-4 py-3.5 font-semibold">Uploaded</th>
                      <th scope="col" className="px-5 py-3.5 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E5E4] dark:divide-[#352C26]">
                    {filteredMaterials.map((mat) => {
                      const deliveryLabel = mat.hasAttachedPdf
                        ? 'Attached PDF'
                        : mat.externalUrl
                          ? 'External Link'
                          : 'Generated PDF';
                      return (
                        <tr
                          key={mat.id}
                          className="hover:bg-[#FFF7ED]/50 dark:hover:bg-[#261F1B]/60 transition-colors"
                        >
                          <td className="px-5 py-3.5 font-semibold text-[#1C1917] dark:text-[#F5F0EB]">
                            <div>{mat.title}</div>
                            <div className="text-[11px] font-normal text-[#57534E] dark:text-[#B8ACA3] line-clamp-1">
                              {mat.summary}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-[#57534E] dark:text-[#B8ACA3] whitespace-nowrap">
                            {mat.materialType}
                          </td>
                          <td className="px-4 py-3.5 font-semibold text-[#C2410C] dark:text-[#FB923C] whitespace-nowrap">
                            {mat.subject === 'All' ? 'All Subjects' : mat.subject}
                          </td>
                          <td className="px-4 py-3.5 text-[#1C1917] dark:text-[#F5F0EB] whitespace-nowrap">
                            {mat.tag || mat.examTrack}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[11px] text-[#57534E] dark:text-[#B8ACA3] whitespace-nowrap">
                            {deliveryLabel}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[#57534E] dark:text-[#B8ACA3] tabular-nums whitespace-nowrap">
                            {mat.dateUploaded || mat.editionOrYear}
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2.5">
                              <button
                                type="button"
                                aria-label={`Edit ${mat.title}`}
                                onClick={() => {
                                  setUploadDraft(null);
                                  setEditingMaterial(mat);
                                  setUploadOpen(true);
                                }}
                                className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 font-semibold text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] hover:bg-[#FFEDD5] dark:hover:bg-[#352C26] rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenMaterialPage(mat)}
                                className="inline-flex items-center gap-1 min-h-[34px] px-2 py-1 font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                Open Page
                                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete ${mat.title}`}
                                disabled={deletingMaterialId === mat.id}
                                onClick={() => void handleDeleteMaterial(mat)}
                                className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                {deletingMaterialId === mat.id ? 'Deleting...' : 'Delete'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* USERS SECTION */}
        {section === 'users' && (
          <div className="space-y-4">
            <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl overflow-hidden shadow-xs">
              <div className="px-5 py-4 bg-[#FFF7ED] dark:bg-[#261F1B] border-b border-[#FED7AA] dark:border-[#352C26] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search
                    className="w-4 h-4 text-[#EA580C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search students by name, email, mobile no, city..."
                    className="w-full min-h-[42px] pl-10 pr-4 py-2 text-xs bg-white dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-xl">
                    {(['All', '11th', '12th', '12th +'] as ClassFilter[]).map((cls) => (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => setClassFilter(cls)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                          classFilter === cls
                            ? 'bg-[#EA580C] text-white'
                            : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                        }`}
                      >
                        {cls}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => void loadUsers()}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#4A3325] rounded-xl cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${usersLoading ? 'animate-spin' : ''}`} />
                    Reload Users
                  </button>
                </div>
              </div>

              {usersError && (
                <div className="m-5 p-4 text-xs font-medium text-red-800 dark:text-red-200 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl break-words [overflow-wrap:anywhere]">
                  {usersError}
                </div>
              )}

              {usersLoading ? (
                <div className="p-8 text-xs text-[#57534E] dark:text-[#B8ACA3]">
                  Loading registered students and download records...
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#57534E] dark:text-[#B8ACA3]">
                  No registered student accounts match your filter yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FFFBF7] dark:bg-[#17120F] text-[#57534E] dark:text-[#B8ACA3] border-b border-[#FED7AA] dark:border-[#352C26]">
                      <tr>
                        <th scope="col" className="px-5 py-3.5 font-semibold">Name</th>
                        <th scope="col" className="px-4 py-3.5 font-semibold">Email</th>
                        <th scope="col" className="px-4 py-3.5 font-semibold">Mobile No</th>
                        <th scope="col" className="px-4 py-3.5 font-semibold">Class</th>
                        <th scope="col" className="px-4 py-3.5 font-semibold">City</th>
                        <th scope="col" className="px-4 py-3.5 font-semibold">Password Status</th>
                        <th scope="col" className="px-5 py-3.5 font-semibold">Material Downloaded</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7E5E4] dark:divide-[#352C26]">
                      {filteredUsers.map((student) => {
                        const isExpanded = expandedDownloadsUid === student.uid;
                        return (
                          <React.Fragment key={student.uid}>
                            <tr className="hover:bg-[#FFF7ED]/50 dark:hover:bg-[#261F1B]/60 transition-colors">
                              <td className="px-5 py-3.5 font-semibold text-[#1C1917] dark:text-[#F5F0EB] whitespace-nowrap">
                                {student.displayName}
                              </td>
                              <td className="px-4 py-3.5 text-[#57534E] dark:text-[#B8ACA3]">
                                {student.email}
                              </td>
                              <td className="px-4 py-3.5 font-mono text-[#1C1917] dark:text-[#F5F0EB] tabular-nums whitespace-nowrap">
                                {student.mobileNumber || 'Not set'}
                              </td>
                              <td className="px-4 py-3.5 font-medium text-[#C2410C] dark:text-[#FB923C] whitespace-nowrap">
                                {student.studentClass || '—'}
                              </td>
                              <td className="px-4 py-3.5 text-[#57534E] dark:text-[#B8ACA3] whitespace-nowrap">
                                {student.city || '—'}
                              </td>
                              <td className="px-4 py-3.5 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-[#1C1917] dark:text-[#F5F0EB]">
                                    {student.passwordConfigured
                                      ? 'Password Set'
                                      : student.profileCompleted
                                        ? 'Google Verified'
                                        : 'Pending Setup'}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={resetBusyUid === student.uid}
                                    onClick={() => void handleSendReset(student)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] hover:bg-[#FFEDD5] rounded-lg cursor-pointer"
                                  >
                                    <KeyRound className="w-3 h-3" aria-hidden="true" />
                                    {resetSentUid === student.uid
                                      ? 'Reset Sent'
                                      : resetBusyUid === student.uid
                                        ? 'Sending...'
                                        : 'Send Reset Link'}
                                  </button>
                                </div>
                              </td>
                              <td className="px-5 py-3.5">
                                {student.downloads.length === 0 ? (
                                  <span className="text-[#57534E] dark:text-[#B8ACA3]">
                                    0 downloads
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedDownloadsUid(isExpanded ? null : student.uid)
                                    }
                                    className="text-left font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline cursor-pointer"
                                  >
                                    {student.downloads.length} PDF
                                    {student.downloads.length > 1 ? 's' : ''} ·{' '}
                                    <span className="font-normal text-[#1C1917] dark:text-[#F5F0EB]">
                                      {student.downloads[0].materialTitle}
                                    </span>
                                  </button>
                                )}
                              </td>
                            </tr>
                            {isExpanded && student.downloads.length > 0 && (
                              <tr className="bg-[#FFFBF7] dark:bg-[#17120F]">
                                <td colSpan={7} className="px-6 py-3">
                                  <p className="text-[11px] font-bold text-[#C2410C] dark:text-[#FB923C] mb-1.5">
                                    Downloaded Materials ({student.downloads.length}):
                                  </p>
                                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-xs">
                                    {student.downloads.map((dl) => (
                                      <li
                                        key={dl.downloadId}
                                        className="flex items-center justify-between gap-2 px-3 py-1.5 bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-lg"
                                      >
                                        <span className="font-medium text-[#1C1917] dark:text-[#F5F0EB] truncate">
                                          {dl.materialTitle}
                                        </span>
                                        <span className="font-mono text-[11px] text-[#57534E] dark:text-[#B8ACA3] tabular-nums shrink-0">
                                          {new Date(dl.downloadedAtMs).toLocaleDateString()}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* BULK ZIP UPLOAD SECTION */}
        {section === 'bulk-upload' && (
          <AdminBulkUploadPanel
            onOpenMaterialPage={onOpenMaterialPage}
            onStatusNotice={(msg) => setStatusNotice(msg)}
          />
        )}

        {/* AI PDF WATERMARK REMOVER SECTION */}
        {section === 'watermark-ai' && (
          <AdminWatermarkAgent
            catalogPdfs={adminMaterials}
            preselectedMaterial={watermarkTargetMaterial}
            onClearPreselectedMaterial={() => setWatermarkTargetMaterial(null)}
            onPublishToLibrary={(draft) => {
              setEditingMaterial(null);
              setUploadDraft(draft);
              setUploadOpen(true);
            }}
            onStatusNotice={(msg) => setStatusNotice(msg)}
          />
        )}
        {/* GEMINI AI KEYS SECTION */}
        {section === 'gemini-keys' && (
          <AdminGeminiKeysPanel
            onStatusNotice={(msg) => setStatusNotice(msg)}
            onPoolSummaryChange={setGeminiPoolSummary}
          />
        )}

        {/* BLOGSPOT & RENDER DEPLOY SECTION */}
        {section === 'blogspot-deploy' && (
          <AdminBlogspotDeployPanel onStatusNotice={(msg) => setStatusNotice(msg)} />
        )}
      </div>

      <AdminUploadModal
        open={uploadOpen}
        initialDraft={uploadDraft}
        editingMaterial={editingMaterial}
        onClose={() => {
          setUploadOpen(false);
          setUploadDraft(null);
          setEditingMaterial(null);
        }}
        onOpenGeminiKeys={() => {
          setUploadOpen(false);
          setUploadDraft(null);
          setEditingMaterial(null);
          setSection('gemini-keys');
        }}
        onUploaded={(mat) =>
          setStatusNotice(
            `Uploaded "${mat.title}"! Now live in Study Library and /download/${mat.slug}.`,
          )
        }
        onUpdated={(mat) =>
          setStatusNotice(`Saved edits to "${mat.title}"! Updates are live across the catalog.`)
        }
      />
    </section>
  );
}

