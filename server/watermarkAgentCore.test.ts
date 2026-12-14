import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidWatermarkJobId,
  normalizeComPdfJsonResponse,
  parseGeminiAgentAnalysis,
  sanitizeCleanPdfFilename,
  validatePdfBase64Payload,
} from './watermarkAgentCore.ts';

test('validatePdfBase64Payload rejects missing, non-PDF, and oversized payloads', () => {
  assert.equal(validatePdfBase64Payload('').ok, false);

  const notPdfB64 = Buffer.from('hello world', 'utf8').toString('base64');
  assert.equal(validatePdfBase64Payload(notPdfB64).ok, false);

  const validPdfB64 = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF', 'latin1').toString(
    'base64',
  );
  const valid = validatePdfBase64Payload(`data:application/pdf;base64,${validPdfB64}`);
  assert.equal(valid.ok, true);
  assert.ok(valid.buffer && valid.buffer.length > 10);

  const tooBig = validatePdfBase64Payload(validPdfB64, 8);
  assert.equal(tooBig.ok, false);
});

test('sanitizeCleanPdfFilename removes path traversal and preserves safe clean suffix', () => {
  assert.equal(
    sanitizeCleanPdfFilename('../../coaching_notes 2026.pdf'),
    'coaching_notes-2026-clean.pdf',
  );
  assert.equal(
    sanitizeCleanPdfFilename('already-clean.pdf'),
    'already-clean.pdf',
  );
  assert.equal(isValidWatermarkJobId('wm-ab123456'), true);
  assert.equal(isValidWatermarkJobId('../evil'), false);
});

test('normalizeComPdfJsonResponse handles ComPDF success, errors, and missing URLs', () => {
  const okResp = normalizeComPdfJsonResponse({
    code: '200',
    msg: 'success',
    data: {
      taskId: 'task-123',
      downFileName: 'notes_no_watermark.pdf',
      downloadUrl: 'https://api-server.compdf.com/download/clean.pdf',
      status: 'success',
    },
  });
  assert.equal(okResp.ok, true);
  assert.equal(okResp.downloadUrl, 'https://api-server.compdf.com/download/clean.pdf');
  assert.equal(okResp.fileName, 'notes_no_watermark.pdf');

  const failedResp = normalizeComPdfJsonResponse({
    code: '500',
    msg: 'Invalid API key',
    data: { status: 'failed' },
  });
  assert.equal(failedResp.ok, false);
  assert.match(failedResp.errorMessage || '', /Invalid API key/);
});

test('parseGeminiAgentAnalysis parses structured JSON and normalizes fields safely', () => {
  const parsed = parseGeminiAgentAnalysis(
    JSON.stringify({
      detectedWatermarkSummary: 'Diagonal light-gray coaching branding watermark on pages 1-8.',
      recommendedTitle: 'Electrostatics Solved Notes & Gauss Law',
      suggestedFilename: 'electrostatics-solved-clean.pdf',
      subjectGuess: 'Physics',
      summary: 'Clean Class 12 Electrostatics notes without background watermark.',
      highlights: ['Gauss law derivations', 'JEE Main + Advanced examples'],
      agentPlan: ['Inspect PDF pages', 'Invoke ComPDF delWatermark'],
    }),
    'raw-notes.pdf',
  );

  assert.equal(parsed.subjectGuess, 'Physics');
  assert.equal(parsed.suggestedFilename, 'electrostatics-solved-clean.pdf');
  assert.equal(parsed.highlights.length, 2);

  const fallback = parseGeminiAgentAnalysis('{invalid-json', 'rotational_mechanics.pdf');
  assert.equal(fallback.recommendedTitle, 'rotational mechanics');
  assert.equal(fallback.suggestedFilename, 'rotational_mechanics-clean.pdf');
});
