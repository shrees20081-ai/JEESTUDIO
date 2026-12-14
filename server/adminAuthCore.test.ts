import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAdminSessionToken,
  getConfiguredAdminUsername,
  hashPasswordWithScrypt,
  isValidHttpUrl,
  isValidMaterialId,
  normalizeAdminUsername,
  verifyAdminSessionToken,
  verifyPlaintextConstantTime,
  verifyScryptPassword,
} from './adminAuthCore.ts';

test('normalizes admin username and resolves configured default', () => {
  assert.equal(normalizeAdminUsername('admin'), 'admin@jeestudio.in');
  assert.equal(normalizeAdminUsername('  ADMIN@JEESTUDIO.IN '), 'admin@jeestudio.in');
  assert.equal(getConfiguredAdminUsername({}), 'admin@jeestudio.in');
  assert.equal(
    getConfiguredAdminUsername({ ADMIN_USERNAME: 'custom@jeestudio.in' }),
    'custom@jeestudio.in',
  );
});

test('hashes and verifies admin password via scrypt in constant time', () => {
  const { saltHex, hashHex } = hashPasswordWithScrypt('PassPhrase!2026');
  assert.equal(verifyScryptPassword('PassPhrase!2026', saltHex, hashHex), true);
  assert.equal(verifyScryptPassword('wrong-pass', saltHex, hashHex), false);
  assert.equal(verifyPlaintextConstantTime('secret-val', 'secret-val'), true);
  assert.equal(verifyPlaintextConstantTime('secret-val', 'other-val'), false);
});

test('creates and verifies HMAC admin session tokens with expiry', () => {
  const secret = 'test-signing-secret-0123456789';
  const now = 1_700_000_000_000;
  const token = createAdminSessionToken('admin@jeestudio.in', secret, now);
  const decoded = verifyAdminSessionToken(token, secret, now + 1000);
  assert.equal(decoded?.sub, 'admin@jeestudio.in');
  assert.equal(decoded?.role, 'admin');

  assert.equal(verifyAdminSessionToken(token, 'wrong-secret', now + 1000), null);
  assert.equal(verifyAdminSessionToken(token, secret, now + 13 * 60 * 60 * 1000), null);
});

test('validates material IDs and external URLs safely', () => {
  assert.equal(isValidMaterialId('dc-pandey-mechanics-12ab'), true);
  assert.equal(isValidMaterialId('../etc/passwd'), false);
  assert.equal(isValidHttpUrl('https://drive.google.com/file/d/123'), true);
  assert.equal(isValidHttpUrl('javascript:alert(1)'), false);
});
