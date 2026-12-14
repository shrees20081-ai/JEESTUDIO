import assert from 'node:assert/strict';
import test from 'node:test';
import {
  activateGeminiKey,
  addManagedGeminiKeys,
  classifyGeminiFailure,
  createEmptyGeminiStore,
  decryptGeminiApiKey,
  DEFAULT_GEMINI_MODEL,
  deleteGeminiKey,
  extractEnvGeminiKeys,
  moveGeminiKeyPriority,
  parseBatchGeminiKeysInput,
  recordGeminiKeyFailureAndRotate,
  recordGeminiKeySuccess,
  selectCandidateGeminiKeys,
  toggleGeminiKeyEnabled,
  toSanitizedGeminiKeys,
} from './geminiKeyPoolCore.ts';

const SECRET = 'unit-test-gemini-secret-32-bytes!';
const KEY_1 = 'AIzaSyDummyKeyOneForUnitTesting123456';
const KEY_2 = 'AIzaSyDummyKeyTwoForUnitTesting123456';
const KEY_3 = 'AIzaSyDummyKeyThreeForUnitTesting1234';

test('geminiKeyPoolCore encrypts, parses comma & line batch keys, rotates on 429, and masks secrets', () => {
  let store = createEmptyGeminiStore();
  assert.equal(store.model, DEFAULT_GEMINI_MODEL);

  const parsed = parseBatchGeminiKeysInput(
    `Primary | ${KEY_1}\n${KEY_2}, ${KEY_3}\n# comment line`,
  );
  assert.equal(parsed.entries.length, 3);
  assert.equal(parsed.entries[0].label, 'Primary');

  const added = addManagedGeminiKeys(store, parsed.entries, SECRET, 1000);
  store = added.store;
  assert.equal(added.addedCount, 3);
  assert.equal(store.keys.length, 3);
  assert.equal(store.activeKeyId, store.keys[0].keyId);

  // Decryption roundtrip & sanitized masking
  assert.equal(decryptGeminiApiKey(store.keys[0], SECRET), KEY_1);
  const sanitized = toSanitizedGeminiKeys(store, [], 1000);
  assert.equal(sanitized[0].status, 'active');
  assert.ok(!sanitized[0].maskedKey.includes(KEY_1));

  // Rotate immediately on 429 rate limit
  const k1 = store.keys[0].keyId;
  const k2 = store.keys[1].keyId;
  const classified = classifyGeminiFailure({
    httpStatus: 429,
    errorMessage: 'RESOURCE_EXHAUSTED: Rate limit exceeded',
  });
  assert.equal(classified.disposition, 'rate_limit');
  assert.equal(classified.shouldRotateKey, true);

  const rotated = recordGeminiKeyFailureAndRotate(store, k1, classified, 2000);
  store = rotated.store;
  assert.equal(rotated.promotedKeyId, k2);
  assert.equal(store.activeKeyId, k2);

  // Success promotes healthy key cleanly
  store = recordGeminiKeySuccess(store, k2, 2500);
  assert.equal(store.activeKeyId, k2);

  // Priority, toggle, activate, delete controls
  store = moveGeminiKeyPriority(store, k2, 'up', 3000);
  assert.equal(store.keys[0].keyId, k2);

  store = toggleGeminiKeyEnabled(store, k1, 3100);
  assert.equal(store.keys.find((k) => k.keyId === k1)?.enabled, false);

  store = activateGeminiKey(store, k1, 3200);
  assert.equal(store.activeKeyId, k1);

  const candidates = selectCandidateGeminiKeys(store, SECRET, ['AIzaSyEnvCommaOne12345678901234567890'], 3300);
  assert.equal(candidates.length, 4);
  assert.equal(candidates[0].keyId, k1);

  store = deleteGeminiKey(store, k1, 3400);
  assert.equal(store.keys.length, 2);
});

test('extractEnvGeminiKeys parses comma-separated VITE_GEMINI_API_KEY and GEMINI_API_KEY without duplicates', () => {
  const keys = extractEnvGeminiKeys({
    VITE_GEMINI_API_KEY: `${KEY_1}, ${KEY_2}`,
    GEMINI_API_KEY: KEY_2,
    GEMINI_API_KEYS: `${KEY_3}\nMY_GEMINI_API_KEY`,
  } as unknown as NodeJS.ProcessEnv);
  assert.deepEqual(keys, [KEY_1, KEY_2, KEY_3]);
});
