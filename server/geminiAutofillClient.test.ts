import assert from 'node:assert/strict';
import test from 'node:test';
import { PDFDocument } from 'pdf-lib';
import { MAX_GEMINI_PDF_PAGES, slicePdfForGemini } from './geminiAutofillClient.ts';
import { normalizeAutofillResponse } from './materialAutofillCore.ts';

test('slicePdfForGemini keeps <=20 page PDFs intact and slices >20 page PDFs to first 20 pages', async () => {
  // 1) Small 3-page PDF remains 3 pages
  const smallDoc = await PDFDocument.create();
  for (let i = 0; i < 3; i++) smallDoc.addPage();
  const smallBuf = Buffer.from(await smallDoc.save());

  const smallRes = await slicePdfForGemini(smallBuf, MAX_GEMINI_PDF_PAGES);
  assert.equal(smallRes.totalPages, 3);
  assert.equal(smallRes.sentPages, 3);
  assert.equal(smallRes.wasSliced, false);

  // 2) Large 25-page PDF gets sliced to first 20 pages via pdf-lib
  const largeDoc = await PDFDocument.create();
  for (let i = 0; i < 25; i++) largeDoc.addPage();
  const largeBuf = Buffer.from(await largeDoc.save());

  const largeRes = await slicePdfForGemini(largeBuf, MAX_GEMINI_PDF_PAGES);
  assert.equal(largeRes.totalPages, 25);
  assert.equal(largeRes.sentPages, 20);
  assert.equal(largeRes.wasSliced, true);

  const reloaded = await PDFDocument.load(Buffer.from(largeRes.pdfBase64, 'base64'));
  assert.equal(reloaded.getPageCount(), 20);
});

test('normalizeAutofillResponse strictly maps Gemini responseSchema string fields highlights & chapterTable', () => {
  const normalized = normalizeAutofillResponse(
    {
      title: 'DC Pandey Mechanics Volume 1 & 2',
      tag: 'Both',
      category: 'JEE Books',
      subject: 'Physics',
      description: 'Complete mechanics theory and graded JEE problem sets.',
      highlights: 'Covers kinematics to rigid body rotation.\nIncludes JEE Main and Advanced levels.',
      chapterTable:
        'Mechanics-1 | Vectors, Kinematics, Laws of Motion\nMechanics-2 | Centre of Mass, Rotational Dynamics',
      seoTitle: 'DC Pandey Mechanics PDF | JEESTUDIO',
      seoDescription: 'Download DC Pandey Mechanics PDF with complete JEE problem sets and solutions.',
    },
    'dc-pandey.pdf',
  );

  assert.equal(normalized.title, 'DC Pandey Mechanics Volume 1 & 2');
  assert.equal(normalized.tag, 'Both');
  assert.equal(normalized.category, 'JEE Books');
  assert.equal(normalized.subject, 'Physics');
  assert.deepEqual(normalized.highlights, [
    'Covers kinematics to rigid body rotation.',
    'Includes JEE Main and Advanced levels.',
  ]);
  assert.deepEqual(normalized.chapterRows, [
    { volume: 'Mechanics-1', chapters: 'Vectors, Kinematics, Laws of Motion' },
    { volume: 'Mechanics-2', chapters: 'Centre of Mass, Rotational Dynamics' },
  ]);
  assert.ok(normalized.seoDescription.length <= 160);
});
