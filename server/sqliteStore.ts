import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export type StoredAuthProvider = 'google' | 'password' | 'google+password';
export type StoredStudentClass = '11th' | '12th' | '12th +';

export interface SqliteDownloadRecord {
  downloadId: string;
  userId: string;
  materialId: string;
  materialTitle: string;
  materialType: string;
  subject: string;
  examTrack: string;
  downloadedAtMs: number;
}

export interface SqliteBookmarkRecord {
  bookmarkId: string;
  userId: string;
  materialId: string;
  materialTitle: string;
  materialType: string;
  subject: string;
  examTrack: string;
  savedAtMs: number;
}

export interface SqliteStudentRecord {
  uid: string;
  displayName: string;
  email: string;
  mobileNumber?: string;
  studentClass?: StoredStudentClass;
  city?: string;
  authProvider: StoredAuthProvider;
  passwordConfigured: boolean;
  passwordSaltHex?: string;
  passwordHashHex?: string;
  profileCompleted: boolean;
  createdAtMs: number;
  lastLoginAtMs: number;
}

export interface SqliteMaterialRequestRecord {
  requestId: string;
  userId?: string;
  studentName: string;
  email: string;
  materialTitle: string;
  subject: string;
  examTrack: string;
  notes: string;
  createdAtMs: number;
}

export interface PublicStudentWithDownloads
  extends Omit<SqliteStudentRecord, 'passwordSaltHex' | 'passwordHashHex'> {
  downloads: SqliteDownloadRecord[];
}

interface StudentRow {
  uid: string;
  display_name: string;
  email: string;
  mobile_number: string | null;
  student_class: string | null;
  city: string | null;
  auth_provider: string;
  password_configured: number;
  password_salt_hex: string | null;
  password_hash_hex: string | null;
  profile_completed: number;
  created_at_ms: number;
  last_login_at_ms: number;
}

interface DownloadRow {
  download_id: string;
  user_id: string;
  material_id: string;
  material_title: string;
  material_type: string;
  subject: string;
  exam_track: string;
  downloaded_at_ms: number;
}

interface BookmarkRow {
  bookmark_id: string;
  user_id: string;
  material_id: string;
  material_title: string;
  material_type: string;
  subject: string;
  exam_track: string;
  saved_at_ms: number;
}

function normalizeClass(value: unknown): StoredStudentClass | undefined {
  if (value === '11th' || value === '12th' || value === '12th +') return value;
  return undefined;
}

function normalizeProvider(value: unknown): StoredAuthProvider {
  if (value === 'google' || value === 'password' || value === 'google+password') return value;
  return 'google';
}

function mapStudentRow(row: StudentRow): SqliteStudentRecord {
  return {
    uid: row.uid,
    displayName: row.display_name,
    email: row.email,
    mobileNumber: row.mobile_number ?? undefined,
    studentClass: normalizeClass(row.student_class),
    city: row.city ?? undefined,
    authProvider: normalizeProvider(row.auth_provider),
    passwordConfigured: Boolean(row.password_configured),
    passwordSaltHex: row.password_salt_hex ?? undefined,
    passwordHashHex: row.password_hash_hex ?? undefined,
    profileCompleted: Boolean(row.profile_completed),
    createdAtMs: Number(row.created_at_ms),
    lastLoginAtMs: Number(row.last_login_at_ms),
  };
}

function mapDownloadRow(row: DownloadRow): SqliteDownloadRecord {
  return {
    downloadId: row.download_id,
    userId: row.user_id,
    materialId: row.material_id,
    materialTitle: row.material_title,
    materialType: row.material_type,
    subject: row.subject,
    examTrack: row.exam_track,
    downloadedAtMs: Number(row.downloaded_at_ms),
  };
}

function mapBookmarkRow(row: BookmarkRow): SqliteBookmarkRecord {
  return {
    bookmarkId: row.bookmark_id,
    userId: row.user_id,
    materialId: row.material_id,
    materialTitle: row.material_title,
    materialType: row.material_type,
    subject: row.subject,
    examTrack: row.exam_track,
    savedAtMs: Number(row.saved_at_ms),
  };
}

export function stripStudentSecrets(
  record: SqliteStudentRecord,
): Omit<SqliteStudentRecord, 'passwordSaltHex' | 'passwordHashHex'> {
  const { passwordSaltHex: _salt, passwordHashHex: _hash, ...safe } = record;
  return safe;
}

