import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeSupabaseKey,
  normalizeSupabaseUrl,
  resolvePublicSupabaseConfig,
  resolveServerSupabaseConfig,
} from './supabaseConfigCore.ts';

test('normalizeSupabaseUrl strips trailing slash and rejects placeholders', () => {
  assert.equal(
    normalizeSupabaseUrl('https://xyzcompany.supabase.co/'),
    'https://xyzcompany.supabase.co',
  );
  assert.equal(normalizeSupabaseUrl('MY_SUPABASE_URL'), '');
  assert.equal(normalizeSupabaseUrl('javascript:alert(1)'), '');
});

test('resolvePublicSupabaseConfig never leaks serviceRoleKey and supports VITE_ fallback', () => {
  const config = resolvePublicSupabaseConfig({
    VITE_SUPABASE_URL: 'https://demo-proj.supabase.co/',
    VITE_SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.demo',
    SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_super_private',
  });
  assert.deepEqual(config, {
    supabaseUrl: 'https://demo-proj.supabase.co',
    supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.demo',
    supabaseConfigured: true,
  });
  assert.equal('serviceRoleKey' in config, false);
});

test('resolveServerSupabaseConfig reports adminConfigured only when service role key is set', () => {
  const partial = resolveServerSupabaseConfig({
    SUPABASE_URL: 'https://demo-proj.supabase.co',
    SUPABASE_ANON_KEY: 'anon-key',
  });
  assert.equal(partial.supabaseConfigured, true);
  assert.equal(partial.adminConfigured, false);
  assert.equal(partial.serviceRoleKey, '');

  const full = resolveServerSupabaseConfig({
    SUPABASE_URL: 'https://demo-proj.supabase.co',
    SUPABASE_ANON_KEY: 'anon-key',
    SUPABASE_SERVICE_ROLE_KEY: 'service-role-secret',
  });
  assert.equal(full.adminConfigured, true);
  assert.equal(full.serviceRoleKey, 'service-role-secret');
});

test('normalizeSupabaseKey ignores placeholder values', () => {
  assert.equal(normalizeSupabaseKey('MY_SUPABASE_ANON_KEY'), '');
  assert.equal(normalizeSupabaseKey('  sb_publishable_123  '), 'sb_publishable_123');
});
