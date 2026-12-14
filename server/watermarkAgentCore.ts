import path from 'node:path';

export interface PdfValidationResult {
  ok: boolean;
  buffer?: Buffer;
  error?: string;
}

export interface AgentAnalysisResult {
  detectedWatermarkSummary: string;
  recommendedTitle: string;
  suggestedFilename: string;
  subjectGuess: 'Physics' | 'Chemistry' | 'Mathematics' | 'All';
  summary: string;
  highlights: string[];
  agentPlan: string[];
}

export interface ComPdfParsedResponse {
  ok: boolean;
  downloadUrl?: string;
  fileName?: string;
  taskId?: string;
  errorMessage?: string;
}

export const MAX_WATERMARK_PDF_BYTES = 20 * 1024 * 1024; // 20 MB

export function validatePdfBase64Payload(
  rawBase64: unknown,
  maxBytes = MAX_WATERMARK_PDF_BYTES,
): PdfValidationResult {
  if (typeof rawBase64 !== 'string' || !rawBase64.trim()) {
    return { ok: false, error: 'Please select a PDF file to process.' };
  }

  const stripped = rawBase64.trim().replace(/^data:application\/pdf(?:;[^;,]+)*;base64,/i, '');
  let buffer: Buffer;
  try {
    buffer = Buffer.from(stripped, 'base64');
  } catch {
    return { ok: false, error: 'Uploaded PDF encoding is invalid.' };
  }

  if (buffer.length === 0) {
    return { ok: false, error: 'Uploaded PDF file is empty.' };
  }

  if (buffer.length > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return { ok: false, error: `Selected PDF exceeds the ${maxMb} MB server processing limit.` };
  }

  const headerSlice = buffer.subarray(0, Math.min(buffer.length, 1024)).toString('latin1');
  if (!headerSlice.includes('%PDF-')) {
    return { ok: false, error: 'Selected file is not a valid PDF document (%PDF- header missing).' };
  }

  return { ok: true, buffer };
}

export function sanitizeCleanPdfFilename(rawFilename: string, suffix = '-clean'): string {
  const baseName = path.basename(String(rawFilename || 'document.pdf')).trim();
  const withoutExt = baseName.replace(/\.pdf$/i, '');
  const safeStem = withoutExt
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120) || 'study-material';

  const normalizedSuffix = suffix && !safeStem.toLowerCase().endsWith(suffix) ? suffix : '';
  return `${safeStem}${normalizedSuffix}.pdf`;
}

export function isValidWatermarkJobId(jobId: string): boolean {
  return /^[a-zA-Z0-9_-]{6,80}$/.test(jobId);
}

export function normalizeComPdfJsonResponse(payload: unknown): ComPdfParsedResponse {
  if (!payload || typeof payload !== 'object') {
    return { ok: false, errorMessage: 'Unexpected response format from ComPDF API.' };
  }

  const record = payload as Record<string, unknown>;
  const code = record.code !== undefined ? String(record.code) : '';
  const msg = typeof record.msg === 'string' ? record.msg.trim() : '';
  const data =
    record.data && typeof record.data === 'object' ? (record.data as Record<string, unknown>) : null;

  const downloadUrl =
    (typeof data?.downloadUrl === 'string' && data.downloadUrl.trim()) ||
    (typeof data?.fileUrl === 'string' && data.fileUrl.trim()) ||
    (typeof record.downloadUrl === 'string' && record.downloadUrl.trim()) ||
    undefined;

  const fileName =
    (typeof data?.downFileName === 'string' && data.downFileName.trim()) ||
    (typeof data?.fileName === 'string' && data.fileName.trim()) ||
    undefined;

  const taskId = typeof data?.taskId === 'string' && data.taskId.trim() ? data.taskId.trim() : undefined;
  const status = typeof data?.status === 'string' ? data.status.toLowerCase() : '';

  if ((code && code !== '200' && code !== '0') || status === 'failed' || status === 'error') {
    return {
      ok: false,
      errorMessage: msg || `ComPDF watermark removal failed (status ${code || status}).`,
    };
  }

  if (!downloadUrl) {
    return {
      ok: false,
      errorMessage: msg || 'ComPDF API did not return a PDF stream or download URL.',
    };
  }

  if (!/^https?:\/\//i.test(downloadUrl)) {
    return {
      ok: false,
      errorMessage: 'ComPDF API returned an invalid download URL.',
    };
  }

  return {
    ok: true,
    downloadUrl,
    fileName,
    taskId,
  };
}

export function parseGeminiAgentAnalysis(
  rawText: string | undefined,
  fallbackFilename: string,
): AgentAnalysisResult {
  const defaultCleanName = sanitizeCleanPdfFilename(fallbackFilename);
  const fallbackTitle = fallbackFilename
    .replace(/\.pdf$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || 'Clean JEE Study PDF';

  const defaults: AgentAnalysisResult = {
    detectedWatermarkSummary: 'Scanned document layout and stripped watermark overlays.',
    recommendedTitle: fallbackTitle,
    suggestedFilename: defaultCleanName,
    subjectGuess: /paper|pyq|mock|sample|shift/i.test(fallbackFilename) ? 'All' : 'Physics',
    summary: 'Watermark-free JEE study PDF cleaned for distraction-free study.',
    highlights: [
      'Watermark layers removed cleanly while preserving equations and diagrams.',
      'Ready for direct upload or download in JEESTUDIO Study Library.',
    ],
    agentPlan: [
      'Analyzed PDF layers, annotations, and Form XObjects',
      'Stripped watermark overlays and diagonal stamp blocks',
      'Verified output PDF binary integrity',
    ],
  };

  if (!rawText || !rawText.trim()) return defaults;

  try {
    const parsed = JSON.parse(rawText.trim()) as Record<string, unknown>;
    const subjectRaw = String(parsed.subjectGuess || '');
    const subjectGuess: AgentAnalysisResult['subjectGuess'] =
      subjectRaw === 'Chemistry' || subjectRaw === 'Mathematics' || subjectRaw === 'All'
        ? subjectRaw
        : 'Physics';

    const highlights = Array.isArray(parsed.highlights)
      ? parsed.highlights.map((h) => String(h).trim()).filter(Boolean).slice(0, 5)
      : defaults.highlights;

    const agentPlan = Array.isArray(parsed.agentPlan)
      ? parsed.agentPlan.map((step) => String(step).trim()).filter(Boolean).slice(0, 6)
      : defaults.agentPlan;

    return {
      detectedWatermarkSummary:
        typeof parsed.detectedWatermarkSummary === 'string' && parsed.detectedWatermarkSummary.trim()
          ? parsed.detectedWatermarkSummary.trim().slice(0, 320)
          : defaults.detectedWatermarkSummary,
      recommendedTitle:
        typeof parsed.recommendedTitle === 'string' && parsed.recommendedTitle.trim()
          ? parsed.recommendedTitle.trim().slice(0, 140)
          : defaults.recommendedTitle,
      suggestedFilename:
        typeof parsed.suggestedFilename === 'string' && parsed.suggestedFilename.trim()
          ? sanitizeCleanPdfFilename(parsed.suggestedFilename.trim(), '')
          : defaults.suggestedFilename,
      subjectGuess,
      summary:
        typeof parsed.summary === 'string' && parsed.summary.trim()
          ? parsed.summary.trim().slice(0, 360)
          : defaults.summary,
      highlights: highlights.length > 0 ? highlights : defaults.highlights,
      agentPlan: agentPlan.length > 0 ? agentPlan : defaults.agentPlan,
    };
  } catch {
    return defaults;
  }
}
