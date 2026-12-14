import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBloggerThemeXml,
  buildBlogspotEmbedJs,
  extractBuiltAssetEntries,
  sanitizeEmbedOrigin,
} from './blogspotBuilder.ts';

test('extractBuiltAssetEntries parses Vite stylesheet, modulepreload, and module script tags', () => {
  const html = `
    <head>
      <link rel="stylesheet" crossorigin href="/assets/index-abc123.css">
      <link rel="modulepreload" crossorigin href="/assets/vendor-react-111.js">
      <link rel="modulepreload" crossorigin href="/assets/vendor-supabase-222.js">
    </head>
    <body>
      <script type="module" crossorigin src="/assets/index-xyz789.js"></script>
    </body>
  `;
  const parsed = extractBuiltAssetEntries(html);
  assert.deepEqual(parsed.styles, ['/assets/index-abc123.css']);
  assert.deepEqual(parsed.preloads, ['/assets/vendor-react-111.js', '/assets/vendor-supabase-222.js']);
  assert.deepEqual(parsed.scripts, ['/assets/index-xyz789.js']);
});

test('buildBlogspotEmbedJs sets Blogspot host mode, parallel catalog prefetch, modulepreload, and assets', () => {
  const js = buildBlogspotEmbedJs(
    'https://jeestudio.onrender.com/',
    {
      styles: ['/assets/app.css'],
      preloads: ['/assets/vendor-react.js'],
      scripts: ['/assets/app.js'],
    },
    {
      supabaseUrl: 'https://demo.supabase.co',
      supabaseAnonKey: 'anon-key-123',
      supabaseConfigured: true,
    },
  );
  assert.ok(js.includes('window.__JEESTUDIO_API_BASE__ = "https://jeestudio.onrender.com"'));
  assert.ok(js.includes('window.__JEESTUDIO_PUBLIC_CONFIG__ = {"supabaseUrl":"https://demo.supabase.co","supabaseAnonKey":"anon-key-123","supabaseConfigured":true}'));
  assert.ok(js.includes("window.__JEESTUDIO_HOST_MODE__ = 'blogspot'"));
  assert.ok(js.includes('window.__JEESTUDIO_PREFETCH_MATERIALS__'));
  assert.ok(js.includes('https://jeestudio.onrender.com/api/materials'));
  assert.ok(js.includes('https://jeestudio.onrender.com/assets/aistudio/Favicon_4ba78456.png'));
  assert.ok(js.includes('https://jeestudio.onrender.com/assets/app.css'));
  assert.ok(js.includes('https://jeestudio.onrender.com/assets/vendor-react.js'));
  assert.ok(js.includes('https://jeestudio.onrender.com/assets/app.js'));
});

test('buildBloggerThemeXml emits valid Blogger XML with preconnect, preload, non-blocking fonts, and AdSense slots', () => {
  const xml = buildBloggerThemeXml('https://jeestudio.onrender.com/');
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8" ?>'));
  assert.ok(xml.includes("href='https://jeestudio.onrender.com' rel='preconnect'"));
  assert.ok(xml.includes("href='https://jeestudio.onrender.com' rel='dns-prefetch'"));
  assert.ok(xml.includes("href='https://jeestudio.onrender.com/blogspot-embed.js' rel='preload'"));
  assert.ok(xml.includes("media='print' onload=\"this.media='all'\""));
  assert.ok(xml.includes('https://jeestudio.onrender.com/assets/aistudio/Favicon_4ba78456.png'));
  assert.ok(xml.includes("<b:section id='adsense-top'"));
  assert.ok(xml.includes("<b:section id='adsense-bottom'"));
  assert.ok(xml.includes("<b:section id='main'"));
  assert.ok(xml.includes("src='https://jeestudio.onrender.com/blogspot-embed.js'"));
  assert.ok(xml.includes("<script crossorigin='anonymous' defer='defer' src='https://jeestudio.onrender.com/blogspot-embed.js'></script>"));
});

test('sanitizeEmbedOrigin accepts https origins and localhost, rejecting unsafe schemes', () => {
  assert.equal(
    sanitizeEmbedOrigin('https://jeestudio-backend.onrender.com/some/path', 'https://fallback.run.app'),
    'https://jeestudio-backend.onrender.com',
  );
  assert.equal(
    sanitizeEmbedOrigin('http://localhost:3000/', 'https://fallback.run.app'),
    'http://localhost:3000',
  );
  assert.equal(
    sanitizeEmbedOrigin('javascript:alert(1)', 'https://fallback.run.app/'),
    'https://fallback.run.app',
  );
  assert.equal(
    sanitizeEmbedOrigin('http://evil.example.com', 'https://fallback.run.app/'),
    'https://fallback.run.app',
  );
});
