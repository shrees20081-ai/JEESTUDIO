import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveCanonicalHrefForRuntime } from './seoHead.ts';

test('resolveCanonicalHrefForRuntime maps Blogspot routes to valid ?view= URLs instead of 404 paths', () => {
  assert.equal(
    resolveCanonicalHrefForRuntime('https://jeestudios.blogspot.com', '/', undefined, undefined, true),
    'https://jeestudios.blogspot.com/',
  );
  assert.equal(
    resolveCanonicalHrefForRuntime(
      'https://jeestudios.blogspot.com',
      '/',
      undefined,
      '/materials/electrostatics-jee-notes',
      true,
    ),
    'https://jeestudios.blogspot.com/?view=download&material=electrostatics-jee-notes',
  );
  assert.equal(
    resolveCanonicalHrefForRuntime(
      'https://jeestudios.blogspot.com',
      '/',
      undefined,
      '/editorial-policy',
      true,
    ),
    'https://jeestudios.blogspot.com/?view=editorial-policy',
  );
  assert.equal(
    resolveCanonicalHrefForRuntime(
      'https://jeestudios.blogspot.com',
      '/',
      undefined,
      '/physics/electrostatics-jee-notes',
      true,
    ),
    'https://jeestudios.blogspot.com/?view=electrostatics',
  );
});

test('resolveCanonicalHrefForRuntime preserves clean paths on standalone Render host', () => {
  assert.equal(
    resolveCanonicalHrefForRuntime(
      'https://jeestudio-backend.onrender.com',
      '/materials/irodov',
      undefined,
      '/materials/irodov',
      false,
    ),
    'https://jeestudio-backend.onrender.com/materials/irodov',
  );
});