export class SqliteStudentStore {
  private readonly db: DatabaseSync;

  constructor(dbPath: string) {
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    if (dbPath !== ':memory:') {
      this.db.exec('PRAGMA journal_mode = WAL;');
    }
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS students (
        uid TEXT PRIMARY KEY,
        display_name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE COLLATE NOCASE,
        mobile_number TEXT,
        student_class TEXT,
        city TEXT,
        auth_provider TEXT NOT NULL DEFAULT 'google',
        password_configured INTEGER NOT NULL DEFAULT 0,
        password_salt_hex TEXT,
        password_hash_hex TEXT,
        profile_completed INTEGER NOT NULL DEFAULT 0,
        created_at_ms INTEGER NOT NULL,
        last_login_at_ms INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS student_downloads (
        download_id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        material_id TEXT NOT NULL,
        material_title TEXT NOT NULL,
        material_type TEXT NOT NULL,
        subject TEXT NOT NULL,
        exam_track TEXT NOT NULL,
        downloaded_at_ms INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES students(uid) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_student_downloads_user
        ON student_downloads(user_id, downloaded_at_ms DESC);

      CREATE TABLE IF NOT EXISTS student_bookmarks (
        bookmark_id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        material_id TEXT NOT NULL,
        material_title TEXT NOT NULL,
        material_type TEXT NOT NULL,
        subject TEXT NOT NULL,
        exam_track TEXT NOT NULL,
        saved_at_ms INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES students(uid) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_student_bookmarks_user
        ON student_bookmarks(user_id, saved_at_ms DESC);

      CREATE TABLE IF NOT EXISTS material_requests (
        request_id TEXT PRIMARY KEY,
        user_id TEXT,
        student_name TEXT NOT NULL,
        email TEXT NOT NULL,
        material_title TEXT NOT NULL,
        subject TEXT NOT NULL,
        exam_track TEXT NOT NULL,
        notes TEXT NOT NULL,
        created_at_ms INTEGER NOT NULL
      );
    `);
  }

  close(): void {
    this.db.close();
  }

  getStudentByUid(uid: string): SqliteStudentRecord | null {
    const row = this.db
      .prepare('SELECT * FROM students WHERE uid = ? LIMIT 1')
      .get(uid) as StudentRow | undefined;
    return row ? mapStudentRow(row) : null;
  }

  getStudentByEmail(email: string): SqliteStudentRecord | null {
    const clean = email.trim();
    if (!clean) return null;
    const row = this.db
      .prepare('SELECT * FROM students WHERE email = ? COLLATE NOCASE LIMIT 1')
      .get(clean) as StudentRow | undefined;
    return row ? mapStudentRow(row) : null;
  }

  upsertStudent(input: {
    uid: string;
    displayName: string;
    email: string;
    mobileNumber?: string;
    studentClass?: StoredStudentClass;
    city?: string;
    authProvider?: StoredAuthProvider;
    passwordConfigured?: boolean;
    passwordSaltHex?: string;
    passwordHashHex?: string;
    profileCompleted?: boolean;
    createdAtMs?: number;
    lastLoginAtMs?: number;
  }): SqliteStudentRecord {
    const existingByUid = this.getStudentByUid(input.uid);
    const existingByEmail =
      !existingByUid && input.email ? this.getStudentByEmail(input.email) : null;
    const targetUid = existingByUid?.uid || existingByEmail?.uid || input.uid;
    const existing = existingByUid || existingByEmail;

    const nowMs = Date.now();
    const displayName =
      input.displayName.trim().slice(0, 120) || existing?.displayName || 'JEE Aspirant';
    const email = (input.email.trim() || existing?.email || `${targetUid}@jeestudio.local`).slice(
      0,
      254,
    );
    const mobileNumber =
      input.mobileNumber && input.mobileNumber.trim()
        ? input.mobileNumber.trim().slice(0, 20)
        : existing?.mobileNumber ?? null;
    const studentClass =
      normalizeClass(input.studentClass) || existing?.studentClass || null;
    const city =
      input.city && input.city.trim()
        ? input.city.trim().slice(0, 80)
        : existing?.city ?? null;
    const passwordSaltHex = input.passwordSaltHex || existing?.passwordSaltHex || null;
    const passwordHashHex = input.passwordHashHex || existing?.passwordHashHex || null;
    const passwordConfigured = Boolean(
      input.passwordConfigured ?? existing?.passwordConfigured ?? Boolean(passwordHashHex),
    );
    const authProvider = normalizeProvider(
      input.authProvider ||
        (existing?.authProvider === 'password' && input.authProvider === 'google'
          ? 'google+password'
          : existing?.authProvider || 'google'),
    );
    const profileCompleted = Boolean(
      input.profileCompleted ?? existing?.profileCompleted ?? false,
    );
    const createdAtMs = existing?.createdAtMs || input.createdAtMs || nowMs;
    const lastLoginAtMs = input.lastLoginAtMs || nowMs;

    this.db
      .prepare(
        `
        INSERT INTO students (
          uid, display_name, email, mobile_number, student_class, city,
          auth_provider, password_configured, password_salt_hex, password_hash_hex,
          profile_completed, created_at_ms, last_login_at_ms
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(uid) DO UPDATE SET
          display_name = excluded.display_name,
          email = excluded.email,
          mobile_number = excluded.mobile_number,
          student_class = excluded.student_class,
          city = excluded.city,
          auth_provider = excluded.auth_provider,
          password_configured = excluded.password_configured,
          password_salt_hex = COALESCE(excluded.password_salt_hex, students.password_salt_hex),
          password_hash_hex = COALESCE(excluded.password_hash_hex, students.password_hash_hex),
          profile_completed = excluded.profile_completed,
          last_login_at_ms = excluded.last_login_at_ms
      `,
      )
      .run(
        targetUid,
        displayName,
        email,
        mobileNumber,
        studentClass,
        city,
        authProvider,
        passwordConfigured ? 1 : 0,
        passwordSaltHex,
        passwordHashHex,
        profileCompleted ? 1 : 0,
        createdAtMs,
        lastLoginAtMs,
      );

    return this.getStudentByUid(targetUid)!;
  }

  touchLogin(uid: string): void {
    this.db
      .prepare('UPDATE students SET last_login_at_ms = ? WHERE uid = ?')
      .run(Date.now(), uid);
  }

  listDownloads(userId: string, limitCount = 100): SqliteDownloadRecord[] {
    const rows = this.db
      .prepare(
        'SELECT * FROM student_downloads WHERE user_id = ? ORDER BY downloaded_at_ms DESC LIMIT ?',
      )
      .all(userId, limitCount) as unknown as DownloadRow[];
    return rows.map(mapDownloadRow);
  }

  recordDownload(record: SqliteDownloadRecord): SqliteDownloadRecord[] {
    this.db
      .prepare(
        `
        INSERT OR REPLACE INTO student_downloads (
          download_id, user_id, material_id, material_title, material_type,
          subject, exam_track, downloaded_at_ms
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      )
      .run(
        record.downloadId,
        record.userId,
        record.materialId,
        record.materialTitle,
        record.materialType,
        record.subject,
        record.examTrack,
        record.downloadedAtMs,
      );
    this.touchLogin(record.userId);
    return this.listDownloads(record.userId);
  }

  deleteDownload(userId: string, downloadId: string): void {
    this.db
      .prepare('DELETE FROM student_downloads WHERE user_id = ? AND download_id = ?')
      .run(userId, downloadId);
  }

  listBookmarks(userId: string, limitCount = 100): SqliteBookmarkRecord[] {
    const rows = this.db
      .prepare(
        'SELECT * FROM student_bookmarks WHERE user_id = ? ORDER BY saved_at_ms DESC LIMIT ?',
      )
      .all(userId, limitCount) as unknown as BookmarkRow[];
    return rows.map(mapBookmarkRow);
  }

  toggleBookmark(record: SqliteBookmarkRecord): {
    bookmarked: boolean;
    bookmarks: SqliteBookmarkRecord[];
  } {
    const existing = this.db
      .prepare(
        'SELECT bookmark_id FROM student_bookmarks WHERE user_id = ? AND material_id = ? LIMIT 1',
      )
      .get(record.userId, record.materialId) as { bookmark_id: string } | undefined;

    if (existing) {
      this.db
        .prepare('DELETE FROM student_bookmarks WHERE bookmark_id = ?')
        .run(existing.bookmark_id);
      return {
        bookmarked: false,
        bookmarks: this.listBookmarks(record.userId),
      };
    }

    this.db
      .prepare(
        `
        INSERT OR REPLACE INTO student_bookmarks (
          bookmark_id, user_id, material_id, material_title, material_type,
          subject, exam_track, saved_at_ms
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      )
      .run(
        record.bookmarkId,
        record.userId,
        record.materialId,
        record.materialTitle,
        record.materialType,
        record.subject,
        record.examTrack,
        record.savedAtMs,
      );

    return {
      bookmarked: true,
      bookmarks: this.listBookmarks(record.userId),
    };
  }

  insertMaterialRequest(req: SqliteMaterialRequestRecord): void {
    this.db
      .prepare(
        `
        INSERT OR REPLACE INTO material_requests (
          request_id, user_id, student_name, email, material_title,
          subject, exam_track, notes, created_at_ms
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      )
      .run(
        req.requestId,
        req.userId ?? null,
        req.studentName,
        req.email,
        req.materialTitle,
        req.subject,
        req.examTrack,
        req.notes,
        req.createdAtMs,
      );
  }

  listAllStudentsWithDownloads(): PublicStudentWithDownloads[] {
    const studentRows = this.db
      .prepare('SELECT * FROM students ORDER BY created_at_ms DESC')
      .all() as unknown as StudentRow[];
    const downloadRows = this.db
      .prepare('SELECT * FROM student_downloads ORDER BY downloaded_at_ms DESC')
      .all() as unknown as DownloadRow[];

    const downloadsByUser = new Map<string, SqliteDownloadRecord[]>();
    for (const row of downloadRows) {
      const mapped = mapDownloadRow(row);
      const bucket = downloadsByUser.get(mapped.userId);
      if (bucket) {
        bucket.push(mapped);
      } else {
        downloadsByUser.set(mapped.userId, [mapped]);
      }
    }

    return studentRows.map((row) => {
      const safe = stripStudentSecrets(mapStudentRow(row));
      return {
        ...safe,
        downloads: downloadsByUser.get(safe.uid) || [],
      };
    });
  }

  migrateFromLegacyJson(legacyJsonPath: string): number {
    if (!fs.existsSync(legacyJsonPath)) return 0;
    try {
      const raw = fs.readFileSync(legacyJsonPath, 'utf8');
      const parsed = JSON.parse(raw) as Record<
        string,
        Partial<SqliteStudentRecord> & { downloads?: SqliteDownloadRecord[] }
      >;
      if (!parsed || typeof parsed !== 'object') return 0;

      let migrated = 0;
      for (const [keyUid, entry] of Object.entries(parsed)) {
        if (!entry || typeof entry !== 'object' || !entry.email) continue;
        const uid = String(entry.uid || keyUid).slice(0, 128);
        if (this.getStudentByUid(uid)) continue;

        this.upsertStudent({
          uid,
          displayName: String(entry.displayName || 'JEE Aspirant'),
          email: String(entry.email),
          mobileNumber: entry.mobileNumber,
          studentClass: normalizeClass(entry.studentClass),
          city: entry.city,
          authProvider: normalizeProvider(entry.authProvider),
          passwordConfigured: Boolean(entry.passwordConfigured),
          passwordSaltHex: entry.passwordSaltHex,
          passwordHashHex: entry.passwordHashHex,
          profileCompleted: Boolean(entry.profileCompleted),
          createdAtMs: Number(entry.createdAtMs || Date.now()),
          lastLoginAtMs: Number(entry.lastLoginAtMs || Date.now()),
        });

        if (Array.isArray(entry.downloads)) {
          for (const dl of entry.downloads) {
            if (!dl?.downloadId || !dl?.materialId) continue;
            this.recordDownload({
              downloadId: String(dl.downloadId).slice(0, 128),
              userId: uid,
              materialId: String(dl.materialId).slice(0, 80),
              materialTitle: String(dl.materialTitle || '').slice(0, 160),
              materialType: String(dl.materialType || 'Notes').slice(0, 40),
              subject: String(dl.subject || 'Physics').slice(0, 30),
              examTrack: String(dl.examTrack || 'Both').slice(0, 30),
              downloadedAtMs: Number(dl.downloadedAtMs || Date.now()),
            });
          }
        }
        migrated++;
      }
      return migrated;
    } catch {
      return 0;
    }
  }
}
