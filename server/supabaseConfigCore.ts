export interface PublicSupabaseConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  supabaseConfigured: boolean;
}

export interface ServerSupabaseEnvConfig extends PublicSupabaseConfig {
  serviceRoleKey: string;
  adminConfigured: boolean;
}

export function normalizeSupabaseUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/MY_SUPABASE_URL|YOUR_SUPABASE_URL/i.test(trimmed)) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return parsed.origin;
  } catch {
    return '';
  }
}

export function normalizeSupabaseKey(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/MY_SUPABASE_|YOUR_SUPABASE_/i.test(trimmed)) return '';
  return trimmed;
}

export function resolvePublicSupabaseConfig(
  env: Record<string, string | undefined>,
): PublicSupabaseConfig {
  const supabaseUrl = normalizeSupabaseUrl(env.SUPABASE_URL || env.VITE_SUPABASE_URL);
  const supabaseAnonKey = normalizeSupabaseKey(
    env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY,
  );
  return {
    supabaseUrl,
    supabaseAnonKey,
    supabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey),
  };
}

export function resolveServerSupabaseConfig(
  env: Record<string, string | undefined>,
): ServerSupabaseEnvConfig {
  const pub = resolvePublicSupabaseConfig(env);
  const serviceRoleKey = normalizeSupabaseKey(env.SUPABASE_SERVICE_ROLE_KEY);
  return {
    ...pub,
    serviceRoleKey,
    adminConfigured: Boolean(pub.supabaseUrl && serviceRoleKey),
  };
}
