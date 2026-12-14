import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBloggerAtomImportXml,
  buildBloggerCustomRobotsTxt,
} from './bloggerSeoExport.ts';
import { CURATED_STUDY_POSTS, JEE_MATERIALS } from '../src/data/jeeMaterialsData.ts';

test('buildBloggerCustomRobotsTxt allows Mediapartners-Google and includes Blogspot post + page sitemaps', () => {
  const txt = buildBloggerCustomRobotsTxt('https://jeestudios.blogspot.com/');
  assert.ok(txt.includes('User-agent: Mediapartners-Google'));
  assert.ok(txt.includes('Allow: /'));
  assert.ok(txt.includes('Disallow: /search'));
  assert.ok(txt.includes('Sitemap: https://jeestudios.blogspot.com/sitemap.xml'));
  assert.ok(txt.includes('Sitemap: https://jeestudios.blogspot.com/sitemap-pages.xml'));
});

test('buildBloggerAtomImportXml generates valid Blogger Atom XML with pages, blog posts, and material posts', () => {
  const xml = buildBloggerAtomImportXml({
    blogspotOrigin: 'https://jeestudios.blogspot.com',
    materials: JEE_MATERIALS.slice(0, 3),
    posts: CURATED_STUDY_POSTS.slice(0, 2),
    nowIso: '2026-12-14T10:00:00Z',
  });

  assert.ok(xml.startsWith("<?xml version='1.0' encoding='UTF-8'?>"));
  assert.ok(xml.includes("xmlns='http://www.w3.org/2005/Atom'"));
  assert.ok(xml.includes("term='http://schemas.google.com/blogger/2008/kind#page'"));
  assert.ok(xml.includes("term='http://schemas.google.com/blogger/2008/kind#post'"));
  assert.ok(xml.includes('About JEESTUDIO'));
  assert.ok(xml.includes('Editorial Policy &amp; Academic Review Standards'));
  assert.ok(xml.includes('JEE Physics PDFs — Books, PYQs, Notes &amp; Formula Cards'));
  assert.ok(xml.includes('JEE Main 2026 Jan Session Question Papers with Solutions PDF'));
  assert.ok(xml.includes('https://jeestudios.blogspot.com/?view=pyq-2026-jan'));
  assert.ok(xml.includes('https://jeestudios.blogspot.com/?view=download&amp;material='));
  assert.ok(xml.includes('https://jeestudios.blogspot.com/?view=privacy-policy'));
  assert.ok(xml.includes('2026-12-14T10:00:00.000Z'));
  assert.ok(xml.includes('2026-12-14T09:00:00.000Z'));
});

test('buildBloggerAtomImportXml exports all materials by default and supports batching + max pages', () => {
  const fullXml = buildBloggerAtomImportXml({
    blogspotOrigin: 'https://jeestudios.blogspot.com',
    materials: JEE_MATERIALS,
    posts: CURATED_STUDY_POSTS,
    nowIso: '2026-12-14T10:00:00Z',
  });
  // All JEE_MATERIALS + 25 static/hub/PYQ session pages + blog posts should appear without the old 15-item cap
  assert.ok(fullXml.includes('page-pyq-2026-jan'));
  assert.ok(fullXml.includes('page-pyq-2026-apr'));
  assert.ok(fullXml.includes('page-pyq-2025-jan'));
  for (const item of JEE_MATERIALS) {
    assert.ok(fullXml.includes(`post-material-${item.slug}`), `Missing ${item.slug}`);
  }

  const batch2Xml = buildBloggerAtomImportXml({
    blogspotOrigin: 'https://jeestudios.blogspot.com',
    materials: JEE_MATERIALS,
    posts: CURATED_STUDY_POSTS,
    batch: 2,
    batchSize: 5,
    nowIso: '2026-12-14T10:00:00Z',
  });
  assert.ok(!batch2Xml.includes("term='http://schemas.google.com/blogger/2008/kind#page'"));
  assert.ok(batch2Xml.includes(`post-material-${JEE_MATERIALS[5].slug}`));

  const maxPagesXml = buildBloggerAtomImportXml({
    blogspotOrigin: 'https://jeestudios.blogspot.com',
    materials: JEE_MATERIALS.slice(0, 4),
    posts: [],
    includeMaterialsAsPages: true,
    nowIso: '2026-12-14T10:00:00Z',
  });
  assert.ok(maxPagesXml.includes(`page-material-${JEE_MATERIALS[0].slug}`));
});
