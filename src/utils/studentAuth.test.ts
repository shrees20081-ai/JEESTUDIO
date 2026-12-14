import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBlueprintSafeUserFields,
  formatStudentAuthError,
  isStudentAccountComplete,
  needsUserProfileMigration,
} from './studentAuth.ts';

test('formatStudentAuthError maps Supabase RLS and auth errors into clean user messages', () => {
  const rlsErr = new Error(
    JSON.stringify({
      error: 'new row violates row-level security policy for table "students"',
    }),
  );
  const formattedRls = formatStudentAuthError(rlsErr, 'Fallback');
  assert.match(formattedRls, /sync your student profile permissions/i);

  assert.match(
    formatStudentAuthError(new Error('Invalid login credentials'), 'Fallback'),
    /Invalid email or password/i,
  );
  assert.match(
    formatStudentAuthError(new Error('User already registered'), 'Fallback'),
    /already exists/i,
  );
  assert.match(
    formatStudentAuthError(new Error('Email not confirmed'), 'Fallback'),
    /verify your email/i,
  );
  assert.match(
    formatStudentAuthError(new Error('Email logins are disabled'), 'Fallback'),
    /Continue with Google/i,
  );
});

test('needsUserProfileMigration detects missing createdAt, null values, or extra legacy keys', () => {
  const validDoc = {
    uid: 'user-1',
    displayName: 'Aarav',
    email: 'aarav@example.com',
    createdAt: '2026-12-12T10:00:00.000Z',
    lastLoginAt: '2026-12-12T10:00:00.000Z',
    profileCompleted: true,
  };
  assert.equal(needsUserProfileMigration(validDoc, 'user-1'), false);

  assert.equal(needsUserProfileMigration({ ...validDoc, role: 'student' }, 'user-1'), true);
  assert.equal(needsUserProfileMigration({ ...validDoc, photoURL: null }, 'user-1'), true);
  assert.equal(needsUserProfileMigration({ ...validDoc, city: '' }, 'user-1'), true);

  const withoutCreatedAt: Record<string, unknown> = { ...validDoc };
  delete withoutCreatedAt.createdAt;
  assert.equal(needsUserProfileMigration(withoutCreatedAt, 'user-1'), true);
});

test('buildBlueprintSafeUserFields strips invalid optional values and truncates within schema bounds', () => {
  const safe = buildBlueprintSafeUserFields({
    uid: 'abc123',
    displayName: '   ',
    email: 'student@example.com',
    photoURL: 'https://example.com/' + 'a'.repeat(600),
    mobileNumber: '',
    city: 'A',
    authProvider: 'google',
    passwordConfigured: false,
    profileCompleted: false,
  });

  assert.equal(safe.displayName, 'JEE Aspirant');
  assert.equal((safe.photoURL as string).length, 512);
  assert.equal('mobileNumber' in safe, false);
  assert.equal('city' in safe, false);
  assert.equal('studentClass' in safe, false);
});

test('isStudentAccountComplete requires user, mobileNumber, and profileCompleted without requiring password for Google accounts', () => {
  assert.equal(isStudentAccountComplete(false, null), false);
  assert.equal(
    isStudentAccountComplete(true, {
      uid: 'u1',
      displayName: 'A',
      email: 'a@b.com',
      authProvider: 'google',
      passwordConfigured: false,
      profileCompleted: true,
      mobileNumber: '+91 9876543210',
    }),
    true,
  );
  assert.equal(
    isStudentAccountComplete(true, {
      uid: 'u1',
      displayName: 'A',
      email: 'a@b.com',
      authProvider: 'google',
      passwordConfigured: false,
      profileCompleted: false,
      mobileNumber: '+91 9876543210',
    }),
    false,
  );
  assert.equal(
    isStudentAccountComplete(true, {
      uid: 'u1',
      displayName: 'A',
      email: 'a@b.com',
      authProvider: 'google',
      passwordConfigured: false,
      profileCompleted: true,
    }),
    false,
  );
});
