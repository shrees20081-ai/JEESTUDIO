import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  PublicStudentWithDownloads,
  SqliteBookmarkRecord,
  SqliteDownloadRecord,
  SqliteMaterialRequestRecord,
  SqliteStudentRecord,
  StoredAuthProvider,
  StoredStudentClass,
} from './sqliteStore.ts';
import {
  resolvePublicSupabaseConfig,
  resolveServerSupabaseConfig,
} from './supabaseConfigCore.ts';

export interface SupabaseMaterialRecord {
  materialId: string;
  slug: string;
  title: string;
  tag: string;
  materialType: 'JEE Books' | 'Previous Year Papers' | 'Sample Papers' | 'Notes' | 'Formula Cards';
  subject: 'Physics' | 'Chemistry' | 'Mathematics' | 'All';
  examTrack: 'JEE Main' | 'JEE Advanced' | 'Both';
  description: string;
  highlights: string[];
  chapterRows: { volume: string; chapters: string }[];
  seoTitle?: string;
  seoDescription?: string;
  dateUploaded: string;
  externalUrl?: string;
  hasAttachedPdf: boolean;
  pdfFileSizeBytes: number;
  pageCount: number;
  fileSizeLabel: string;
  filename: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface VerifiedSupabaseUser {
  uid: string;
  email?: string;
  displayName?: string;
  photoURL?: string;
  provider: StoredAuthProvider;
  hasPassword: boolean;
}

function normalizeClass(value: unknown): StoredStudentClass | undefined {
  if (value === '11th' || value === '12th' || value === '12th +') return value;
  return undefined;
}

function normalizeProvider(value: unknown): StoredAuthProvider {
  if (value === 'google' || value === 'password' || value === 'google+password') return value;
  return 'password';
}

function toMillis(isoOrMs: unknown): number {
  if (typeof isoOrMs === 'number' && Number.isFinite(isoOrMs)) return isoOrMs;
  if (typeof isoOrMs === 'string') {
    const parsed = Date.parse(isoOrMs);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return Date.now();
}

export class SupabaseBackendStore {
  private readonly publicConfig;
  private readonly serverConfig;
  private readonly authClient: SupabaseClient | null;
  private readonly adminClient: SupabaseClient | null;

  constructor(env: Record<string, string | undefined> = process.env) {
    this.publicConfig = resolvePublicSupabaseConfig(env);
    this.serverConfig = resolveServerSupabaseConfig(env);

    const authKey = this.serverConfig.serviceRoleKey || this.publicConfig.supabaseAnonKey;
    this.authClient =
      this.publicConfig.supabaseUrl && authKey
        ? createClient(this.publicConfig.supabaseUrl, authKey, {
            auth: { persistSession: false, autoRefreshToken: false },
          })
        : null;

    this.adminClient = this.serverConfig.adminConfigured
      ? createClient(this.serverConfig.supabaseUrl, this.serverConfig.serviceRoleKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : null;
  }

  getPublicConfig() {
    return this.publicConfig;
  }

  isAuthConfigured(): boolean {
    return Boolean(this.authClient);
  }

  isDbConfigured(): boolean {
    return Boolean(this.adminClient);
  }

  async verifyAccessToken(accessToken: string): Promise<VerifiedSupabaseUser | null> {
    if (!this.authClient || !accessToken) return null;
    try {
      const { data, error } = await this.authClient.auth.getUser(accessToken);
      if (error || !data?.user) return null;

      const u = data.user;
      const providersRaw = Array.isArray(u.app_metadata?.providers)
        ? u.app_metadata.providers.map((p) => String(p).toLowerCase())
        : typeof u.app_metadata?.provider === 'string'
          ? [u.app_metadata.provider.toLowerCase()]
          : [];
      const identityProviders = Array.isArray(u.identities)
        ? u.identities.map((id) => String(id.provider || '').toLowerCase())
        : [];
      const allProviders = new Set([...providersRaw, ...identityProviders]);
      const hasGoogle = allProviders.has('google');
      const hasEmail = allProviders.has('email') || allProviders.has('password');

      const provider: StoredAuthProvider =
        hasGoogle && hasEmail ? 'google+password' : hasGoogle ? 'google' : 'password';

      const meta = (u.user_metadata || {}) as Record<string, unknown>;
      const displayName =
        typeof meta.full_name === 'string'
          ? meta.full_name
          : typeof meta.name === 'string'
            ? meta.name
            : typeof meta.display_name === 'string'
              ? meta.display_name
              : undefined;
      const photoURL =
        typeof meta.avatar_url === 'string'
          ? meta.avatar_url
          : typeof meta.picture === 'string'
            ? meta.picture
            : undefined;

      return {
        uid: u.id,
        email: u.email,
        displayName,
        photoURL,
        provider,
        hasPassword: hasEmail,
      };
    } catch {
      return null;
    }
  }

  async getStudentByUid(uid: string): Promise<Omit<SqliteStudentRecord, 'passwordSaltHex' | 'passwordHashHex'> | null> {
    if (!this.adminClient) return null;
    try {
      const { data, error } = await this.adminClient
        .from('students')
        .select('*')
        .eq('uid', uid)
        .maybeSingle();
      if (error || !data) return null;
      return {
        uid: String(data.uid),
        displayName: String(data.display_name || 'JEE Aspirant'),
        email: String(data.email || ''),
        mobileNumber: typeof data.mobile_number === 'string' ? data.mobile_number : undefined,
        studentClass: normalizeClass(data.student_class),
        city: typeof data.city === 'string' ? data.city : undefined,
        authProvider: normalizeProvider(data.auth_provider),
        passwordConfigured: Boolean(data.password_configured),
        profileCompleted: Boolean(data.profile_completed),
        createdAtMs: toMillis(data.created_at),
        lastLoginAtMs: toMillis(data.last_login_at),
      };
    } catch {
      return null;
    }
  }

  async upsertStudent(input: {
    uid: string;
    displayName: string;
    email: string;
    mobileNumber?: string;
    studentClass?: StoredStudentClass;
    city?: string;
    authProvider?: StoredAuthProvider;
    passwordConfigured?: boolean;
    profileCompleted?: boolean;
    photoURL?: string;
  }): Promise<Omit<SqliteStudentRecord, 'passwordSaltHex' | 'passwordHashHex'> | null> {
    if (!this.adminClient) return null;
    try {
      const nowIso = new Date().toISOString();
      const row = {
        uid: input.uid,
        display_name: input.displayName.trim().slice(0, 120) || 'JEE Aspirant',
        email: input.email.trim().slice(0, 254),
        mobile_number: input.mobileNumber?.trim().slice(0, 20) || null,
        student_class: normalizeClass(input.studentClass) || null,
        city: input.city?.trim().slice(0, 80) || null,
        auth_provider: normalizeProvider(input.authProvider),
        password_configured: Boolean(input.passwordConfigured),
        profile_completed: Boolean(input.profileCompleted),
        photo_url: input.photoURL?.trim().slice(0, 512) || null,
        last_login_at: nowIso,
      };
      const { data, error } = await this.adminClient
        .from('students')
        .upsert(row, { onConflict: 'uid' })
        .select('*')
        .single();
      if (error || !data) return null;
      return {
        uid: String(data.uid),
        displayName: String(data.display_name),
        email: String(data.email),
        mobileNumber: typeof data.mobile_number === 'string' ? data.mobile_number : undefined,
        studentClass: normalizeClass(data.student_class),
        city: typeof data.city === 'string' ? data.city : undefined,
        authProvider: normalizeProvider(data.auth_provider),
        passwordConfigured: Boolean(data.password_configured),
        profileCompleted: Boolean(data.profile_completed),
        createdAtMs: toMillis(data.created_at),
        lastLoginAtMs: toMillis(data.last_login_at),
      };
    } catch {
      return null;
    }
  }

  async listDownloads(userId: string, limitCount = 100): Promise<SqliteDownloadRecord[]> {
    if (!this.adminClient) return [];
    try {
      const { data, error } = await this.adminClient
        .from('student_downloads')
        .select('*')
        .eq('user_id', userId)
        .order('downloaded_at', { ascending: false })
        .limit(limitCount);
      if (error || !Array.isArray(data)) return [];
      return data.map((row) => ({
        downloadId: String(row.download_id),
        userId: String(row.user_id),
        materialId: String(row.material_id),
        materialTitle: String(row.material_title),
        materialType: String(row.material_type),
        subject: String(row.subject),
        examTrack: String(row.exam_track),
        downloadedAtMs: toMillis(row.downloaded_at),
      }));
    } catch {
      return [];
    }
  }

  async recordDownload(record: SqliteDownloadRecord): Promise<SqliteDownloadRecord[] | null> {
    if (!this.adminClient) return null;
    try {
      const { error } = await this.adminClient.from('student_downloads').upsert(
        {
          download_id: record.downloadId,
          user_id: record.userId,
          material_id: record.materialId,
          material_title: record.materialTitle,
          material_type: record.materialType,
          subject: record.subject,
          exam_track: record.examTrack,
          downloaded_at: new Date(record.downloadedAtMs).toISOString(),
        },
        { onConflict: 'download_id' },
      );
      if (error) return null;
      return this.listDownloads(record.userId);
    } catch {
      return null;
    }
  }

  async deleteDownload(userId: string, downloadId: string): Promise<boolean> {
    if (!this.adminClient) return false;
    try {
      const { error } = await this.adminClient
        .from('student_downloads')
        .delete()
        .eq('user_id', userId)
        .eq('download_id', downloadId);
      return !error;
    } catch {
      return false;
    }
  }

  async listBookmarks(userId: string, limitCount = 100): Promise<SqliteBookmarkRecord[]> {
    if (!this.adminClient) return [];
    try {
      const { data, error } = await this.adminClient
        .from('student_bookmarks')
        .select('*')
        .eq('user_id', userId)
        .order('saved_at', { ascending: false })
        .limit(limitCount);
      if (error || !Array.isArray(data)) return [];
      return data.map((row) => ({
        bookmarkId: String(row.bookmark_id),
        userId: String(row.user_id),
        materialId: String(row.material_id),
        materialTitle: String(row.material_title),
        materialType: String(row.material_type),
        subject: String(row.subject),
        examTrack: String(row.exam_track),
        savedAtMs: toMillis(row.saved_at),
      }));
    } catch {
      return [];
    }
  }

  async toggleBookmark(
    record: SqliteBookmarkRecord,
  ): Promise<{ bookmarked: boolean; bookmarks: SqliteBookmarkRecord[] } | null> {
    if (!this.adminClient) return null;
    try {
      const { data: existing } = await this.adminClient
        .from('student_bookmarks')
        .select('bookmark_id')
        .eq('user_id', record.userId)
        .eq('material_id', record.materialId)
        .maybeSingle();

      if (existing?.bookmark_id) {
        await this.adminClient
          .from('student_bookmarks')
          .delete()
          .eq('bookmark_id', existing.bookmark_id);
        return {
          bookmarked: false,
          bookmarks: await this.listBookmarks(record.userId),
        };
      }

      const { error } = await this.adminClient.from('student_bookmarks').upsert(
        {
          bookmark_id: record.bookmarkId,
          user_id: record.userId,
          material_id: record.materialId,
          material_title: record.materialTitle,
          material_type: record.materialType,
          subject: record.subject,
          exam_track: record.examTrack,
          saved_at: new Date(record.savedAtMs).toISOString(),
        },
        { onConflict: 'bookmark_id' },
      );
      if (error) return null;

      return {
        bookmarked: true,
        bookmarks: await this.listBookmarks(record.userId),
      };
    } catch {
      return null;
    }
  }

  async insertMaterialRequest(req: SqliteMaterialRequestRecord): Promise<boolean> {
    if (!this.adminClient) return false;
    try {
      const { error } = await this.adminClient.from('material_requests').insert({
        request_id: req.requestId,
        user_id: req.userId ?? null,
        student_name: req.studentName,
        email: req.email,
        material_title: req.materialTitle,
        subject: req.subject,
        exam_track: req.examTrack,
        notes: req.notes,
        created_at: new Date(req.createdAtMs).toISOString(),
      });
      return !error;
    } catch {
      return false;
    }
  }

  async listAllStudentsWithDownloads(): Promise<PublicStudentWithDownloads[] | null> {
    if (!this.adminClient) return null;
    try {
      const [studentsRes, downloadsRes] = await Promise.all([
        this.adminClient.from('students').select('*').order('created_at', { ascending: false }),
        this.adminClient
          .from('student_downloads')
          .select('*')
          .order('downloaded_at', { ascending: false }),
      ]);

      if (studentsRes.error || !Array.isArray(studentsRes.data)) return null;

      const downloadsByUser = new Map<string, SqliteDownloadRecord[]>();
      if (Array.isArray(downloadsRes.data)) {
        for (const row of downloadsRes.data) {
          const dl: SqliteDownloadRecord = {
            downloadId: String(row.download_id),
            userId: String(row.user_id),
            materialId: String(row.material_id),
            materialTitle: String(row.material_title),
            materialType: String(row.material_type),
            subject: String(row.subject),
            examTrack: String(row.exam_track),
            downloadedAtMs: toMillis(row.downloaded_at),
          };
          const bucket = downloadsByUser.get(dl.userId);
          if (bucket) bucket.push(dl);
          else downloadsByUser.set(dl.userId, [dl]);
        }
      }

      return studentsRes.data.map((row) => ({
        uid: String(row.uid),
        displayName: String(row.display_name || 'JEE Aspirant'),
        email: String(row.email || ''),
        mobileNumber: typeof row.mobile_number === 'string' ? row.mobile_number : undefined,
        studentClass: normalizeClass(row.student_class),
        city: typeof row.city === 'string' ? row.city : undefined,
        authProvider: normalizeProvider(row.auth_provider),
        passwordConfigured: Boolean(row.password_configured),
        profileCompleted: Boolean(row.profile_completed),
        createdAtMs: toMillis(row.created_at),
        lastLoginAtMs: toMillis(row.last_login_at),
        downloads: downloadsByUser.get(String(row.uid)) || [],
      }));
    } catch {
      return null;
    }
  }

  async listMaterials(): Promise<{ materials: SupabaseMaterialRecord[]; deletedIds: string[] } | null> {
    const client = this.adminClient || this.authClient;
    if (!client) return null;
    try {
      const [matsRes, delRes] = await Promise.all([
        client.from('materials').select('*').order('created_at_ms', { ascending: false }).limit(1000),
        client.from('deleted_materials').select('material_id'),
      ]);
      if (matsRes.error) return null;

      const materials: SupabaseMaterialRecord[] = (matsRes.data || []).map((row) => ({
        materialId: String(row.material_id),
        slug: String(row.slug || row.material_id),
        title: String(row.title || ''),
        tag: String(row.tag || 'JEE'),
        materialType: (row.material_type as SupabaseMaterialRecord['materialType']) || 'Notes',
        subject: (row.subject as SupabaseMaterialRecord['subject']) || 'Physics',
        examTrack: (row.exam_track as SupabaseMaterialRecord['examTrack']) || 'Both',
        description: String(row.description || ''),
        highlights: Array.isArray(row.highlights) ? row.highlights.map(String) : [],
        chapterRows: Array.isArray(row.chapter_rows)
          ? row.chapter_rows.map((r: { volume?: unknown; chapters?: unknown }) => ({
              volume: String(r?.volume || ''),
              chapters: String(r?.chapters || ''),
            }))
          : [],
        seoTitle: typeof row.seo_title === 'string' ? row.seo_title : undefined,
        seoDescription: typeof row.seo_description === 'string' ? row.seo_description : undefined,
        dateUploaded: String(row.date_uploaded || ''),
        externalUrl: typeof row.external_url === 'string' ? row.external_url : undefined,
        hasAttachedPdf: Boolean(row.has_attached_pdf),
        pdfFileSizeBytes: Number(row.pdf_file_size_bytes || 0),
        pageCount: Number(row.page_count || 24),
        fileSizeLabel: String(row.file_size_label || 'PDF'),
        filename: String(row.filename || `${row.material_id}.pdf`),
        createdAtMs: Number(row.created_at_ms || Date.now()),
        updatedAtMs: Number(row.updated_at_ms || Date.now()),
      }));

      const deletedIds = Array.isArray(delRes.data)
        ? delRes.data.map((r) => String(r.material_id))
        : [];

      return { materials, deletedIds };
    } catch {
      return null;
    }
  }

  async upsertMaterial(record: SupabaseMaterialRecord, pdfBuffer?: Buffer): Promise<boolean> {
    if (!this.adminClient) return false;
    try {
      const { error } = await this.adminClient.from('materials').upsert(
        {
          material_id: record.materialId,
          slug: record.slug,
          title: record.title,
          tag: record.tag,
          material_type: record.materialType,
          subject: record.subject,
          exam_track: record.examTrack,
          description: record.description,
          highlights: record.highlights,
          chapter_rows: record.chapterRows,
          seo_title: record.seoTitle || null,
          seo_description: record.seoDescription || null,
          date_uploaded: record.dateUploaded,
          external_url: record.externalUrl || null,
          has_attached_pdf: record.hasAttachedPdf,
          pdf_file_size_bytes: record.pdfFileSizeBytes,
          page_count: record.pageCount,
          file_size_label: record.fileSizeLabel,
          filename: record.filename,
          created_at_ms: record.createdAtMs,
          updated_at_ms: record.updatedAtMs,
        },
        { onConflict: 'material_id' },
      );
      if (error) return false;

      if (pdfBuffer && pdfBuffer.length > 0 && pdfBuffer.length <= 10 * 1024 * 1024) {
        await this.adminClient.from('material_files').upsert(
          {
            material_id: record.materialId,
            filename: record.filename,
            base64_data: pdfBuffer.toString('base64'),
            size_bytes: pdfBuffer.length,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'material_id' },
        );
      }

      return true;
    } catch {
      return false;
    }
  }

  async deleteMaterial(materialId: string): Promise<boolean> {
    if (!this.adminClient) return false;
    try {
      await Promise.all([
        this.adminClient.from('materials').delete().eq('material_id', materialId),
        this.adminClient
          .from('deleted_materials')
          .upsert({ material_id: materialId }, { onConflict: 'material_id' }),
      ]);
      return true;
    } catch {
      return false;
    }
  }

  async getMaterialPdf(materialId: string): Promise<{ filename: string; buffer: Buffer } | null> {
    const client = this.adminClient || this.authClient;
    if (!client) return null;
    try {
      const { data, error } = await client
        .from('material_files')
        .select('filename, base64_data')
        .eq('material_id', materialId)
        .maybeSingle();
      if (error || !data?.base64_data) return null;
      return {
        filename: String(data.filename || `${materialId}.pdf`),
        buffer: Buffer.from(String(data.base64_data), 'base64'),
      };
    } catch {
      return null;
    }
  }
}
