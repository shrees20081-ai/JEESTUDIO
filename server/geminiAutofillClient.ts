import { GoogleGenAI, Type } from '@google/genai';
import { PDFDocument } from 'pdf-lib';
import {
  type AutofillMaterialMetadata,
  extractJsonObjectFromText,
  normalizeAutofillResponse,
} from './materialAutofillCore.ts';
import {
  classifyGeminiFailure,
  DEFAULT_GEMINI_MODEL,
  type GeminiKeyStoreData,
  recordGeminiKeyFailureAndRotate,
  recordGeminiKeySuccess,
  selectCandidateGeminiKeys,
} from './geminiKeyPoolCore.ts';

export const MAX_GEMINI_PDF_PAGES = 20;

export interface SlicedPdfResult {
  pdfBase64: string;
  totalPages: number;
  sentPages: number;
  wasSliced: boolean;
}

export async function slicePdfForGemini(
  pdfBuffer: Buffer,
  maxPages = MAX_GEMINI_PDF_PAGES,
): Promise<SlicedPdfResult> {
  const sourceDoc = await PDFDocument.load(pdfBuffer, {
    ignoreEncryption: true,
    updateMetadata: false,
  });
  const totalPages = sourceDoc.getPageCount();
  if (totalPages <= 0) {
    throw new Error('Attached PDF has 0 readable pages.');
  }

  const limitPages = Math.min(maxPages, totalPages);
  if (totalPages > limitPages) {
    const slicedDoc = await PDFDocument.create();
    const pageIndices = Array.from({ length: limitPages }, (_, idx) => idx);
    const copiedPages = await slicedDoc.copyPages(sourceDoc, pageIndices);
    for (const page of copiedPages) {
      slicedDoc.addPage(page);
    }
    const slicedBytes = await slicedDoc.save();
    return {
      pdfBase64: Buffer.from(slicedBytes).toString('base64'),
      totalPages,
      sentPages: limitPages,
      wasSliced: true,
    };
  }

  return {
    pdfBase64: pdfBuffer.toString('base64'),
    totalPages,
    sentPages: totalPages,
    wasSliced: false,
  };
}

export function buildGeminiAutofillPrompt(params: {
  filename: string;
  totalPages?: number;
  sentPages?: number;
  folderHint?: string;
  existingMaterialHint?: {
    title?: string;
    subject?: string;
    category?: string;
    summary?: string;
  };
}): string {
  const hasPdfContext = typeof params.totalPages === 'number' && params.totalPages > 0;
  return [
    'You are the JEESTUDIO Academic Catalog Editor AI Agent.',
    hasPdfContext
      ? `Inspect the attached native JEE study PDF ("${params.filename}", showing ${params.sentPages} of ${params.totalPages} total page(s)—specifically the cover, front-matter, and Table of Contents) and return accurate catalog metadata in JSON.`
      : `Refine and enrich the catalog metadata for this JEE study material ("${params.filename}") in strict JSON.`,
    params.folderHint ? `Context hint: "${params.folderHint}"` : '',
    params.existingMaterialHint
      ? `Current record details:\nTitle: ${params.existingMaterialHint.title || ''}\nCategory: ${params.existingMaterialHint.category || ''}\nSubject: ${params.existingMaterialHint.subject || ''}\nSummary: ${params.existingMaterialHint.summary || ''}`
      : '',
    'Strict field formatting rules:',
    '- title: Clean, searchable JEE title without coaching spam URLs, watermark slogans, leading file index numbers (e.g. "12 "), or random filename hashes (max 120 chars). For Previous Year Papers, always include the exact Exam Date and Shift (e.g., "JEE Main 2025 April 8 Shift 2 Paper 1") whenever visible on the cover or header.',
    '- tag: MUST be exactly one of "JEE", "JEE Main", "JEE Advanced", or "Both".',
    '- category: MUST be exactly one of "Notes", "JEE Books", "Previous Year Papers", "Sample Papers", or "Formula Cards".',
    '- subject: MUST be "All" whenever this is a Question Paper, Previous Year Paper (PYQ), Shift Paper, Sample Paper, or Full-Syllabus Test covering Physics, Chemistry & Mathematics; otherwise choose "Physics", "Chemistry", or "Mathematics".',
    '- description: Clear 1-2 sentence student-facing description summarizing scope and exam value (max 450 chars).',
    '- highlights: Plain text formatted strictly as ONE highlight per line (3 to 5 lines, no leading bullets or numbers).',
    '- chapterTable: Plain text extracted from the cover/Table of Contents formatted strictly as "Volume | List of Chapters" per line (2 to 8 lines, e.g. "Mechanics-1 | Vectors, Kinematics, Laws of Motion").',
    '- seoTitle: Concise SEO title ending with " | JEESTUDIO" (max 70 chars).',
    '- seoDescription: Compelling search snippet meta description strictly <= 160 characters.',
  ]
    .filter(Boolean)
    .join('\n');
}

export const GEMINI_AUTOFILL_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    tag: {
      type: Type.STRING,
      enum: ['JEE', 'JEE Main', 'JEE Advanced', 'Both'],
    },
    category: {
      type: Type.STRING,
      enum: ['Notes', 'JEE Books', 'Previous Year Papers', 'Sample Papers', 'Formula Cards'],
    },
    subject: {
      type: Type.STRING,
      enum: ['Physics', 'Chemistry', 'Mathematics', 'All'],
    },
    description: { type: Type.STRING },
    highlights: {
      type: Type.STRING,
      description: '3 to 5 bullet highlights formatted strictly as one highlight per line.',
    },
    chapterTable: {
      type: Type.STRING,
      description: 'Table of contents formatted strictly as Volume | List of Chapters per line.',
    },
    seoTitle: { type: Type.STRING },
    seoDescription: {
      type: Type.STRING,
      description: 'SEO meta description strictly 160 characters or fewer.',
    },
  },
  required: [
    'title',
    'tag',
    'category',
    'subject',
    'description',
    'highlights',
    'chapterTable',
    'seoTitle',
    'seoDescription',
  ],
};

function createGeminiSdkClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractHttpStatusFromError(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const e = err as Record<string, unknown>;
  if (typeof e.status === 'number') return e.status;
  if (typeof e.statusCode === 'number') return e.statusCode;
  const msg = err instanceof Error ? err.message : String(err);
  const statusMatch = msg.match(/\b(400|401|403|404|422|429|500|502|503)\b/);
  return statusMatch ? Number(statusMatch[1]) : undefined;
}

export async function testGeminiApiKeyLive(
  apiKey: string,
  model = DEFAULT_GEMINI_MODEL,
): Promise<{
  ok: boolean;
  httpStatus?: number;
  errorMessage?: string;
}> {
  try {
    const ai = createGeminiSdkClient(apiKey);
    const resp = await ai.models.generateContent({
      model,
      contents: 'Respond with OK.',
    });
    if (typeof resp.text === 'string' && resp.text.trim().length > 0) {
      return { ok: true };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      httpStatus: extractHttpStatusFromError(err),
      errorMessage: err instanceof Error ? err.message : 'Unable to reach Gemini API.',
    };
  }
}

export async function runGeminiAutofillWithFallback(params: {
  getStore: () => GeminiKeyStoreData;
  saveStore: (next: GeminiKeyStoreData) => void;
  secret: string;
  envKeys: string[];
  pdfBuffer?: Buffer;
  filename: string;
  folderHint?: string;
  existingMaterialHint?: {
    title?: string;
    subject?: string;
    category?: string;
    summary?: string;
  };
  preferredModel?: string;
}): Promise<
  | {
      ok: true;
      metadata: AutofillMaterialMetadata;
      keyId: string;
      keyLabel: string;
      maskedKey: string;
      modelUsed: string;
      fallbackUsed: boolean;
      previousErrors: string[];
      totalPages: number;
      sentPages: number;
    }
  | {
      ok: false;
      error: string;
    }
> {
  const store = params.getStore();
  const candidates = selectCandidateGeminiKeys(store, params.secret, params.envKeys);

  if (candidates.length === 0) {
    return {
      ok: false,
      error:
        'Gemini AI Agent is not configured yet. Add one or more Gemini API keys in Admin Panel -> Gemini AI Keys (or set GEMINI_API_KEY / VITE_GEMINI_API_KEY on the server).',
    };
  }

  let slicedPdf: SlicedPdfResult | null = null;
  if (params.pdfBuffer && params.pdfBuffer.length > 0) {
    slicedPdf = await slicePdfForGemini(params.pdfBuffer, MAX_GEMINI_PDF_PAGES);
  }

  const prompt = buildGeminiAutofillPrompt({
    filename: params.filename,
    totalPages: slicedPdf?.totalPages,
    sentPages: slicedPdf?.sentPages,
    folderHint: params.folderHint,
    existingMaterialHint: params.existingMaterialHint,
  });

  const modelToUse = params.preferredModel?.trim() || store.model || DEFAULT_GEMINI_MODEL;
  const previousErrors: string[] = [];

  for (let idx = 0; idx < candidates.length; idx++) {
    const candidate = candidates[idx];
    const ai = createGeminiSdkClient(candidate.apiKey);

    try {
      const contents = slicedPdf
        ? {
            parts: [
              {
                inlineData: {
                  mimeType: 'application/pdf',
                  data: slicedPdf.pdfBase64,
                },
              },
              { text: prompt },
            ],
          }
        : prompt;

      const response = await ai.models.generateContent({
        model: modelToUse,
        contents,
        config: {
          responseMimeType: 'application/json',
          responseSchema: GEMINI_AUTOFILL_RESPONSE_SCHEMA,
        },
      });

      const rawText = response.text || '';
      if (!rawText.trim()) {
        throw new Error('Gemini returned an empty metadata response.');
      }

      const parsedJson = extractJsonObjectFromText(rawText);
      const metadata = normalizeAutofillResponse(parsedJson, params.filename);

      if (candidate.source === 'admin') {
        const latest = params.getStore();
        params.saveStore(recordGeminiKeySuccess(latest, candidate.keyId));
      }

      return {
        ok: true,
        metadata,
        keyId: candidate.keyId,
        keyLabel: candidate.label,
        maskedKey: candidate.maskedKey,
        modelUsed: modelToUse,
        fallbackUsed: idx > 0 || previousErrors.length > 0,
        previousErrors,
        totalPages: slicedPdf?.totalPages || 24,
        sentPages: slicedPdf?.sentPages || 0,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gemini request failed.';
      const httpStatus = extractHttpStatusFromError(err);
      const classified = classifyGeminiFailure({
        httpStatus,
        errorMessage: message,
      });

      previousErrors.push(`${candidate.label}: ${classified.summary}`);

      if (candidate.source === 'admin') {
        const latest = params.getStore();
        const rotated = recordGeminiKeyFailureAndRotate(latest, candidate.keyId, classified);
        params.saveStore(rotated.store);
      }

      if (!classified.shouldRotateKey) {
        return {
          ok: false,
          error: `Gemini AI rejected the PDF payload: ${classified.summary}`,
        };
      }
      // Continue automatically to next fallback Gemini API key (e.g. on 429 rate limit)!
    }
  }

  return {
    ok: false,
    error: `All ${candidates.length} Gemini API key(s) failed (${previousErrors.join(' | ')}). Check Gemini AI Keys in Admin Studio.`,
  };
}
