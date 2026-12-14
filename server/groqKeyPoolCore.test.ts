import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activateGroqKey,
  addManagedGroqKeys,
  classifyGroqFailure,
  createEmptyGroqStore,
  decryptGroqApiKey,
  deleteGroqKey,
  encryptGroqApiKey,
  maskGroqApiKey,
  moveGroqKeyPriority,
  parseBatchGroqKeysInput,
  recordGroqKeyFailureAndRotate,
  recordGroqKeySuccess,
  selectCandidateGroqKeys,
  toggleGroqKeyEnabled,
  toSanitizedGroqKeys,
  validateGroqApiKeyFormat,
} from './groqKeyPoolCore.ts';

const TEST_SECRET = 'test-master-secret-32-bytes-minimum';

test('encryptGroqApiKey and decryptGroqApiKey round-trip API keys without exposing plaintext', () => {
  const sampleKey = 'gsk_AbCdEf1234567890XyZ987654';
  const encrypted = encryptGroqApiKey(sampleKey, TEST_SECRET);
  assert.equal(encrypted.cipherHex.includes(sampleKey), false);
  assert.equal(decryptGroqApiKey(encrypted, TEST_SECRET), sampleKey);
  assert.equal(maskGroqApiKey(sampleKey), 'gsk_••••7654');
});

test('validateGroqApiKeyFormat and parseBatchGroqKeysInput validate, label, and deduplicate keys', () => {
  assert.equal(validateGroqApiKeyFormat('bad-key').ok, false);
  assert.equal(validateGroqApiKeyFormat('gsk_validKey1234567890').ok, true);

  const parsed = parseBatchGroqKeysInput([
    '# comment line',
    'Primary Account | gsk_primaryKey1234567890',
    'Backup Account: gsk_backupKey1234567890',
    'gsk_backupKey1234567890', // duplicate
    'not-a-valid-key',
  ].join('\n'));

  assert.equal(parsed.entries.length, 2);
  assert.equal(parsed.entries[0].label, 'Primary Account');
  assert.equal(parsed.entries[1].label, 'Backup Account');
  assert.equal(parsed.skipped.length, 2);
});

test('multi-key pool automatically rotates and activates fallback key when primary fails', () => {
  let store = createEmptyGroqStore();
  const added = addManagedGroqKeys(
    store,
    [
      { label: 'Primary', apiKey: 'gsk_primary1111111111111' },
      { label: 'Backup 1', apiKey: 'gsk_backup2222222222222' },
      { label: 'Backup 2', apiKey: 'gsk_backup3333333333333' },
    ],
    TEST_SECRET,
    1000,
  );
  store = added.store;
  assert.equal(added.addedCount, 3);
  assert.equal(store.activeKeyId, store.keys[0].keyId);

  // Initial candidate order starts with Primary
  let candidates = selectCandidateGroqKeys(store, TEST_SECRET, [], 1000);
  assert.deepEqual(
    candidates.map((c) => c.label),
    ['Primary', 'Backup 1', 'Backup 2'],
  );

  // Simulate 429 rate limit on Primary -> automatically promotes Backup 1
  const rateLimit = classifyGroqFailure({
    httpStatus: 429,
    errorMessage: 'Rate limit reached for model',
    retryAfterHeader: '30',
  });
  assert.equal(rateLimit.disposition, 'rate_limit');
  assert.equal(rateLimit.shouldRotateKey, true);

  const rotated = recordGroqKeyFailureAndRotate(
    store,
    store.keys[0].keyId,
    rateLimit,
    2000,
  );
  store = rotated.store;
  assert.equal(rotated.promotedKeyId, store.keys[1].keyId);
  assert.equal(store.keys[0].status, 'cooldown');

  // Backup 1 succeeds -> Backup 1 remains active for subsequent background jobs
  store = recordGroqKeySuccess(store, store.keys[1].keyId, 2500);
  assert.equal(store.activeKeyId, store.keys[1].keyId);
  assert.equal(store.keys[1].successCount, 1);

  candidates = selectCandidateGroqKeys(store, TEST_SECRET, [], 3000);
  assert.equal(candidates[0].label, 'Backup 1');
  assert.equal(candidates[1].label, 'Backup 2');
  assert.equal(candidates[2].label, 'Primary'); // Primary is in cooldown until 32000

  // After cooldown expires, Primary returns to ready standby while Backup 1 stays active
  const afterCooldown = toSanitizedGroqKeys(store, [], 40_000);
  assert.equal(afterCooldown[0].status, 'ready');
  assert.equal(afterCooldown[1].isActive, true);
  assert.equal(afterCooldown[1].status, 'active');
});

test('invalid key is marked invalid, skipped on future calls, and manual activation/reordering works', () => {
  let store = createEmptyGroqStore();
  store = addManagedGroqKeys(
    store,
    [
      { label: 'K1', apiKey: 'gsk_keyone11111111111111' },
      { label: 'K2', apiKey: 'gsk_keytwo22222222222222' },
    ],
    TEST_SECRET,
    1000,
  ).store;

  const k1 = store.keys[0].keyId;
  const k2 = store.keys[1].keyId;

  const authErr = classifyGroqFailure({ httpStatus: 401, errorMessage: 'Invalid API Key' });
  store = recordGroqKeyFailureAndRotate(store, k1, authErr, 1500).store;
  assert.equal(store.keys[0].status, 'invalid');
  assert.equal(store.activeKeyId, k2);

  // Invalid key is excluded from candidate list
  const candidates = selectCandidateGroqKeys(store, TEST_SECRET, ['gsk_envfallback1234567890'], 2000);
  assert.deepEqual(
    candidates.map((c) => c.label),
    ['K2', 'Environment Secret #1'],
  );

  // Reordering and toggling work
  store = moveGroqKeyPriority(store, k2, 'up', 2100);
  assert.equal(store.keys[0].keyId, k2);

  store = toggleGroqKeyEnabled(store, k2, 2200);
  assert.equal(store.keys[0].enabled, false);
  assert.equal(store.activeKeyId, null);

  // Re-activating K1 resets invalid state and makes it active
  store = activateGroqKey(store, k1, 2300);
  assert.equal(store.activeKeyId, k1);
  assert.equal(store.keys.find((k) => k.keyId === k1)?.status, 'ready');

  // Deleting K1 cleanly updates store
  store = deleteGroqKey(store, k1, 2400);
  assert.equal(store.keys.length, 1);
});
