import crypto from 'node:crypto';

export const DEFAULT_ADMIN_USERNAME = 'admin@jeestudio.in';
export const ADMIN_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

export interface StoredAdminCredential {
  username: string;
  saltHex: string;
  hashHex: string;
  claimedAt: string;
}

export interface AdminTokenPayload {
  sub: string;
  role: 'admin';
  iat: number;
  exp: number;
}

export function normalizeAdminUsername(raw: string): string {
  const trimmed = raw.trim().toLowerCase();
  if (trimmed === 'admin') return DEFAULT_ADMIN_USERNAME;
  return trimmed;
}

export function getConfiguredAdminUsername(env: Record<string, string | undefined>): string {
  const raw = env.ADMIN_USERNAME?.trim().toLowerCase();
  return raw || DEFAULT_ADMIN_USERNAME;
}

export function hashPasswordWithScrypt(password: string, saltHex?: string): {
  saltHex: string;
  hashHex: string;
} {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { saltHex: salt, hashHex: derived };
}

export function verifyScryptPassword(
  password: string,
  saltHex: string,
  expectedHashHex: string,
): boolean {
  if (!password || !saltHex || !expectedHashHex) return false;
  try {
    const derived = crypto.scryptSync(password, saltHex, 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function verifyPlaintextConstantTime(candidate: string, expected: string): boolean {
  if (!candidate || !expected) return false;
  const a = crypto.createHash('sha256').update(candidate, 'utf8').digest();
  const b = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

export function createAdminSessionToken(
  username: string,
  signingSecret: string,
  nowMs = Date.now(),
): string {
  const payload: AdminTokenPayload = {
    sub: username,
    role: 'admin',
    iat: nowMs,
    exp: nowMs + ADMIN_TOKEN_TTL_MS,
  };
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', signingSecret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyAdminSessionToken(
  token: string | undefined,
  signingSecret: string,
  nowMs = Date.now(),
): AdminTokenPayload | null {
  if (!token || !signingSecret) return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const body = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!body || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', signingSecret).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as AdminTokenPayload;
    if (
      !decoded ||
      decoded.role !== 'admin' ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.exp !== 'number' ||
      decoded.exp <= nowMs
    ) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function isValidMaterialId(raw: string): boolean {
  return /^[a-z0-9-]{2,80}$/.test(raw);
}

export function isValidHttpUrl(raw: string | undefined): boolean {
  if (!raw) return true;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function slugifyMaterialId(raw: string): string {
  const base = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return base || 'jee-study-material';
}
