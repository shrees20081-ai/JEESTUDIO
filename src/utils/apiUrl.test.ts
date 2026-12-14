import test from 'node:test';
import assert from 'node:assert/strict';
import {
  apiUrl,
  assetUrl,
  isBlogspotRuntimeHost,
  normalizeApiBaseUrl,
} from './apiUrl.ts';

test('normalizeApiBaseUrl strips trailing slashes and rejects non-http protocols', () => {
  assert.equal(
    normalizeApiBaseUrl('https://jeestudio-backend.run.app///'),
    'https://jeestudio-backend.run.app',
  );
  assert.equal(normalizeApiBaseUrl('  http://localhost:3000/ '), 'http://localhost:3000');
  assert.equal(normalizeApiBaseUrl('javascript:alert(1)'), '');
  assert.equal(normalizeApiBaseUrl(''), '');
});

test('apiUrl and assetUrl resolve relative and absolute paths with configured base URL', () => {
  assert.equal(apiUrl('/api/materials', ''), '/api/materials');
  assert.equal(apiUrl('api/materials', ''), '/api/materials');
  assert.equal(
    apiUrl('/api/materials', 'https://jeestudio-api.run.app/'),
    'https://jeestudio-api.run.app/api/materials',
  );
  assert.equal(
    assetUrl('/src/assets/images/hero.jpg', 'https://jeestudio-api.run.app/'),
    'https://jeestudio-api.run.app/src/assets/images/hero.jpg',
  );
  assert.equal(
    apiUrl('https://cdn.example.com/file.pdf', 'https://jeestudio-api.run.app'),
    'https://cdn.example.com/file.pdf',
  );
});

test('isBlogspotRuntimeHost detects *.blogspot.com cleanly', () => {
  assert.equal(isBlogspotRuntimeHost('jeegstudio.blogspot.com'), true);
  assert.equal(isBlogspotRuntimeHost('localhost'), false);
  assert.equal(isBlogspotRuntimeHost('example.com'), false);
});
