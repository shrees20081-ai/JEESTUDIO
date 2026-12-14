import path from 'node:path';
import { unzipSync, type UnzipFileInfo } from 'fflate';
import type { AutofillMaterialMetadata } from './materialAutofillCore.ts';

export const MAX_ZIP_UPLOAD_BYTES = 200 * 1024 * 1024; // 200 MB ZIP upload cap
export const MAX_BULK_PDF_BYTES = 10 * 1024 * 1024; // 10 MB per extracted PDF (matches catalog cap)
export const MAX_BULK_ITEMS_PER_ZIP = 100;
export const MAX_TOTAL_EXTRACTED_BYTES = 300 * 1024 * 1024; // 300 MB uncompressed total cap

export type BulkUploadItemStatus = 'queued' | 'processing' | 'ready' | 'published' | 'failed';
export type BulkUploadBatchStatus =
  | 'queued'
  | 'processing'
  | 'completed'
  | 'completed_with_errors';

export type BulkItemSourceType = 'zip' | 'url';
export type BulkBatchType = 'zip' | 'urls';
export type BulkUrlStorageMode = 'link-only' | 'attach-if-under-10mb';

export interface BulkUploadItem {
  itemId: string;
  sourceType?: BulkItemSourceType;
  sourceUrl?: string;
  titleHint?: string;
  originalFilename: string;
  folderHint: string;
  sizeBytes: number;
  status: BulkUploadItemStatus;
  totalPages?: number;
  providerUsed?: 'gemini' | 'groq' | 'google-ai-studio' | 'openrouter';
  geminiKeyLabel?: string;
  groqKeyLabel?: string;
  fallbackUsed?: boolean;
  metadata?: AutofillMaterialMetadata;
  publishedMaterialId?: string;
  publishedSlug?: string;
  error?: string;
  startedAtMs?: number;
  completedAtMs?: number;
}

export interface BulkSkippedEntry {
  name: string;
  reason: string;
}

export interface BulkUploadBatch {
  batchId: string;
  batchType?: BulkBatchType;
  storageMode?: BulkUrlStorageMode;
  zipFilename: string;
  zipSizeBytes: number;
  autoPublish: boolean;
  defaultTag: string;
  dateUploaded: string;
  status: BulkUploadBatchStatus;
  totalFiles: number;
  queuedCount: number;
  processingCount: number;
  readyCount: number;
  publishedCount: number;
  failedCount: number;
  skippedEntries: BulkSkippedEntry[];
  items: BulkUploadItem[];
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ExtractedZipPdf {
  originalFilename: string;
  folderHint: string;
  buffer: Buffer;
}

export function isValidBatchId(raw: string): boolean {
  return /^[a-zA-Z0-9_-]{4,80}$/.test(raw);
}

export function isValidBulkItemId(raw: string): boolean {
  return /^[a-zA-Z0-9_-]{4,80}$/.test(raw);
}

export function sanitizeZipFilename(rawFilename: string): string {
  const base = path.posix.basename(String(rawFilename || 'bulk-upload.zip').replace(/\\/g, '/'));
  const cleaned = base.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 140);
  if (!cleaned) return 'bulk-upload.zip';
  return cleaned.toLowerCase().endsWith('.zip') ? cleaned : `${cleaned}.zip`;
}

export function sanitizePdfEntryFilename(rawName: string): string {
  const base = path.posix.basename(String(rawName || 'study-material.pdf').replace(/\\/g, '/'));
  const withoutExt = base.replace(/\.pdf$/i, '');
  const safeStem =
    withoutExt
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 120) || 'study-material';
  return `${safeStem}.pdf`;
}

export function extractFolderHint(entryName: string): string {
  const normalized = entryName.replace(/\\/g, '/').replace(/^\/+/, '');
  const parts = normalized.split('/').filter(Boolean);
  if (parts.length <= 1) return '';
  return parts
    .slice(0, -1)
    .filter((segment) => segment !== '.' && segment !== '..' && segment !== '__MACOSX')
    .join(' / ')
    .slice(0, 120);
}

export function shouldAcceptZipPdfEntry(
  entryName: string,
  uncompressedSize: number,
): {
  accept: boolean;
  cleanFilename: string;
  folderHint: string;
  skipReason?: string;
} {
  const normalized = String(entryName || '').replace(/\\/g, '/');
  if (!normalized || normalized.endsWith('/')) {
    return { accept: false, cleanFilename: '', folderHint: '', skipReason: 'Directory entry' };
  }

  const segments = normalized.split('/').filter(Boolean);
  const baseName = segments[segments.length - 1] || '';

  if (
    segments.some((s) => s === '__MACOSX' || s === '..') ||
    baseName.startsWith('._') ||
    baseName.startsWith('.')
  ) {
    return {
      accept: false,
      cleanFilename: baseName,
      folderHint: '',
      skipReason: 'System metadata file',
    };
  }

  if (!baseName.toLowerCase().endsWith('.pdf')) {
    return {
      accept: false,
      cleanFilename: baseName,
      folderHint: extractFolderHint(normalized),
      skipReason: 'Not a PDF file',
    };
  }

  if (!Number.isFinite(uncompressedSize) || uncompressedSize <= 0) {
    return {
      accept: false,
      cleanFilename: sanitizePdfEntryFilename(baseName),
      folderHint: extractFolderHint(normalized),
      skipReason: 'Empty PDF file (0 bytes)',
    };
  }

  if (uncompressedSize > MAX_BULK_PDF_BYTES) {
    return {
      accept: false,
      cleanFilename: sanitizePdfEntryFilename(baseName),
      folderHint: extractFolderHint(normalized),
      skipReason: 'Exceeds 10 MB per-PDF limit',
    };
  }

  return {
    accept: true,
    cleanFilename: sanitizePdfEntryFilename(baseName),
    folderHint: extractFolderHint(normalized),
  };
}

