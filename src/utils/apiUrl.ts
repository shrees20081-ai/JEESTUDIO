declare global {
  interface Window {
    __JEESTUDIO_API_BASE__?: string;
    __JEESTUDIO_HOST_MODE__?: 'blogspot' | 'standalone';
  }
}

export function normalizeApiBaseUrl(rawBase: string | undefined): string {
  const trimmed = (rawBase || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return trimmed.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

export function getConfiguredApiBaseUrl(): string {
  if (typeof window !== 'undefined' && window.__JEESTUDIO_API_BASE__) {
    const runtimeBase = normalizeApiBaseUrl(window.__JEESTUDIO_API_BASE__);
    if (runtimeBase) return runtimeBase;
  }
  const meta = import.meta as unknown as { env?: Record<string, string | undefined> };
  return normalizeApiBaseUrl(meta?.env?.VITE_API_BASE_URL);
}

export function apiUrl(pathOrUrl: string, baseOverride?: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  const base =
    baseOverride !== undefined ? normalizeApiBaseUrl(baseOverride) : getConfiguredApiBaseUrl();
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

export function assetUrl(pathOrUrl: string, baseOverride?: string): string {
  return apiUrl(pathOrUrl, baseOverride);
}

export function isBlogspotRuntimeHost(hostname?: string): boolean {
  if (typeof window !== 'undefined' && window.__JEESTUDIO_HOST_MODE__ === 'blogspot') {
    return true;
  }
  const host =
    hostname !== undefined
      ? hostname
      : typeof window !== 'undefined'
        ? window.location.hostname
        : '';
  return host.toLowerCase().endsWith('.blogspot.com');
}
