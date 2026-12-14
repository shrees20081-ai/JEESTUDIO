export function resolveSiteOrigin(env: Record<string, string | undefined>): string {
  const candidates = [env.VITE_SITE_URL, env.URL, env.DEPLOY_PRIME_URL, env.APP_URL];
  for (const raw of candidates) {
    const trimmed = (raw || '').trim();
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Ignore invalid URL candidate
    }
  }
  return '';
}

export function rewriteSitemapForOrigin(xml: string, siteOrigin: string): string {
  if (!siteOrigin) return xml;
  return xml.replace(/<loc>(\/[^<]*)<\/loc>/g, (_match, pathPart: string) => {
    return `<loc>${siteOrigin}${pathPart}</loc>`;
  });
}

export function rewriteRobotsForOrigin(robotsTxt: string, siteOrigin: string): string {
  if (!siteOrigin) return robotsTxt;
  return robotsTxt.replace(/^Sitemap:\s*(\/[^\s]*)$/gm, `Sitemap: ${siteOrigin}$1`);
}

export function rewriteIndexHtmlForOrigin(html: string, siteOrigin: string): string {
  if (!siteOrigin) return html;
  let updated = html
    .replace(
      /(<meta\s+(?:property="og:image"|name="twitter:image")\s+content=")(\/[^"]+)(")/g,
      `$1${siteOrigin}$2$3`,
    )
    .replace(
      /("urlTemplate":\s*")(\/[^"]+)(")/g,
      `$1${siteOrigin}$2$3`,
    );

  if (!/<link[^>]+rel="canonical"/i.test(updated)) {
    updated = updated.replace(
      /(<meta\s+name="viewport"[^>]*>)/i,
      `$1\n    <link rel="canonical" href="${siteOrigin}/" />`,
    );
  }
  return updated;
}
