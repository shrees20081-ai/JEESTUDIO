import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateAdminAccess,
  isConfiguredAdminEmail,
  isPrimaryAdminEmail,
  mapAdminAuthError,
  normalizeAdminEmail,
  PRIMARY_ADMIN_EMAIL,
  validateAdminLoginInput,
} from './adminAuth.ts';

test('normalizes admin username and email casing', () => {
  assert.equal(PRIMARY_ADMIN_EMAIL, 'admin@jeestudio.in');
  assert.equal(normalizeAdminEmail('  ADMIN@JEESTUDIO.IN  '), 'admin@jeestudio.in');
  assert.equal(normalizeAdminEmail('admin'), 'admin@jeestudio.in');
  assert.equal(isPrimaryAdminEmail('Admin@JeeStudio.in'), true);
  assert.equal(isPrimaryAdminEmail('student@gmail.com'), false);
  assert.equal(isConfiguredAdminEmail('admin@jeestudio.in'), true);
  assert.equal(isConfiguredAdminEmail('webpro.devolopers@gmail.com'), true);
  assert.equal(isConfiguredAdminEmail('easyfirms.software@gmail.com'), false);
});

test('validates admin login input cleanly', () => {
  assert.equal(validateAdminLoginInput('admin@jeestudio.in', 'TestPass123!'), null);
  assert.equal(validateAdminLoginInput('admin', 'TestPass123!'), null);
  assert.ok(validateAdminLoginInput('not-an-email', 'TestPass123!'));
  assert.ok(validateAdminLoginInput('admin@jeestudio.in', '123'));
});

test('evaluates admin access with verification and admin-doc safeguards', () => {
  assert.deepEqual(
    evaluateAdminAccess({
      email: 'admin@jeestudio.in',
      emailVerified: true,
      hasAdminDoc: false,
    }),
    { allowed: true, reason: 'ok' },
  );

  assert.deepEqual(
    evaluateAdminAccess({
      email: 'admin@jeestudio.in',
      emailVerified: false,
      hasAdminDoc: false,
    }),
    { allowed: false, reason: 'unverified' },
  );

  assert.deepEqual(
    evaluateAdminAccess({
      email: 'admin@jeestudio.in',
      emailVerified: false,
      hasAdminDoc: true,
    }),
    { allowed: true, reason: 'ok' },
  );

  assert.deepEqual(
    evaluateAdminAccess({
      email: 'student@gmail.com',
      emailVerified: true,
      hasAdminDoc: false,
    }),
    { allowed: false, reason: 'not-admin' },
  );
});

test('maps Firebase Auth errors to clear actionable admin messages', () => {
  const disabledMsg = mapAdminAuthError(
    new Error('Firebase: Error (auth/operation-not-allowed).'),
    'admin@jeestudio.in',
  );
  assert.match(disabledMsg, /Email\/Password sign-in is not enabled/i);
  assert.equal(disabledMsg.includes('admin@jeestudio.in'), false);

  const invalidMsg = mapAdminAuthError(
    new Error('Firebase: Error (auth/invalid-credential).'),
    'admin@jeestudio.in',
  );
  assert.match(invalidMsg, /Invalid credentials/i);
  assert.equal(invalidMsg.includes('admin@jeestudio.in'), false);
});
