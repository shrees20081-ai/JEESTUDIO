import test from 'node:test';
import assert from 'node:assert/strict';
import { addManagedGroqKeys, createEmptyGroqStore } from './groqKeyPoolCore.ts';
import { runGroqAutofillWithFallback } from './groqAutofillClient.ts';

const SECRET = 'test-autofill-secret-1234567890';

test('runGroqAutofillWithFallback rotates on 429, activates fallback key, and persists it for next calls', async () => {
  let store = createEmptyGroqStore();
  store = addManagedGroqKeys(
    store,
    [
      { label: 'Key One', apiKey: 'gsk_keyone11111111111111' },
      { label: 'Key Two', apiKey: 'gsk_keytwo22222222222222' },
    ],
    SECRET,
    1000,
  ).store;

  const seenAuthHeaders: string[] = [];

  const mockFetch: typeof fetch = async (_url, init) => {
    const auth = (init?.headers as Record<string, string>)?.Authorization || '';
    seenAuthHeaders.push(auth);

    if (auth.includes('gsk_keyone')) {
      return new Response(
        JSON.stringify({ error: { message: 'Rate limit exceeded for TPM' } }),
        { status: 429, headers: { 'retry-after': '45', 'content-type': 'application/json' } },
      );
    }

    return new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              content: JSON.stringify({
                title: 'JEE Main Vector Algebra PYQs with Answer Key',
                tag: 'JEE Main',
                category: 'Previous Year Papers',
                subject: 'Mathematics',
                description: 'Solved Vector Algebra previous year questions for JEE Main.',
                highlights: ['Topic-wise PYQs', 'Verified answer key'],
                chapterRows: [{ volume: 'Mathematics', chapters: 'Vector Algebra' }],
                seoTitle: 'JEE Main Vector Algebra PYQs PDF | JEESTUDIO',
                seoDescription: 'Download JEE Main Vector Algebra PYQs with Answer Key PDF.',
              }),
            },
          },
        ],
      }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    );
  };

  // First call: Key One hits 429 -> automatically falls back to Key Two and promotes Key Two
  const result1 = await runGroqAutofillWithFallback({
    getStore: () => store,
    saveStore: (next) => {
      store = next;
    },
    secret: SECRET,
    envKeys: [],
    prompt: 'Analyze Vector Algebra PYQ PDF',
    filename: 'JEE Main Vector Algebra Previous Year Questions with Answer Key (1).pdf',
    fetchImpl: mockFetch,
    nowMs: () => 5000,
  });

  assert.equal(result1.ok, true);
  if (result1.ok) {
    assert.equal(result1.keyLabel, 'Key Two');
    assert.equal(result1.fallbackUsed, true);
    // Question paper rule sets subject to All
    assert.equal(result1.metadata.subject, 'All');
  }
  assert.equal(store.activeKeyId, store.keys[1].keyId);
  assert.equal(store.keys[0].status, 'cooldown');

  // Second call (e.g. next background bulk queue item) immediately starts with activated Key Two
  seenAuthHeaders.length = 0;
  const result2 = await runGroqAutofillWithFallback({
    getStore: () => store,
    saveStore: (next) => {
      store = next;
    },
    secret: SECRET,
    envKeys: [],
    prompt: 'Analyze Electrostatics Notes PDF',
    filename: 'Electrostatics.pdf',
    fetchImpl: mockFetch,
    nowMs: () => 6000,
  });

  assert.equal(result2.ok, true);
  assert.equal(seenAuthHeaders.length, 1);
  assert.equal(seenAuthHeaders[0], 'Bearer gsk_keytwo22222222222222');
});

test('runGroqAutofillWithFallback returns clear error when no keys are configured', async () => {
  const empty = createEmptyGroqStore();
  const res = await runGroqAutofillWithFallback({
    getStore: () => empty,
    saveStore: () => {},
    secret: SECRET,
    envKeys: [],
    prompt: 'Test',
    filename: 'test.pdf',
  });
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.equal(res.reason, 'no_keys');
    assert.match(res.error, /Groq AI Keys/i);
  }
});
