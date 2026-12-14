import type { StudentClass, StudentProfile } from '../types.ts';

export const ALLOWED_USER_PROFILE_KEYS = new Set<string>([
  'uid',
  'displayName',
  'email',
  'photoURL',
  'mobileNumber',
  'studentClass',
  'city',
  'authProvider',
  'passwordConfigured',
  'profileCompleted',
  'createdAt',
  'lastLoginAt',
]);

export function formatStudentAuthError(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : String(error || fallback);
  const trimmed = raw.trim();

  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed) as { error?: unknown; message?: unknown };
      const innerRaw =
        typeof parsed.error === 'string'
          ? parsed.error
          : typeof parsed.message === 'string'
            ? parsed.message
            : '';
      const inner = innerRaw.trim();
      if (inner.length > 0) {
        if (
          inner.toLowerCase().includes('permission') ||
          inner.toLowerCase().includes('row-level security')
        ) {
          return 'Unable to sync your student profile permissions right now. Please sign out and sign in once more, or retry saving.';
        }
        return inner;
      }
    } catch {
      // Fall through to standard message checks
    }
  }

  const lower = raw.toLowerCase();
  if (lower.includes('popup-closed-by-user') || lower.includes('user_cancelled')) {
    return 'Sign-in window was closed before completing.';
  }
  if (lower.includes('popup-blocked')) {
    return 'Pop-up was blocked by your browser. Please allow pop-ups and try again.';
  }
  if (lower.includes('network-request-failed') || lower.includes('failed to fetch')) {
    return 'Network error contacting authentication service. Please check your connection and try again.';
  }
  if (
    lower.includes('email logins are disabled') ||
    lower.includes('signup is disabled') ||
    lower.includes('operation-not-allowed')
  ) {
    return 'Direct email/password sign-in is currently disabled. Please click "Continue with Google" above.';
  }
  if (
    lower.includes('user already registered') ||
    lower.includes('already been registered') ||
    lower.includes('email-already-in-use')
  ) {
    return 'An account with this email already exists. Switch to Existing Student Log In or Continue with Google.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please verify your email address from the confirmation link in your inbox before logging in.';
  }
  if (
    lower.includes('invalid login credentials') ||
    lower.includes('invalid_credentials') ||
    lower.includes('wrong-password') ||
    lower.includes('user-not-found')
  ) {
    return 'Invalid email or password. Please double-check and try again.';
  }
  if (lower.includes('password should be at least') || lower.includes('weak-password')) {
    return 'Please choose a stronger password with at least 6 characters.';
  }
  if (lower.includes('unable to validate email address') || lower.includes('invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many sign-in attempts. Please wait a minute and try again.';
  }
  if (lower.includes('row-level security') || lower.includes('insufficient permissions')) {
    return 'Unable to save student profile permissions right now. Please retry or sign in again.';
  }
  return raw || fallback;
}

export function isStudentAccountComplete(
  hasAuthUser: boolean,
  profile: StudentProfile | null | undefined,
): boolean {
  return Boolean(
    hasAuthUser &&
      profile?.profileCompleted &&
      profile?.mobileNumber,
  );
}

export function isValidStudentClass(value: unknown): value is StudentClass {
  return value === '11th' || value === '12th' || value === '12th +';
}

export function isValidMobileNumber(value: unknown): value is string {
  return typeof value === 'string' && /^[+0-9\s-]{7,20}$/.test(value.trim());
}

export function isValidCity(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return trimmed.length >= 2 && trimmed.length <= 80;
}

export function isTimestampLike(value: unknown): boolean {
  if (typeof value === 'string') return !Number.isNaN(Date.parse(value));
  if (!value || typeof value !== 'object') return false;
  const candidate = value as { toMillis?: unknown; seconds?: unknown };
  return typeof candidate.toMillis === 'function' || typeof candidate.seconds === 'number';
}

export function needsUserProfileMigration(
  existingData: Record<string, unknown>,
  expectedUid: string,
): boolean {
  if (existingData.uid !== expectedUid) return true;
  if (
    typeof existingData.displayName !== 'string' ||
    existingData.displayName.trim().length < 1 ||
    existingData.displayName.length > 120
  ) {
    return true;
  }
  if (
    typeof existingData.email !== 'string' ||
    existingData.email.trim().length < 3 ||
    existingData.email.length > 254
  ) {
    return true;
  }
  if (!isTimestampLike(existingData.createdAt)) {
    return true;
  }

  for (const key of Object.keys(existingData)) {
    if (!ALLOWED_USER_PROFILE_KEYS.has(key)) {
      return true;
    }
    if (existingData[key] === null || existingData[key] === undefined) {
      return true;
    }
  }

  if (
    'photoURL' in existingData &&
    (typeof existingData.photoURL !== 'string' || existingData.photoURL.length > 512)
  ) {
    return true;
  }
  if (
    'mobileNumber' in existingData &&
    (typeof existingData.mobileNumber !== 'string' ||
      existingData.mobileNumber.length < 7 ||
      existingData.mobileNumber.length > 20 ||
      !isValidMobileNumber(existingData.mobileNumber))
  ) {
    return true;
  }
  if ('studentClass' in existingData && !isValidStudentClass(existingData.studentClass)) {
    return true;
  }
  if (
    'city' in existingData &&
    (typeof existingData.city !== 'string' ||
      existingData.city.length < 2 ||
      existingData.city.length > 80 ||
      !isValidCity(existingData.city))
  ) {
    return true;
  }
  if (
    'authProvider' in existingData &&
    existingData.authProvider !== 'google' &&
    existingData.authProvider !== 'password' &&
    existingData.authProvider !== 'google+password'
  ) {
    return true;
  }
  if ('passwordConfigured' in existingData && typeof existingData.passwordConfigured !== 'boolean') {
    return true;
  }
  if ('profileCompleted' in existingData && typeof existingData.profileCompleted !== 'boolean') {
    return true;
  }

  return false;
}

export interface SanitizedUserDocInput {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  mobileNumber?: string;
  studentClass?: StudentClass;
  city?: string;
  authProvider: 'google' | 'password' | 'google+password';
  passwordConfigured: boolean;
  profileCompleted: boolean;
}

export function buildBlueprintSafeUserFields(input: SanitizedUserDocInput): Record<string, unknown> {
  const safeDisplayName = input.displayName.trim().slice(0, 120) || 'JEE Aspirant';
  const safeEmail = input.email.trim().slice(0, 254) || `${input.uid}@jeestudio.local`;

  const out: Record<string, unknown> = {
    uid: input.uid,
    displayName: safeDisplayName,
    email: safeEmail,
    authProvider: input.authProvider,
    passwordConfigured: Boolean(input.passwordConfigured),
    profileCompleted: Boolean(input.profileCompleted),
  };

  if (typeof input.photoURL === 'string' && input.photoURL.trim().length > 0) {
    out.photoURL = input.photoURL.trim().slice(0, 512);
  }
  if (isValidMobileNumber(input.mobileNumber)) {
    out.mobileNumber = input.mobileNumber.trim().slice(0, 20);
  }
  if (isValidStudentClass(input.studentClass)) {
    out.studentClass = input.studentClass;
  }
  if (isValidCity(input.city)) {
    out.city = input.city.trim().slice(0, 80);
  }

  return out;
}
