export function parseExtraCorsOrigins(rawEnv: string | undefined): Set<string> {
  const result = new Set<string>();
  if (!rawEnv) return result;
  for (const entry of rawEnv.split(',')) {
    const trimmed = entry.trim().replace(/\/+$/, '');
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        result.add(parsed.origin);
      }
    } catch {
      // Ignore malformed origin entries
    }
  }
  return result;
}

export function isAllowedCorsOrigin(
  origin: string | undefined,
  extraOriginsEnv?: string,
  appUrlEnv?: string,
): boolean {
  if (!origin) return false;
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }

  const host = parsed.hostname.toLowerCase();
  const isHttps = parsed.protocol === 'https:';
  const isLocal =
    (parsed.protocol === 'http:' || isHttps) &&
    (host === 'localhost' || host === '127.0.0.1');

  if (isLocal) return true;

  if (isHttps) {
    if (host.endsWith('.blogspot.com') && host.length > '.blogspot.com'.length) {
      return true;
    }
    if (host.endsWith('.onrender.com') && host.length > '.onrender.com'.length) {
      return true;
    }
    if (host.endsWith('.hf.space') && host.length > '.hf.space'.length) {
      return true;
    }
    if (host.endsWith('.run.app') && host.length > '.run.app'.length) {
      return true;
    }
    if (host.endsWith('.web.app') && host.length > '.web.app'.length) {
      return true;
    }
    if (host.endsWith('.firebaseapp.com') && host.length > '.firebaseapp.com'.length) {
      return true;
    }
  }

  if (appUrlEnv) {
    try {
      const appOrigin = new URL(appUrlEnv.trim()).origin;
      if (parsed.origin === appOrigin) return true;
    } catch {
      // Ignore malformed APP_URL
    }
  }

  const extra = parseExtraCorsOrigins(extraOriginsEnv);
  return extra.has(parsed.origin);
}
