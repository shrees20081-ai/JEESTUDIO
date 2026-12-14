import assert from 'node:assert/strict';
import test from 'node:test';
import { JEE_MATERIALS } from '../src/data/jeeMaterialsData.ts';
import {
  buildDynamicRobotsTxt,
  buildDynamicSitemapXml,
  injectMaterialPageSeoHtml,
  injectStaticPageSeoHtml,
} from './materialPageSeo.ts';

test('buildDynamicSitemapXml includes home, electrostatics guide, AdSense trust pages, and all materials', () => {
  const xml = buildDynamicSitemapXml(
    'https://jeestudio.onrender.com',
    JEE_MATERIALS.map((m) => ({ slug: m.slug })),
  );

  assert.match(xml, /<loc>https:\/\/jeestudio\.onrender\.com\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudio\.onrender\.com\/physics\/electrostatics-jee-notes<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudio\.onrender\.com\/pyq\/jee-main-2026-january-session<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudio\.onrender\.com\/pyq\/jee-main-2026-april-session<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudio\.onrender\.com\/pyq\/jee-main-2025-january-session<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudio\.onrender\.com\/pyq\/jee-advanced-papers<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudio\.onrender\.com\/materials\/jee-main-2026-january-shift-solved-pyq-pdf<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudio\.onrender\.com\/materials\/calculus-matrices-probability-jee-notes<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudio\.onrender\.com\/about<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudio\.onrender\.com\/editorial-policy<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudio\.onrender\.com\/contact<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudio\.onrender\.com\/privacy-policy<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudio\.onrender\.com\/terms<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudio\.onrender\.com\/disclaimer<\/loc>/);
});

test('buildDynamicSitemapXml supports Blogspot ?view= URLs when blogspotViewMode is enabled', () => {
  const xml = buildDynamicSitemapXml(
    'https://jeestudios.blogspot.com',
    [{ slug: 'electrostatics-jee-notes', updatedAt: '2026-12-14' }],
    { blogspotViewMode: true },
  );

  assert.match(xml, /<loc>https:\/\/jeestudios\.blogspot\.com\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudios\.blogspot\.com\/\?view=electrostatics<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudios\.blogspot\.com\/\?view=pyq-2026-jan<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudios\.blogspot\.com\/\?view=pyq-2026-apr<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudios\.blogspot\.com\/\?view=pyq-2025-jan<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudios\.blogspot\.com\/\?view=download&amp;material=electrostatics-jee-notes<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudios\.blogspot\.com\/\?view=about<\/loc>/);
  assert.match(xml, /<loc>https:\/\/jeestudios\.blogspot\.com\/\?view=privacy-policy<\/loc>/);
});

test('buildDynamicRobotsTxt allows Googlebot + Mediapartners-Google and outputs absolute Sitemap URL', () => {
  const robots = buildDynamicRobotsTxt('https://jeestudio.onrender.com/');
  assert.match(robots, /User-agent: Mediapartners-Google\nAllow: \//);
  assert.match(robots, /Sitemap: https:\/\/jeestudio\.onrender\.com\/sitemap\.xml/);
});

test('injectMaterialPageSeoHtml rewrites title, description, canonical, and Schema.org FAQPage + LearningResource', () => {
  const sampleHtml = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>Default</title><meta name="description" content="Old desc" /><meta property="og:type" content="website" /><meta property="og:title" content="Old" /><meta property="og:description" content="Old" /><meta name="twitter:title" content="Old" /><meta name="twitter:description" content="Old" /><script id="jeestudio-schema-graph" type="application/ld+json">{}</script></head><body></body></html>`;
  const target = JEE_MATERIALS.find((m) => m.slug === 'jee-main-2026-january-shift-solved-pyq-pdf');
  assert.ok(target);

  const injected = injectMaterialPageSeoHtml(sampleHtml, 'https://jeestudio.onrender.com', target);
  assert.match(injected, /<title>JEE Main 2026 January Session Shift 1/);
  assert.match(
    injected,
    /<link rel="canonical" href="https:\/\/jeestudio\.onrender\.com\/materials\/jee-main-2026-january-shift-solved-pyq-pdf" \/>/,
  );
  assert.match(injected, /"@type":"LearningResource"/);
  assert.match(injected, /"@type":"FAQPage"/);
  assert.match(injected, /"@type":"Dataset"/);
});

test('injectStaticPageSeoHtml sets page title, meta description, and canonical URL', () => {
  const sampleHtml = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>Default</title><meta name="description" content="Old" /><meta property="og:title" content="Old" /><meta property="og:description" content="Old" /><meta name="twitter:title" content="Old" /><meta name="twitter:description" content="Old" /></head><body></body></html>`;
  const out = injectStaticPageSeoHtml(sampleHtml, 'https://jeestudio.onrender.com', {
    path: '/editorial-policy',
    title: 'Editorial Policy | JEESTUDIO',
    description: 'Academic standards and syllabus verification workflow.',
  });
  assert.match(out, /<title>Editorial Policy \| JEESTUDIO<\/title>/);
  assert.match(out, /<link rel="canonical" href="https:\/\/jeestudio\.onrender\.com\/editorial-policy" \/>/);
});