export function extractPdfsFromZipBuffer(zipBuffer: Buffer): {
  pdfs: ExtractedZipPdf[];
  skipped: BulkSkippedEntry[];
} {
  if (!zipBuffer || zipBuffer.length === 0) {
    throw new Error('Uploaded ZIP archive is empty.');
  }
  if (zipBuffer.length > MAX_ZIP_UPLOAD_BYTES) {
    throw new Error('Uploaded ZIP exceeds the 200 MB limit.');
  }

  const skipped: BulkSkippedEntry[] = [];
  const acceptedMeta = new Map<string, { cleanFilename: string; folderHint: string }>();
  let totalPlannedBytes = 0;

  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(new Uint8Array(zipBuffer), {
      filter: (file: UnzipFileInfo) => {
        const decision = shouldAcceptZipPdfEntry(file.name, file.originalSize);
        if (!decision.accept) {
          if (decision.skipReason && decision.skipReason !== 'Directory entry' && decision.skipReason !== 'System metadata file') {
            skipped.push({
              name: decision.cleanFilename || file.name,
              reason: decision.skipReason,
            });
          }
          return false;
        }

        if (acceptedMeta.size >= MAX_BULK_ITEMS_PER_ZIP) {
          skipped.push({
            name: decision.cleanFilename,
            reason: `Exceeds ${MAX_BULK_ITEMS_PER_ZIP} PDFs per ZIP limit`,
          });
          return false;
        }

        if (totalPlannedBytes + file.originalSize > MAX_TOTAL_EXTRACTED_BYTES) {
          skipped.push({
            name: decision.cleanFilename,
            reason: 'Exceeds 300 MB total uncompressed archive limit',
          });
          return false;
        }

        totalPlannedBytes += file.originalSize;
        acceptedMeta.set(file.name, {
          cleanFilename: decision.cleanFilename,
          folderHint: decision.folderHint,
        });
        return true;
      },
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Invalid ZIP structure';
    throw new Error(`Unable to read ZIP archive: ${detail}`);
  }

  const pdfs: ExtractedZipPdf[] = [];
  for (const [rawEntryName, bytes] of Object.entries(entries)) {
    const meta = acceptedMeta.get(rawEntryName);
    if (!meta) continue;
    const buf = Buffer.from(bytes);
    if (buf.length === 0 || buf.length > MAX_BULK_PDF_BYTES) {
      skipped.push({
        name: meta.cleanFilename,
        reason: buf.length === 0 ? 'Empty PDF file' : 'Exceeds 10 MB per-PDF limit',
      });
      continue;
    }

    const header = buf.subarray(0, Math.min(buf.length, 1024)).toString('latin1');
    if (!header.includes('%PDF-')) {
      skipped.push({
        name: meta.cleanFilename,
        reason: 'Invalid PDF file (%PDF- header missing)',
      });
      continue;
    }

    pdfs.push({
      originalFilename: meta.cleanFilename,
      folderHint: meta.folderHint,
      buffer: buf,
    });
  }

  return { pdfs, skipped };
}

export function computeBatchCounts(items: BulkUploadItem[]): {
  totalFiles: number;
  queuedCount: number;
  processingCount: number;
  readyCount: number;
  publishedCount: number;
  failedCount: number;
  status: BulkUploadBatchStatus;
} {
  let queuedCount = 0;
  let processingCount = 0;
  let readyCount = 0;
  let publishedCount = 0;
  let failedCount = 0;

  for (const item of items) {
    if (item.status === 'queued') queuedCount++;
    else if (item.status === 'processing') processingCount++;
    else if (item.status === 'ready') readyCount++;
    else if (item.status === 'published') publishedCount++;
    else if (item.status === 'failed') failedCount++;
  }

  let status: BulkUploadBatchStatus = 'completed';
  if (processingCount > 0) {
    status = 'processing';
  } else if (queuedCount > 0) {
    status = publishedCount > 0 || readyCount > 0 || failedCount > 0 ? 'processing' : 'queued';
  } else if (failedCount > 0) {
    status = 'completed_with_errors';
  }

  return {
    totalFiles: items.length,
    queuedCount,
    processingCount,
    readyCount,
    publishedCount,
    failedCount,
    status,
  };
}

export function recomputeBatchSummary(batch: BulkUploadBatch, nowMs = Date.now()): BulkUploadBatch {
  const counts = computeBatchCounts(batch.items);
  return {
    ...batch,
    ...counts,
    updatedAtMs: nowMs,
  };
}

export function recoverInterruptedBatches(
  batches: BulkUploadBatch[],
  nowMs = Date.now(),
): { batches: BulkUploadBatch[]; recoveredCount: number } {
  let recoveredCount = 0;
  const updated = batches.map((batch) => {
    let changed = false;
    const items = batch.items.map((item) => {
      if (item.status === 'processing') {
        changed = true;
        recoveredCount++;
        return {
          ...item,
          status: 'queued' as const,
          error: undefined,
        };
      }
      return item;
    });
    if (!changed) return batch;
    return recomputeBatchSummary({ ...batch, items }, nowMs);
  });

  return { batches: updated, recoveredCount };
}

export function applyDefaultTagOverride(
  metadata: AutofillMaterialMetadata,
  defaultTag: string,
): AutofillMaterialMetadata {
  const trimmed = defaultTag.trim();
  if (
    trimmed === 'JEE' ||
    trimmed === 'JEE Main' ||
    trimmed === 'JEE Advanced' ||
    trimmed === 'Both'
  ) {
    return {
      ...metadata,
      tag: trimmed,
    };
  }
  return metadata;
}
