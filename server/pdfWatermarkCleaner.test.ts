import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import {
  cleanPdfContentStream,
  extractPdfSampleAndText,
  parsePageRangeSelection,
  removePdfWatermarksProgrammatically,
} from './pdfWatermarkCleaner.ts';

test('parsePageRangeSelection handles ranges, singles, and all', () => {
  const r = parsePageRangeSelection('1-2, 4', 5);
  assert.deepEqual([...r].sort(), [0, 1, 3]);
  assert.equal(parsePageRangeSelection('', 3).size, 3);
});

test('cleanPdfContentStream strips targeted watermark text and diagonal light-gray watermarks while preserving real text', () => {
  const stream = [
    'BT /F1 12 Tf 1 0 0 1 72 700 Tm 0 0 0 rg (Electrostatics Gauss Law Derivation) Tj ET',
    'BT /F1 48 Tf 0.7 0.7 -0.7 0.7 150 300 Tm 0.85 0.85 0.85 rg (COACHING WATERMARK SAMPLE) Tj ET',
    '/Watermark << /Subtype /Watermark >> BDC BT /F1 18 Tf (CONFIDENTIAL) Tj ET EMC',
  ].join('\n');

  const { cleaned, removedCount } = cleanPdfContentStream(stream, {
    lowOpacityGsNames: new Set(),
    watermarkXObjectNames: new Set(),
    watermarkOcgProps: new Set(),
    targetTerms: ['COACHING WATERMARK'],
  });

  assert.ok(removedCount >= 2);
  assert.match(cleaned, /Electrostatics Gauss Law Derivation/);
  assert.doesNotMatch(cleaned, /COACHING WATERMARK SAMPLE/);
  assert.doesNotMatch(cleaned, /CONFIDENTIAL/);
});

test('removePdfWatermarksProgrammatically strips diagonal watermark text and annotations from generated PDF cleanly', async () => {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);

  for (let i = 0; i < 3; i++) {
    const page = doc.addPage([595, 842]);
    page.drawText(`Page ${i + 1}: Kinematics Equations v = u + at`, {
      x: 50,
      y: 750,
      size: 14,
      font,
      color: rgb(0.1, 0.1, 0.1),
    });
    page.drawText('CONFIDENTIAL WATERMARK DEMO', {
      x: 120,
      y: 400,
      size: 36,
      font,
      color: rgb(0.82, 0.82, 0.82),
      rotate: degrees(45),
    });
  }

  const inputBuffer = Buffer.from(await doc.save());
  const result = await removePdfWatermarksProgrammatically({
    pdfBuffer: inputBuffer,
    targetTerms: ['CONFIDENTIAL WATERMARK'],
  });

  assert.ok(result.cleanedBuffer.subarray(0, 5).toString('latin1').includes('%PDF-'));
  assert.equal(result.stats.pagesProcessed, 3);
  assert.ok(result.stats.streamBlocksRemoved >= 3);

  const sample = await extractPdfSampleAndText(result.cleanedBuffer, 3);
  assert.equal(sample.totalPages, 3);
  assert.match(sample.extractedText, /Kinematics Equations/);
  assert.doesNotMatch(sample.extractedText, /CONFIDENTIAL WATERMARK DEMO/);
});
