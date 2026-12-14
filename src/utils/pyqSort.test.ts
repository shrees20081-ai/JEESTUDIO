import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { StudyMaterial } from '../types';
import { extractPyqMeta, getAvailablePyqYears, sortPyqMaterials } from './pyqSort';

function makePyq(overrides: Partial<StudyMaterial>): StudyMaterial {
  return {
    id: overrides.id || 'pyq-test',
    slug: overrides.slug || 'pyq-test',
    title: overrides.title || 'JEE PYQ',
    authorOrSource: 'NTA',
    materialType: 'Previous Year Papers',
    subject: overrides.subject || 'All',
    examTrack: overrides.examTrack || 'JEE Main',
    editionOrYear: overrides.editionOrYear || '2025',
    pageCount: 40,
    fileSizeLabel: '2.0 MB',
    summary: 'Summary',
    topics: ['Topic 1'],
    filename: 'test.pdf',
    previewPages: [],
    ...overrides,
  };
}

describe('pyqSort', () => {
  it('sorts PYQs descending by year (2026 -> 2025 -> 2024) and January before April', () => {
    const unsorted = [
      makePyq({ id: '2024-apr', title: 'JEE Main 2024 April Session Shift 1', pyqYear: 2024, pyqSession: 'April', pyqShiftOrder: 1 }),
      makePyq({ id: '2025-apr', title: 'JEE Main 2025 April Session Shift 1', pyqYear: 2025, pyqSession: 'April', pyqShiftOrder: 1 }),
      makePyq({ id: '2026-apr-s2', title: 'JEE Main 2026 April Session Shift 2', pyqYear: 2026, pyqSession: 'April', pyqShiftOrder: 2 }),
      makePyq({ id: '2024-jan', title: 'JEE Main 2024 January Session Shift 1', pyqYear: 2024, pyqSession: 'January', pyqShiftOrder: 1 }),
      makePyq({ id: '2026-jan-s2', title: 'JEE Main 2026 January Session Shift 2', pyqYear: 2026, pyqSession: 'January', pyqShiftOrder: 2 }),
      makePyq({ id: '2025-adv', title: 'JEE Advanced 2025 Paper 1 & 2', examTrack: 'JEE Advanced', pyqYear: 2025, pyqSession: 'Advanced', pyqShiftOrder: 1 }),
      makePyq({ id: '2026-jan-s1', title: 'JEE Main 2026 January Session Shift 1', pyqYear: 2026, pyqSession: 'January', pyqShiftOrder: 1 }),
      makePyq({ id: '2025-jan', title: 'JEE Main 2025 January Session Shift 1', pyqYear: 2025, pyqSession: 'January', pyqShiftOrder: 1 }),
      makePyq({ id: '2026-apr-s1', title: 'JEE Main 2026 April Session Shift 1', pyqYear: 2026, pyqSession: 'April', pyqShiftOrder: 1 }),
    ];

    const sortedIds = sortPyqMaterials(unsorted).map((item) => item.id);
    assert.deepEqual(sortedIds, [
      '2026-jan-s1',
      '2026-jan-s2',
      '2026-apr-s1',
      '2026-apr-s2',
      '2025-jan',
      '2025-apr',
      '2025-adv',
      '2024-jan',
      '2024-apr',
    ]);
  });

  it('infers year, January/April session, and shift order from title and edition text for uploaded PDFs', () => {
    const inferred = extractPyqMeta(
      makePyq({
        title: 'JEE Main 2024 Apr Shift 2 Solved Paper',
        editionOrYear: 'Apr 2024 Shift 2',
      }),
    );
    assert.equal(inferred.year, 2024);
    assert.equal(inferred.session, 'April');
    assert.equal(inferred.sessionRank, 2);
    assert.equal(inferred.shiftOrder, 2);
  });

  it('ignores upload ISO date in editionOrYear when paper title specifies 2024 or 2025', () => {
    const uploaded2024 = extractPyqMeta(
      makePyq({
        title: 'JEE Main 2024 27 Jan Shift 1 Previous Year Paper with Answer Keys',
        editionOrYear: '2026-12-14',
      }),
    );
    assert.equal(uploaded2024.year, 2024);
    assert.equal(uploaded2024.session, 'January');
    assert.equal(uploaded2024.sessionRank, 1);
    assert.equal(uploaded2024.shiftOrder, 1);

    const uploadedMorning = extractPyqMeta(
      makePyq({
        title: 'JEE Main 2025 April Morning Shift Question Paper',
        editionOrYear: '2026-12-14',
      }),
    );
    assert.equal(uploadedMorning.year, 2025);
    assert.equal(uploadedMorning.session, 'April');
    assert.equal(uploadedMorning.shiftOrder, 1);
  });

  it('lists distinct PYQ years in descending order', () => {
    const years = getAvailablePyqYears([
      makePyq({ pyqYear: 2024 }),
      makePyq({ pyqYear: 2026 }),
      makePyq({ pyqYear: 2025 }),
      makePyq({ pyqYear: 2026 }),
    ]);
    assert.deepEqual(years, [2026, 2025, 2024]);
  });
});
