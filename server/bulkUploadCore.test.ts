import test from 'node:test';
import assert from 'node:assert/strict';
import { zipSync } from 'fflate';
import {
  applyDefaultTagOverride,
  computeBatchCounts,
  extractPdfsFromZipBuffer,
  isValidBatchId,
  recoverInterruptedBatches,
  shouldAcceptZipPdfEntry,
  type BulkUploadBatch,
} from './bulkUploadCore.ts';

function buildDummyPdfBytes(label: string): Uint8Array {
  const raw = `%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n% ${label}\n%%EOF\n`;
  return new TextEncoder().encode(raw);
}

test('shouldAcceptZipPdfEntry filters macOS metadata, directories, non-PDFs, and oversized files', () => {
  assert.equal(shouldAcceptZipPdfEntry('Physics/', 0).accept, false);
  assert.equal(shouldAcceptZipPdfEntry('__MACOSX/Physics/._notes.pdf', 512).accept, false);
  assert.equal(shouldAcceptZipPdfEntry('Physics/readme.txt', 128).accept, false);
  assert.equal(shouldAcceptZipPdfEntry('Physics/huge.pdf', 11 * 1024 * 1024).accept, false);

  const valid = shouldAcceptZipPdfEntry('Physics/Electrostatics/Gauss_Law.pdf', 4096);
  assert.equal(valid.accept, true);
  assert.equal(valid.cleanFilename, 'Gauss_Law.pdf');
  assert.equal(valid.folderHint, 'Physics / Electrostatics');
});

test('extractPdfsFromZipBuffer extracts valid PDFs and skips non-PDF or corrupted entries', () => {
  const zipped = zipSync({
    'Physics/Electrostatics.pdf': buildDummyPdfBytes('Electrostatics'),
    'Chemistry/Organic_Reactions.pdf': buildDummyPdfBytes('Organic'),
    'notes.txt': new TextEncoder().encode('hello'),
    'fake.pdf': new TextEncoder().encode('NOT A REAL PDF FILE'),
    '__MACOSX/._Electrostatics.pdf': buildDummyPdfBytes('macOS fork'),
  });

  const result = extractPdfsFromZipBuffer(Buffer.from(zipped));
  assert.equal(result.pdfs.length, 2);
  assert.equal(result.pdfs[0].originalFilename, 'Electrostatics.pdf');
  assert.equal(result.pdfs[0].folderHint, 'Physics');
  assert.equal(result.pdfs[1].originalFilename, 'Organic_Reactions.pdf');
  assert.equal(result.pdfs[1].folderHint, 'Chemistry');

  assert.equal(result.skipped.length, 2);
  assert.equal(result.skipped.some((s) => s.name === 'notes.txt'), true);
  assert.equal(result.skipped.some((s) => s.name === 'fake.pdf'), true);
});

test('computeBatchCounts and recoverInterruptedBatches track queue progress and crash recovery', () => {
  const batch: BulkUploadBatch = {
    batchId: 'bulk-abc123',
    zipFilename: 'jee-pack.zip',
    zipSizeBytes: 50000,
    autoPublish: true,
    defaultTag: 'Auto',
    dateUploaded: '2026-12-12',
    status: 'processing',
    totalFiles: 3,
    queuedCount: 1,
    processingCount: 1,
    readyCount: 0,
    publishedCount: 1,
    failedCount: 0,
    skippedEntries: [],
    createdAtMs: 1000,
    updatedAtMs: 1000,
    items: [
      {
        itemId: 'item-1',
        originalFilename: 'one.pdf',
        folderHint: '',
        sizeBytes: 1000,
        status: 'published',
      },
      {
        itemId: 'item-2',
        originalFilename: 'two.pdf',
        folderHint: '',
        sizeBytes: 1000,
        status: 'processing',
      },
      {
        itemId: 'item-3',
        originalFilename: 'three.pdf',
        folderHint: '',
        sizeBytes: 1000,
        status: 'queued',
      },
    ],
  };

  const countsBefore = computeBatchCounts(batch.items);
  assert.equal(countsBefore.status, 'processing');
  assert.equal(countsBefore.processingCount, 1);

  const recovered = recoverInterruptedBatches([batch], 2000);
  assert.equal(recovered.recoveredCount, 1);
  assert.equal(recovered.batches[0].items[1].status, 'queued');
  assert.equal(recovered.batches[0].queuedCount, 2);
  assert.equal(recovered.batches[0].processingCount, 0);
  assert.equal(recovered.batches[0].status, 'processing');
});

test('isValidBatchId and applyDefaultTagOverride enforce safe IDs and tag overrides', () => {
  assert.equal(isValidBatchId('bulk-m1a2b3-x9y8z7'), true);
  assert.equal(isValidBatchId('../bad'), false);

  const baseMeta = {
    title: 'Electrostatics Notes',
    tag: 'JEE' as const,
    category: 'Notes' as const,
    subject: 'Physics' as const,
    description: 'Clean revision notes.',
    highlights: ['Gauss law'],
    chapterRows: [],
    seoTitle: 'Electrostatics Notes | JEESTUDIO',
    seoDescription: 'Clean revision notes.',
  };

  assert.equal(applyDefaultTagOverride(baseMeta, 'JEE Advanced').tag, 'JEE Advanced');
  assert.equal(applyDefaultTagOverride(baseMeta, 'Auto').tag, 'JEE');
});
