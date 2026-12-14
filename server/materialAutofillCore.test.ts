import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractJsonObjectFromText,
  isQuestionPaperContext,
  normalizeAutofillResponse,
} from './materialAutofillCore.ts';

test('isQuestionPaperContext detects PYQs, Sample Papers, and Question Papers cleanly', () => {
  assert.equal(isQuestionPaperContext('Previous Year Papers', 'JEE Main 2026', 'paper.pdf'), true);
  assert.equal(isQuestionPaperContext('Sample Papers', 'Mock Test 01', 'mock.pdf'), true);
  assert.equal(
    isQuestionPaperContext('Notes', 'JEE Main 24 Jan Shift 1 Question Paper', '24-jan.pdf'),
    true,
  );
  assert.equal(
    isQuestionPaperContext('Notes', 'Electrostatics Complete Notes', 'electrostatics.pdf'),
    false,
  );
});

test('normalizeAutofillResponse enforces subject All for question papers and caps seoDescription <= 160 chars', () => {
  const normalized = normalizeAutofillResponse(
    {
      title: 'JEE Main 2026 January 24 Shift 1 Question Paper with Solutions',
      tag: 'JEE Main',
      category: 'Previous Year Papers',
      subject: 'Physics', // AI guessed Physics, deterministic rule overrides to All
      description: 'Complete solved shift 1 paper covering Physics, Chemistry, and Mathematics.',
      highlights: ['90 NTA solved questions', 'Detailed numerical keys'],
      chapterRows: [{ volume: 'Paper 1', chapters: 'Physics, Chemistry, Mathematics' }],
      seoTitle: 'JEE Main 2026 Jan 24 Shift 1 Solved Question Paper PDF | JEESTUDIO',
      seoDescription: 'A'.repeat(220),
    },
    'jee-main-2026-jan-24-shift-1.pdf',
  );

  assert.equal(normalized.subject, 'All');
  assert.equal(normalized.category, 'Previous Year Papers');
  assert.equal(normalized.tag, 'JEE Main');
  assert.equal(normalized.seoDescription.length, 160);
});

test('extractJsonObjectFromText unwraps markdown code fences cleanly', () => {
  const parsed = extractJsonObjectFromText('```json\n{"title":"HCV Solutions","subject":"Physics"}\n```') as {
    title: string;
    subject: string;
  };
  assert.equal(parsed.title, 'HCV Solutions');
  assert.equal(parsed.subject, 'Physics');
});

test('normalizeAutofillResponse strips pipe delimiters and drops incomplete chapterRows', () => {
  const normalized = normalizeAutofillResponse(
    {
      title: 'Electrostatics Revision Notes',
      subject: 'Physics',
      chapterRows: [
        { volume: 'Part 1 | Core', chapters: 'Gauss Law | Electric Flux' },
        { volume: 'Empty Section', chapters: '' },
      ],
    },
    'electrostatics-notes.pdf',
  );

  assert.equal(normalized.chapterRows.length, 1);
  assert.deepEqual(normalized.chapterRows[0], {
    volume: 'Part 1 · Core',
    chapters: 'Gauss Law , Electric Flux',
  });
});

