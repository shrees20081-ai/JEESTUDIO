import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveSiteOrigin,
  rewriteIndexHtmlForOrigin,
  rewriteRobotsForOrigin,
  rewriteSitemapForOrigin,
} from './buildSeoRewriter.ts';

test('resolveSiteOrigin prioritizes VITE_SITE_URL then Netlify URL then APP_URL', () => {
  assert.equal(
    resolveSiteOrigin({
      VITE_SITE_URL: 'https://jeegstudio.netlify.app/custom',
      URL: 'https://other.netlify.app',
    }),
    'https://jeegstudio.netlify.app',
  );
  assert.equal(
    resolveSiteOrigin({ URL: 'https://jeegstudio.netlify.app/' }),
    'https://jeegstudio.netlify.app',
  );
  assert.equal(resolveSiteOrigin({ VITE_SITE_URL: 'invalid-url' }), '');
});

test('rewriteSitemapForOrigin and rewriteRobotsForOrigin produce absolute URLs', () => {
  const xml = '<url><loc>/</loc></url><url><loc>/about</loc></url>';
  assert.equal(
    rewriteSitemapForOrigin(xml, 'https://jeegstudio.netlify.app'),
    '<url><loc>https://jeegstudio.netlify.app/</loc></url><url><loc>https://jeegstudio.netlify.app/about</loc></url>',
  );

  const robots = 'User-agent: *\nAllow: /\nSitemap: /sitemap.xml\n';
  assert.equal(
    rewriteRobotsForOrigin(robots, 'https://jeegstudio.netlify.app'),
    'User-agent: *\nAllow: /\nSitemap: https://jeegstudio.netlify.app/sitemap.xml\n',
  );
});

test('rewriteIndexHtmlForOrigin adds canonical tag and absolutes social image URLs', () => {
  const html =
    '<head><meta name="viewport" content="width=device-width" /><meta property="og:image" content="/src/assets/hero.jpg" /></head>';
  const out = rewriteIndexHtmlForOrigin(html, 'https://jeegstudio.netlify.app');
  assert.ok(out.includes('<link rel="canonical" href="https://jeegstudio.netlify.app/" />'));
  assert.ok(
    out.includes(
      '<meta property="og:image" content="https://jeegstudio.netlify.app/src/assets/hero.jpg" />',
    ),
  );
});
