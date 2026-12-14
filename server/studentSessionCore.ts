import crypto from 'node:crypto';

export interface StudentSessionTokenPayload {
  sub: string;
  email: string;
  role: 'student';
  exp: number;
}

const DEFAULT_STUDENT_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export function createStudentSessionToken(
  uid: string,
  email: string,
  secret: string,
  ttlMs = DEFAULT_STUDENT_TOKEN_TTL_MS,
): string {
  const payload: StudentSessionTokenPayload = {
    sub: uid,
    email,
    role: 'student',
    exp: Date.now() + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyStudentSessionToken(
  token: string | undefined,
  secret: string,
): StudentSessionTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as StudentSessionTokenPayload;
    if (
      !decoded ||
      decoded.role !== 'student' ||
      typeof decoded.sub !== 'string' ||
      !decoded.sub ||
      typeof decoded.email !== 'string' ||
      typeof decoded.exp !== 'number' ||
      decoded.exp <= Date.now()
    ) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function isValidStudentEmail(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length >= 3 && trimmed.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function isValidStudentMobile(value: string): boolean {
  return /^[+0-9\s-]{7,20}$/.test(value.trim());
}
