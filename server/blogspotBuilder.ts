import {
  BLOGSPOT_FAVICON_PATH,
  buildBloggerThemeXml,
} from '../src/utils/blogspotThemeXml.ts';

export { BLOGSPOT_FAVICON_PATH, buildBloggerThemeXml };

export interface BuiltAssetEntries {
  scripts: string[];
  styles: string[];
  preloads?: string[];
}

export function extractBuiltAssetEntries(indexHtml: string): BuiltAssetEntries {
  const scripts: string[] = [];
  const styles: string[] = [];
  const preloads: string[] = [];

  const scriptRegex = /<script\b[^>]*\btype=["']module["'][^>]*\bsrc=["']([^"']+)["'][^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = scriptRegex.exec(indexHtml)) !== null) {
    const src = match[1]?.trim();
    if (src && !scripts.includes(src)) {
      scripts.push(src);
    }
  }

  const styleRegex = /<link\b[^>]*\brel=["']stylesheet["'][^>]*\bhref=["']([^"']+)["'][^>]*>/gi;
  while ((match = styleRegex.exec(indexHtml)) !== null) {
    const href = match[1]?.trim();
    if (href && !styles.includes(href)) {
      styles.push(href);
    }
  }

  const preloadRegex = /<link\b[^>]*\brel=["']modulepreload["'][^>]*\bhref=["']([^"']+)["'][^>]*>/gi;
  while ((match = preloadRegex.exec(indexHtml)) !== null) {
    const href = match[1]?.trim();
    if (href && !preloads.includes(href)) {
      preloads.push(href);
    }
  }

  return { scripts, styles, preloads };
}

function toAbsoluteAssetUrl(serverOrigin: string, assetPath: string): string {
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  const normalizedPath = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return `${serverOrigin.replace(/\/+$/, '')}${normalizedPath}`;
}

export function sanitizeEmbedOrigin(rawOrigin: string | undefined, fallbackOrigin: string): string {
  const candidate = (rawOrigin || '').trim();
  if (!candidate) return fallbackOrigin.replace(/\/+$/, '');
  try {
    const parsed = new URL(candidate);
    const host = parsed.hostname.toLowerCase();
    const isLocal = host === 'localhost' || host === '127.0.0.1';
    if (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && isLocal)) {
      return parsed.origin.replace(/\/+$/, '');
    }
  } catch {
    // Fall back to default origin
  }
  return fallbackOrigin.replace(/\/+$/, '');
}

export function buildBlogspotEmbedJs(
  serverOrigin: string,
  assets: BuiltAssetEntries,
  publicSupabaseConfig?: {
    supabaseUrl: string;
    supabaseAnonKey: string;
    supabaseConfigured?: boolean;
  },
): string {
  const cleanOrigin = serverOrigin.replace(/\/+$/, '');
  const styleUrls = assets.styles.map((s) => toAbsoluteAssetUrl(cleanOrigin, s));
  const scriptUrls = assets.scripts.map((s) => toAbsoluteAssetUrl(cleanOrigin, s));
  const preloadUrls = (assets.preloads || []).map((p) => toAbsoluteAssetUrl(cleanOrigin, p));
  const supabasePublicPayload =
    publicSupabaseConfig?.supabaseUrl && publicSupabaseConfig?.supabaseAnonKey
      ? {
          supabaseUrl: publicSupabaseConfig.supabaseUrl,
          supabaseAnonKey: publicSupabaseConfig.supabaseAnonKey,
          supabaseConfigured: true,
        }
      : null;

  return `(function () {
  if (window.__JEESTUDIO_BOOTED__) return;
  window.__JEESTUDIO_BOOTED__ = true;
  window.__JEESTUDIO_API_BASE__ = ${JSON.stringify(cleanOrigin)};
  window.__JEESTUDIO_HOST_MODE__ = 'blogspot';
  ${supabasePublicPayload ? `window.__JEESTUDIO_PUBLIC_CONFIG__ = ${JSON.stringify(supabasePublicPayload)};` : ''}

  if (typeof window.fetch === 'function' && !window.__JEESTUDIO_PREFETCH_MATERIALS__) {
    try {
      window.__JEESTUDIO_PREFETCH_MATERIALS__ = window.fetch(${JSON.stringify(`${cleanOrigin}/api/materials`)})
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; });
    } catch (e) {}
  }

  try {
    var savedTheme = localStorage.getItem('jeestudio_theme');
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}

  var faviconUrl = ${JSON.stringify(`${cleanOrigin}${BLOGSPOT_FAVICON_PATH}`)};
  var iconLink = document.querySelector('link[rel="icon"]');
  if (iconLink) {
    iconLink.setAttribute('type', 'image/png');
    iconLink.setAttribute('href', faviconUrl);
  } else {
    iconLink = document.createElement('link');
    iconLink.rel = 'icon';
    iconLink.type = 'image/png';
    iconLink.href = faviconUrl;
    document.head.appendChild(iconLink);
  }

  var styleUrls = ${JSON.stringify(styleUrls)};
  for (var i = 0; i < styleUrls.length; i++) {
    var href = styleUrls[i];
    if (!document.querySelector('link[href="' + href + '"]')) {
      var link = document.createElement('link');
      link.rel = 'stylesheet';
      link.crossOrigin = 'anonymous';
      link.href = href;
      document.head.appendChild(link);
    }
  }

  var preloadUrls = ${JSON.stringify(preloadUrls)};
  for (var k = 0; k < preloadUrls.length; k++) {
    var pHref = preloadUrls[k];
    if (!document.querySelector('link[href="' + pHref + '"]')) {
      var preloadLink = document.createElement('link');
      preloadLink.rel = 'modulepreload';
      preloadLink.crossOrigin = 'anonymous';
      preloadLink.href = pHref;
      document.head.appendChild(preloadLink);
    }
  }

  var root = document.getElementById('root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'root';
    document.body.prepend(root);
  }

  var scriptUrls = ${JSON.stringify(scriptUrls)};
  if (scriptUrls.length === 0) {
    root.innerHTML = '<div style="padding:24px;font-family:sans-serif;">Build assets missing on server. Run npm run build before serving /blogspot-embed.js.</div>';
    return;
  }

  for (var j = 0; j < scriptUrls.length; j++) {
    var script = document.createElement('script');
    script.type = 'module';
    script.crossOrigin = 'anonymous';
    script.src = scriptUrls[j];
    document.body.appendChild(script);
  }
})();
`;
}
