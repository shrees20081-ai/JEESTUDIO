import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createIdleBatchRefillJob,
  formatBatchRefillProgress,
  mergeRefilledMaterialMetadata,
  needsGeminiMetadataRefill,
  selectAdminMaterialsForRefill,
  type RefillableMaterialLike,
} from './materialBatchRefillCore.ts';

function makeMaterial(overrides: Partial<RefillableMaterialLike> = {}): RefillableMaterialLike {
  return {
    materialId: '12-vector-algebra-1rde1044',
    slug: '12-vector-algebra-1rde1044',
    title: '12 Vector Algebra',
    tag: 'JEE',
    materialType: 'Notes',
    subject: 'Physics',
    examTrack: 'Both',
    description: 'Short fallback desc.',
    highlights: ['Highlight 1'],
    chapterRows: [],
    seoTitle: undefined,
    seoDescription: undefined,
    dateUploaded: '2026-12-10',
    hasAttachedPdf: true,
    pdfFileSizeBytes: 51200,
    pageCount: 24,
    fileSizeLabel: '50 KB',
    filename: '12-vector-algebra.pdf',
    createdAtMs: 1700000000000,
    updatedAtMs: 1700000000000,
    ...overrides,
  };
}

test('needsGeminiMetadataRefill detects missing chapters, wrong physics subject, and ambiguous PYQ titles', () => {
  assert.equal(needsGeminiMetadataRefill(makeMaterial()), true);

  assert.equal(
    needsGeminiMetadataRefill(
      makeMaterial({
        title: 'JEE Mains April 2025 Paper 1',
        materialType: 'Previous Year Papers',
        subject: 'All',
        description: 'Official JEE Mains April 2025 Paper 1 question paper covering Physics, Chemistry, and Mathematics for thorough revision.',
        chapterRows: [{ volume: 'Physics', chapters: 'Mechanics' }],
        seoTitle: 'JEE Mains April 2025 Paper 1 | JEESTUDIO',
        seoDescription: 'Download JEE Mains April 2025 Paper 1 PDF.',
      }),
    ),
    true,
  );

  assert.equal(
    needsGeminiMetadataRefill(
      makeMaterial({
        title: 'Vector Algebra Chapter Notes for JEE Main',
        subject: 'Mathematics',
        description:
          'Comprehensive Vector Algebra chapter notes for JEE Main covering vectors, scalar and vector products, and geometric applications.',
        chapterRows: [{ volume: 'Vector Algebra', chapters: 'Vectors, Dot Product, Cross Product' }],
        seoTitle: 'Vector Algebra JEE Main Notes | JEESTUDIO',
        seoDescription: 'Download Vector Algebra chapter notes PDF for JEE Main.',
      }),
    ),
    false,
  );
});

test('selectAdminMaterialsForRefill filters by incomplete vs all vs explicit ids', () => {
  const complete = makeMaterial({
    materialId: 'complete-1',
    title: 'Statistics and Probability Chapter Notes for JEE Main',
    subject: 'Mathematics',
    description:
      'Complete Statistics and Probability revision notes for JEE Main with mean, variance, conditional probability, and Bayes theorem.',
    chapterRows: [{ volume: 'Probability', chapters: 'Conditional Probability, Bayes Theorem' }],
    seoTitle: 'Statistics Notes | JEESTUDIO',
    seoDescription: 'Download Statistics and Probability JEE Main notes.',
  });
  const incomplete = makeMaterial({ materialId: 'incomplete-2' });

  assert.equal(selectAdminMaterialsForRefill([complete, incomplete], 'all').length, 2);
  const incList = selectAdminMaterialsForRefill([complete, incomplete], 'incomplete');
  assert.deepEqual(
    incList.map((m) => m.materialId),
    ['incomplete-2'],
  );
  const specific = selectAdminMaterialsForRefill([complete, incomplete], 'all', ['complete-1']);
  assert.deepEqual(
    specific.map((m) => m.materialId),
    ['complete-1'],
  );
});

test('mergeRefilledMaterialMetadata preserves identity/storage fields and applies Gemini metadata', () => {
  const existing = makeMaterial({
    materialId: '12-vector-algebra-1rde1044',
    slug: '12-vector-algebra-1rde1044',
    dateUploaded: '2026-12-01',
    createdAtMs: 123456789,
    pdfFileSizeBytes: 51200,
    hasAttachedPdf: true,
    externalUrl: 'https://example.com/vector.pdf',
  });

  const merged = mergeRefilledMaterialMetadata(
    existing,
    {
      title: 'Vector Algebra Chapter Notes for JEE Main',
      tag: 'JEE Main',
      category: 'Notes',
      subject: 'Mathematics',
      description: 'Concise Vector Algebra chapter notes with formulas and examples for JEE Main.',
      highlights: ['Dot product & cross product', '3D vector applications'],
      chapterRows: [{ volume: 'Vector Algebra', chapters: 'Scalars, Vectors, Dot & Cross Product' }],
      seoTitle: 'Vector Algebra JEE Main Notes | JEESTUDIO',
      seoDescription: 'Download Vector Algebra notes PDF for JEE Main.',
    },
    { totalPages: 6, nowMs: 999999999 },
  );

  assert.equal(merged.materialId, '12-vector-algebra-1rde1044');
  assert.equal(merged.slug, '12-vector-algebra-1rde1044');
  assert.equal(merged.createdAtMs, 123456789);
  assert.equal(merged.dateUploaded, '2026-12-01');
  assert.equal(merged.externalUrl, 'https://example.com/vector.pdf');
  assert.equal(merged.hasAttachedPdf, true);
  assert.equal(merged.subject, 'Mathematics');
  assert.equal(merged.examTrack, 'JEE Main');
  assert.equal(merged.pageCount, 6);
  assert.equal(merged.updatedAtMs, 999999999);
  assert.equal(merged.seoTitle, 'Vector Algebra JEE Main Notes | JEESTUDIO');
});

test('formatBatchRefillProgress computes percentage, remaining count, and status messages', () => {
  const idle = createIdleBatchRefillJob();
  const idleFormatted = formatBatchRefillProgress(idle);
  assert.equal(idleFormatted.percentage, 0);
  assert.equal(idleFormatted.stageLabel, 'Idle');

  const running = {
    ...idle,
    jobId: 'refill-123',
    status: 'running' as const,
    total: 8,
    processed: 3,
    updated: 3,
    currentStage: 'analyzing_ai' as const,
    currentTitle: 'Electrostatics Notes',
    currentStepMessage: 'Gemini AI is inspecting "Electrostatics Notes"...',
  };
  const runningFormatted = formatBatchRefillProgress(running);
  assert.equal(runningFormatted.percentage, 38);
  assert.equal(runningFormatted.remaining, 5);
  assert.equal(runningFormatted.stageLabel, 'Gemini AI Analysis');
  assert.match(runningFormatted.headline, /3 of 8/);
  assert.equal(runningFormatted.statusMessage, 'Gemini AI is inspecting "Electrostatics Notes"...');

  const done = {
    ...running,
    status: 'completed_with_errors' as const,
    processed: 8,
    updated: 7,
    failed: 1,
    currentStage: 'complete' as const,
    currentStepMessage: 'Completed: 7 updated, 1 failed.',
  };
  const doneFormatted = formatBatchRefillProgress(done);
  assert.equal(doneFormatted.percentage, 100);
  assert.equal(doneFormatted.remaining, 0);
  assert.match(doneFormatted.headline, /1 issue/);
});
