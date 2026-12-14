export const PRIMARY_ADMIN_EMAIL = 'admin@jeestudio.in';
export const OWNER_ADMIN_EMAIL = 'webpro.devolopers@gmail.com';

export function normalizeAdminEmail(raw: string): string {
  const trimmed = raw.trim().toLowerCase();
  if (trimmed === 'admin') {
    return PRIMARY_ADMIN_EMAIL;
  }
  return trimmed;
}

export function isPrimaryAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === PRIMARY_ADMIN_EMAIL;
}

export function isConfiguredAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return normalized === PRIMARY_ADMIN_EMAIL || normalized === OWNER_ADMIN_EMAIL;
}

export function validateAdminLoginInput(emailRaw: string, password: string): string | null {
  const normalized = normalizeAdminEmail(emailRaw);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return 'Please enter a valid administrator email address.';
  }
  if (!password || password.length < 6) {
    return 'Please enter your admin password (at least 6 characters).';
  }
  return null;
}

export interface AdminAccessInput {
  email: string | null | undefined;
  emailVerified: boolean;
  hasAdminDoc: boolean;
}

export interface AdminAccessResult {
  allowed: boolean;
  reason: 'ok' | 'unverified' | 'not-admin';
}

export function evaluateAdminAccess(input: AdminAccessInput): AdminAccessResult {
  if (input.hasAdminDoc) {
    return { allowed: true, reason: 'ok' };
  }
  if (isConfiguredAdminEmail(input.email)) {
    if (input.emailVerified) {
      return { allowed: true, reason: 'ok' };
    }
    return { allowed: false, reason: 'unverified' };
  }
  return { allowed: false, reason: 'not-admin' };
}

export function mapAdminAuthError(error: unknown, attemptedEmail: string): string {
  const raw = error instanceof Error ? error.message : String(error || '');
  if (
    raw.includes('auth/operation-not-allowed') ||
    raw.includes('PASSWORD_LOGIN_DISABLED')
  ) {
    return 'Email/Password sign-in is not enabled in authentication settings yet.';
  }
  if (
    raw.includes('auth/invalid-credential') ||
    raw.includes('auth/wrong-password') ||
    raw.includes('auth/user-not-found')
  ) {
    return `Invalid credentials${attemptedEmail ? ' for the entered account' : ''}.`;
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Too many failed sign-in attempts. Please wait a moment and try again.';
  }
  if (raw.includes('auth/invalid-email')) {
    return 'Please enter a valid administrator email address.';
  }
  return raw || 'Unable to sign in to Admin Panel.';
}
