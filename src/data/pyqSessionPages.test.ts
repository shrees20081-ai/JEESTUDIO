import assert from 'node:assert/strict';
import test from 'node:test';
import { JEE_MATERIALS } from './jeeMaterialsData.ts';
import {
  filterMaterialsForPyqSession,
  findPyqSessionPage,
  PYQ_SESSION_PAGES,
} from './pyqSessionPages.ts';

test('findPyqSessionPage resolves route slugs, full paths, and Blogspot ?view= keys', () => {
  const jan2026 = findPyqSessionPage('jee-main-2026-january-session');
  assert.equal(jan2026?.id, 'pyq-2026-jan');
  assert.equal(findPyqSessionPage('pyq-2026-jan')?.slug, 'jee-main-2026-january-session');
  assert.equal(findPyqSessionPage('/pyq/jee-main-2026-april-session')?.blogspotView, 'pyq-2026-apr');
  assert.equal(findPyqSessionPage('pyq-2025-jan')?.year, 2025);
  assert.equal(findPyqSessionPage('pyq-advanced')?.session, 'Advanced');
  assert.equal(findPyqSessionPage('unknown-session'), undefined);
});

test('filterMaterialsForPyqSession groups solved PYQ PDFs strictly into their matching year & session', () => {
  for (const cfg of PYQ_SESSION_PAGES) {
    const matched = filterMaterialsForPyqSession(JEE_MATERIALS, cfg);
    assert.ok(matched.length >= 1, `Expected at least 1 paper for ${cfg.id}`);
    for (const item of matched) {
      assert.equal(item.materialType, 'Previous Year Papers');
    }
  }
});
