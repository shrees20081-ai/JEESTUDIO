import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { apiUrl } from './utils/apiUrl';

export interface PublicSupabaseRuntimeConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  supabaseConfigured: boolean;
}

declare global {
  interface Window {
    __JEESTUDIO_PUBLIC_CONFIG__?: PublicSupabaseRuntimeConfig;
  }
}

let cachedClient: SupabaseClient | null = null;
let cachedConfigKey = '';
let pendingInitPromise: Promise<SupabaseClient | null> | null = null;

function normalizeClientSupabaseUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed || /MY_SUPABASE_URL|YOUR_SUPABASE_URL/i.test(trimmed)) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return parsed.origin;
  } catch {
    return '';
  }
}

function normalizeClientSupabaseKey(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || /MY_SUPABASE_|YOUR_SUPABASE_/i.test(trimmed)) return '';
  return trimmed;
}

function readSyncPublicConfig(): PublicSupabaseRuntimeConfig {
  const envUrl = normalizeClientSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
  const envAnon = normalizeClientSupabaseKey(import.meta.env.VITE_SUPABASE_ANON_KEY);
  if (envUrl && envAnon) {
    return {
      supabaseUrl: envUrl,
      supabaseAnonKey: envAnon,
      supabaseConfigured: true,
    };
  }

  if (typeof window !== 'undefined' && window.__JEESTUDIO_PUBLIC_CONFIG__) {
    const winCfg = window.__JEESTUDIO_PUBLIC_CONFIG__;
    const winUrl = normalizeClientSupabaseUrl(winCfg.supabaseUrl);
    const winAnon = normalizeClientSupabaseKey(winCfg.supabaseAnonKey);
    if (winUrl && winAnon) {
      return {
        supabaseUrl: winUrl,
        supabaseAnonKey: winAnon,
        supabaseConfigured: true,
      };
    }
  }

  return {
    supabaseUrl: '',
    supabaseAnonKey: '',
    supabaseConfigured: false,
  };
}

function getOrCreateClientFromConfig(cfg: PublicSupabaseRuntimeConfig): SupabaseClient | null {
  if (!cfg.supabaseConfigured || !cfg.supabaseUrl || !cfg.supabaseAnonKey) {
    return null;
  }
  const key = `${cfg.supabaseUrl}::${cfg.supabaseAnonKey}`;
  if (cachedClient && cachedConfigKey === key) {
    return cachedClient;
  }
  cachedClient = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
    auth: {
      detectSessionInUrl: true,
      persistSession: true,
      autoRefreshToken: true,
    },
  });
  cachedConfigKey = key;
  return cachedClient;
}

export function getSupabaseClientSync(): SupabaseClient | null {
  if (cachedClient) return cachedClient;
  return getOrCreateClientFromConfig(readSyncPublicConfig());
}

export async function ensureSupabaseClient(): Promise<SupabaseClient | null> {
  const syncClient = getSupabaseClientSync();
  if (syncClient) return syncClient;

  if (pendingInitPromise) return pendingInitPromise;

  pendingInitPromise = (async () => {
    try {
      const resp = await fetch(apiUrl('/api/public-config'));
      if (!resp.ok) return null;
      const cfg = (await resp.json()) as PublicSupabaseRuntimeConfig;
      if (typeof window !== 'undefined' && cfg?.supabaseConfigured) {
        window.__JEESTUDIO_PUBLIC_CONFIG__ = cfg;
      }
      return getOrCreateClientFromConfig(cfg);
    } catch {
      return null;
    } finally {
      pendingInitPromise = null;
    }
  })();

  return pendingInitPromise;
}
