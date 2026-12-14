import test from 'node:test';
import assert from 'node:assert/strict';
import { isAllowedCorsOrigin, parseExtraCorsOrigins } from './corsOriginCore.ts';

test('isAllowedCorsOrigin allows Blogspot, Render, Hugging Face Spaces, localhost, and configured extras', () => {
  assert.equal(isAllowedCorsOrigin('https://jeegstudio.blogspot.com'), true);
  assert.equal(isAllowedCorsOrigin('https://jeestudio-backend.onrender.com'), true);
  assert.equal(isAllowedCorsOrigin('https://user-jeestudio.hf.space'), true);
  assert.equal(isAllowedCorsOrigin('http://localhost:3000'), true);
  assert.equal(isAllowedCorsOrigin('http://127.0.0.1:5173'), true);
  assert.equal(
    isAllowedCorsOrigin('https://jeestudio.in', 'https://jeestudio.in, https://www.jeestudio.in'),
    true,
  );
});

test('isAllowedCorsOrigin rejects untrusted or insecure non-local origins', () => {
  assert.equal(isAllowedCorsOrigin('http://jeegstudio.blogspot.com'), false);
  assert.equal(isAllowedCorsOrigin('https://evil-site.com'), false);
  assert.equal(isAllowedCorsOrigin('https://blogspot.com'), false);
  assert.equal(isAllowedCorsOrigin('not-a-url'), false);
  assert.equal(isAllowedCorsOrigin(undefined), false);
});

test('parseExtraCorsOrigins ignores empty or invalid URLs', () => {
  const parsed = parseExtraCorsOrigins('https://example.com/, bad-url, , https://foo.org');
  assert.deepEqual([...parsed], ['https://example.com', 'https://foo.org']);
});
