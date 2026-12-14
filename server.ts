import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import compression from 'compression';
import multer from 'multer';
import {
  createAdminSessionToken,
  getConfiguredAdminUsername,
  hashPasswordWithScrypt,
  isValidHttpUrl,
  isValidMaterialId,
  normalizeAdminUsername,
  slugifyMaterialId,
  type StoredAdminCredential,
  verifyAdminSessionToken,
  verifyPlaintextConstantTime,
  verifyScryptPassword,
} from './server/adminAuthCore.ts';
import {
  type AgentAnalysisResult,
  isValidWatermarkJobId,
  MAX_WATERMARK_PDF_BYTES,
  normalizeComPdfJsonResponse,
  parseGeminiAgentAnalysis,
  sanitizeCleanPdfFilename,
  validatePdfBase64Payload,
} from './server/watermarkAgentCore.ts';
import {
  removePdfWatermarksProgrammatically,
} from './server/pdfWatermarkCleaner.ts';
import {
  type AutofillMaterialMetadata,
  extractJsonObjectFromText,
  normalizeAutofillResponse,
} from './server/materialAutofillCore.ts';
import {
  type BatchRefillJobState,
  type BatchRefillScope,
  createIdleBatchRefillJob,
  mergeRefilledMaterialMetadata,
  selectAdminMaterialsForRefill,
} from './server/materialBatchRefillCore.ts';
import {
  applyDefaultTagOverride,
  type BulkUploadBatch,
  type BulkUploadItem,
  type BulkUrlStorageMode,
  extractPdfsFromZipBuffer,
  isValidBatchId,
  isValidBulkItemId,
  MAX_BULK_PDF_BYTES,
  MAX_ZIP_UPLOAD_BYTES,
  recomputeBatchSummary,
  recoverInterruptedBatches,
  sanitizeZipFilename,
} from './server/bulkUploadCore.ts';
import {
  fetchPublicPdfFromUrl,
  parseBulkPdfUrlList,
} from './server/publicPdfFetcher.ts';
import {
  SqliteStudentStore,
  stripStudentSecrets,
  type StoredAuthProvider,
  type StoredStudentClass,
} from './server/sqliteStore.ts';
import {
  createStudentSessionToken,
  isValidStudentEmail,
  isValidStudentMobile,
  verifyStudentSessionToken,
} from './server/studentSessionCore.ts';
import { isAllowedCorsOrigin } from './server/corsOriginCore.ts';
import {
  buildBloggerThemeXml,
  buildBlogspotEmbedJs,
  extractBuiltAssetEntries,
  sanitizeEmbedOrigin,
} from './server/blogspotBuilder.ts';
import { SupabaseBackendStore } from './server/supabaseStore.ts';
import {
  activateGeminiKey,
  addManagedGeminiKeys,
  classifyGeminiFailure,
  createEmptyGeminiStore,
  decryptGeminiApiKey,
  deleteGeminiKey,
  extractEnvGeminiKeys,
  GEMINI_MODEL_OPTIONS,
  type GeminiKeyStoreData,
  isValidGeminiModelId,
  moveGeminiKeyPriority,
  normalizeGeminiStoreStates,
  parseBatchGeminiKeysInput,
  recordGeminiKeyFailureAndRotate,
  recordGeminiKeySuccess,
  selectCandidateGeminiKeys,
  toggleGeminiKeyEnabled,
  toSanitizedGeminiKeys,
} from './server/geminiKeyPoolCore.ts';
import {
  runGeminiAutofillWithFallback,
  slicePdfForGemini,
  testGeminiApiKeyLive,
} from './server/geminiAutofillClient.ts';
import { CURATED_STUDY_POSTS, JEE_MATERIALS } from './src/data/jeeMaterialsData.ts';
import { PYQ_SESSION_PAGES } from './src/data/pyqSessionPages.ts';
import type { StudyMaterial } from './src/types.ts';
import {
  buildDynamicRobotsTxt,
  buildDynamicSitemapXml,
  injectMaterialPageSeoHtml,
  injectStaticPageSeoHtml,
  type SitemapMaterialEntry,
} from './server/materialPageSeo.ts';
import { buildBloggerAtomImportXml } from './server/bloggerSeoExport.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, '.data');
const PDF_DIR = path.resolve(DATA_DIR, 'pdfs');
const CLEANED_PDF_DIR = path.resolve(DATA_DIR, 'cleaned-pdfs');
const BULK_DIR = path.resolve(DATA_DIR, 'bulk-uploads');
const BULK_TMP_DIR = path.resolve(DATA_DIR, 'tmp-uploads');
const AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');
const MATERIALS_FILE = path.resolve(DATA_DIR, 'materials.json');
const DELETED_MATERIALS_FILE = path.resolve(DATA_DIR, 'deleted-materials.json');
const STUDENTS_FILE = path.resolve(DATA_DIR, 'students.json');
const SQLITE_DB_FILE = path.resolve(DATA_DIR, 'jeestudio.sqlite3');
const BULK_JOBS_FILE = path.resolve(DATA_DIR, 'bulk-jobs.json');
const GEMINI_KEYS_FILE = path.resolve(DATA_DIR, 'gemini-keys.json');
const GEMINI_MASTER_KEY_FILE = path.resolve(DATA_DIR, '.gemini-master-key');
const REFILL_JOB_FILE = path.resolve(DATA_DIR, 'refill-job.json');
const COMPDF_DEL_WATERMARK_URL = 'https://api-server.compdf.com/server/v2/process/pdf/delWatermark';
const supabaseStore = new SupabaseBackendStore(process.env);

const SESSION_SIGNING_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface ServerMaterialRecord {
  materialId: string;
  slug: string;
  title: string;
  tag: string;
  materialType: 'JEE Books' | 'Previous Year Papers' | 'Sample Papers' | 'Notes' | 'Formula Cards';
  subject: 'Physics' | 'Chemistry' | 'Mathematics' | 'All';
  examTrack: 'JEE Main' | 'JEE Advanced' | 'Both';
  description: string;
  highlights: string[];
  chapterRows: { volume: string; chapters: string }[];
  seoTitle?: string;
  seoDescription?: string;
  dateUploaded: string;
  externalUrl?: string;
  hasAttachedPdf: boolean;
  pdfFileSizeBytes: number;
  pageCount: number;
  fileSizeLabel: string;
  filename: string;
  createdAtMs: number;
  updatedAtMs: number;
}

function ensureDataDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(PDF_DIR, { recursive: true });
  fs.mkdirSync(CLEANED_PDF_DIR, { recursive: true });
  fs.mkdirSync(BULK_DIR, { recursive: true });
  fs.mkdirSync(BULK_TMP_DIR, { recursive: true });
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonFile(filePath: string, data: unknown): void {
  ensureDataDirs();
  const tmpPath = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function resolveBulkBatchDir(batchId: string): string | null {
  if (!isValidBatchId(batchId)) return null;
  const resolved = path.resolve(BULK_DIR, batchId);
  if (!resolved.startsWith(BULK_DIR + path.sep)) return null;
  return resolved;
}

function resolveBulkItemPdfPath(batchId: string, itemId: string): string | null {
  if (!isValidBatchId(batchId) || !isValidBulkItemId(itemId)) return null;
  const batchDir = resolveBulkBatchDir(batchId);
  if (!batchDir) return null;
  const resolved = path.resolve(batchDir, `${itemId}.pdf`);
  if (!resolved.startsWith(batchDir + path.sep)) return null;
  return resolved;
}

function readBulkBatches(): BulkUploadBatch[] {
  const list = readJsonFile<BulkUploadBatch[]>(BULK_JOBS_FILE, []);
  return Array.isArray(list) ? list : [];
}

function writeBulkBatches(batches: BulkUploadBatch[]): void {
  const active = batches.filter((b) => b.queuedCount > 0 || b.processingCount > 0);
  const inactive = batches.filter((b) => b.queuedCount === 0 && b.processingCount === 0);
  const keptInactiveSlots = Math.max(0, 30 - active.length);
  const pruned = [...active, ...inactive.slice(0, keptInactiveSlots)].sort(
    (a, b) => b.createdAtMs - a.createdAtMs,
  );
  writeJsonFile(BULK_JOBS_FILE, pruned);
}

function readStoredAdminCredential(): StoredAdminCredential | null {
  const parsed = readJsonFile<StoredAdminCredential | null>(AUTH_FILE, null);
  if (!parsed || !parsed.username || !parsed.saltHex || !parsed.hashHex) return null;
  return parsed;
}

function hasEnvAdminPassword(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length > 0);
}

function isSetupRequired(): boolean {
  if (hasEnvAdminPassword()) return false;
  return !readStoredAdminCredential();
}

function resolvePdfPath(materialId: string): string | null {
  if (!isValidMaterialId(materialId)) return null;
  const resolved = path.resolve(PDF_DIR, `${materialId}.pdf`);
  if (!resolved.startsWith(PDF_DIR + path.sep)) return null;
  return resolved;
}

interface StoredWatermarkJob {
  jobId: string;
  originalFilename: string;
  cleanFilename: string;
  originalBytes: number;
  cleanedBytes: number;
  engineUsed?: 'code' | 'compdf';
  statsSummary?: string;
  sourceMaterialId?: string;
  analysis: AgentAnalysisResult;
  downloadUrl: string;
  createdAtMs: number;
}

function resolveCleanedPdfPaths(jobId: string): { pdfPath: string; metaPath: string } | null {
  if (!isValidWatermarkJobId(jobId)) return null;
  const pdfPath = path.resolve(CLEANED_PDF_DIR, `${jobId}.pdf`);
  const metaPath = path.resolve(CLEANED_PDF_DIR, `${jobId}.json`);
  if (
    !pdfPath.startsWith(CLEANED_PDF_DIR + path.sep) ||
    !metaPath.startsWith(CLEANED_PDF_DIR + path.sep)
  ) {
    return null;
  }
  return { pdfPath, metaPath };
}

function getGeminiKeyStoreSecret(): string {
  const fromEnv =
    process.env.GEMINI_KEY_STORE_SECRET?.trim() ||
    process.env.GROQ_KEY_STORE_SECRET?.trim() ||
    process.env.SESSION_SECRET?.trim();
  if (fromEnv) return fromEnv;

  ensureDataDirs();
  try {
    if (fs.existsSync(GEMINI_MASTER_KEY_FILE)) {
      const existing = fs.readFileSync(GEMINI_MASTER_KEY_FILE, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
  } catch {
    // Regenerate below if unreadable
  }
  const generated = crypto.randomBytes(32).toString('hex');
  try {
    fs.writeFileSync(GEMINI_MASTER_KEY_FILE, generated, { encoding: 'utf8', mode: 0o600 });
  } catch {
    // Non-fatal fallback
  }
  return generated;
}

function readGeminiKeyStore(): GeminiKeyStoreData {
  const parsed = readJsonFile<GeminiKeyStoreData | null>(GEMINI_KEYS_FILE, null);
  if (!parsed || !Array.isArray(parsed.keys)) {
    return createEmptyGeminiStore();
  }
  return normalizeGeminiStoreStates(parsed);
}

function writeGeminiKeyStore(store: GeminiKeyStoreData): void {
  writeJsonFile(GEMINI_KEYS_FILE, normalizeGeminiStoreStates(store));
}

async function callOpenRouterAutofill(params: {
  filename: string;
  pdfBuffer: Buffer;
  folderHint?: string;
}): Promise<{ metadata: AutofillMaterialMetadata; totalPages: number }> {
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!openRouterKey) {
    throw new Error('OPENROUTER_API_KEY is not set.');
  }

  const sliced = await slicePdfForGemini(params.pdfBuffer, 20);
  const model = process.env.OPENROUTER_MODEL?.trim() || 'google/gemini-2.5-flash';
  const referer = process.env.APP_URL?.trim() || 'http://localhost:3000';
  const jsonPrompt = [
    `Inspect "${params.filename}" (${sliced.totalPages} pages) and return ONLY raw valid JSON with keys:`,
    'title, tag ("JEE"|"JEE Main"|"JEE Advanced"|"Both"), category ("Notes"|"JEE Books"|"Previous Year Papers"|"Sample Papers"|"Formula Cards"), subject ("Physics"|"Chemistry"|"Mathematics"|"All"), description, highlights (one per line), chapterTable (Volume | List of Chapters per line), seoTitle, seoDescription (<=160 chars).',
    params.folderHint ? `Context hint: "${params.folderHint}"` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const fileResp = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${openRouterKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': referer,
      'X-Title': 'JEESTUDIO Admin',
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: jsonPrompt },
            {
              type: 'file',
              file: {
                filename: params.filename,
                file_data: `data:application/pdf;base64,${sliced.pdfBase64}`,
              },
            },
          ],
        },
      ],
    }),
  });

  if (!fileResp.ok) {
    const errTxt = await fileResp.text().catch(() => '');
    throw new Error(`OpenRouter HTTP ${fileResp.status}: ${errTxt.slice(0, 220)}`);
  }

  const responseData = (await fileResp.json()) as {
    choices?: Array<{ message?: { content?: unknown } }>;
    error?: { message?: string };
  };
  const rawContent = responseData?.choices?.[0]?.message?.content;
  const textOut =
    typeof rawContent === 'string'
      ? rawContent
      : Array.isArray(rawContent)
        ? rawContent
            .map((part) =>
              part && typeof part === 'object' && 'text' in part
                ? String((part as { text?: unknown }).text || '')
                : '',
            )
            .join('\n')
        : '';

  if (!textOut.trim()) {
    throw new Error(responseData?.error?.message || 'OpenRouter returned an empty response.');
  }

  const parsedJson = extractJsonObjectFromText(textOut);
  return {
    metadata: normalizeAutofillResponse(parsedJson, params.filename),
    totalPages: sliced.totalPages,
  };
}

async function runMaterialAutofill(params: {
  pdfBuffer?: Buffer;
  filename: string;
  folderHint?: string;
  existingMaterialHint?: {
    title?: string;
    subject?: string;
    category?: string;
    summary?: string;
  };
}): Promise<{
  metadata: AutofillMaterialMetadata;
  providerUsed: 'gemini' | 'google-ai-studio' | 'openrouter';
  geminiKeyLabel?: string;
  geminiKeyMasked?: string;
  modelUsed?: string;
  fallbackUsed?: boolean;
  fallbackReason?: string;
  totalPages: number;
  sentPages?: number;
}> {
  const geminiSecret = getGeminiKeyStoreSecret();
  const envGeminiKeys = extractEnvGeminiKeys(process.env);
  const geminiResult = await runGeminiAutofillWithFallback({
    getStore: readGeminiKeyStore,
    saveStore: writeGeminiKeyStore,
    secret: geminiSecret,
    envKeys: envGeminiKeys,
    pdfBuffer: params.pdfBuffer,
    filename: params.filename,
    folderHint: params.folderHint,
    existingMaterialHint: params.existingMaterialHint,
    preferredModel: process.env.GEMINI_MODEL?.trim() || undefined,
  });

  if (geminiResult.ok) {
    return {
      metadata: geminiResult.metadata,
      providerUsed: 'gemini',
      geminiKeyLabel: geminiResult.keyLabel,
      geminiKeyMasked: geminiResult.maskedKey,
      modelUsed: geminiResult.modelUsed,
      fallbackUsed: geminiResult.fallbackUsed,
      fallbackReason:
        geminiResult.previousErrors.length > 0
          ? geminiResult.previousErrors.join(' | ')
          : undefined,
      totalPages: geminiResult.totalPages,
      sentPages: geminiResult.sentPages,
    };
  }

  const geminiErrorMsg = geminiResult.error;

  if (process.env.OPENROUTER_API_KEY?.trim() && params.pdfBuffer && params.pdfBuffer.length > 0) {
    try {
      const orRes = await callOpenRouterAutofill({
        filename: params.filename,
        pdfBuffer: params.pdfBuffer,
        folderHint: params.folderHint,
      });
      return {
        metadata: orRes.metadata,
        providerUsed: 'openrouter',
        fallbackUsed: true,
        fallbackReason: geminiErrorMsg,
        totalPages: orRes.totalPages,
      };
    } catch {
      // Fall through to report primary Gemini error
    }
  }

  throw new Error(geminiErrorMsg);
}

// Admin & Student Bearer authentication middlewares follow below.

interface AuthedRequest extends Request {
  adminUsername?: string;
}

function requireAdminAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1];
  const payload = verifyAdminSessionToken(token, SESSION_SIGNING_SECRET);
  if (!payload) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  req.adminUsername = payload.sub;
  next();
}

function deriveExamTrack(tag: string): 'JEE Main' | 'JEE Advanced' | 'Both' {
  const lower = tag.toLowerCase();
  if (lower.includes('advanced') && !lower.includes('main')) return 'JEE Advanced';
  if (lower.includes('main') && !lower.includes('advanced')) return 'JEE Main';
  return 'Both';
}

function formatFileSizeLabel(bytes: number, hasExternal: boolean): string {
  if (bytes > 0) {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  if (hasExternal) return 'External PDF';
  return '0.9 MB';
}

function publishBulkItemToCatalog(params: {
  batch: BulkUploadBatch;
  item: BulkUploadItem;
  pdfBuffer?: Buffer;
  metadata: AutofillMaterialMetadata;
}): ServerMaterialRecord {
  const { batch, item, pdfBuffer, metadata } = params;
  const suffix = `${Date.now().toString(36).slice(-4)}${crypto.randomBytes(2).toString('hex')}`;
  const materialId = `${slugifyMaterialId(metadata.title)}-${suffix}`.slice(0, 80);

  const isUrlItem = item.sourceType === 'url' && Boolean(item.sourceUrl);
  const shouldAttachLocalPdf = Boolean(
    pdfBuffer &&
      pdfBuffer.length > 0 &&
      pdfBuffer.length <= MAX_BULK_PDF_BYTES &&
      (!isUrlItem || batch.storageMode === 'attach-if-under-10mb'),
  );

  let attachedBytes = 0;
  if (shouldAttachLocalPdf && pdfBuffer) {
    const pdfPath = resolvePdfPath(materialId);
    if (!pdfPath) {
      throw new Error('Could not allocate catalog PDF path.');
    }
    ensureDataDirs();
    fs.writeFileSync(pdfPath, pdfBuffer);
    attachedBytes = pdfBuffer.length;
  }

  const nowMs = Date.now();
  const safeFilename =
    item.originalFilename.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 160) ||
    `${slugifyMaterialId(metadata.title)}.pdf`;

  const displayBytes = attachedBytes > 0 ? attachedBytes : item.sizeBytes || pdfBuffer?.length || 0;

  const record: ServerMaterialRecord = {
    materialId,
    slug: materialId,
    title: metadata.title.slice(0, 160),
    tag: metadata.tag.slice(0, 40) || 'JEE',
    materialType: metadata.category,
    subject: metadata.subject,
    examTrack: deriveExamTrack(metadata.tag),
    description: metadata.description.slice(0, 600),
    highlights: (metadata.highlights || []).slice(0, 30),
    chapterRows: (metadata.chapterRows || []).slice(0, 50),
    seoTitle: metadata.seoTitle ? metadata.seoTitle.slice(0, 120) : undefined,
    seoDescription: metadata.seoDescription ? metadata.seoDescription.slice(0, 180) : undefined,
    dateUploaded: batch.dateUploaded || new Date().toISOString().slice(0, 10),
    ...(isUrlItem && item.sourceUrl ? { externalUrl: item.sourceUrl } : {}),
    hasAttachedPdf: attachedBytes > 0,
    pdfFileSizeBytes: attachedBytes,
    pageCount:
      typeof item.totalPages === 'number' && item.totalPages > 0
        ? item.totalPages
        : Math.max(10, metadata.chapterRows.length > 0 ? metadata.chapterRows.length * 14 : 24),
    fileSizeLabel: formatFileSizeLabel(displayBytes, isUrlItem),
    filename: safeFilename,
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
  };

  const existing = readJsonFile<ServerMaterialRecord[]>(MATERIALS_FILE, []);
  writeJsonFile(MATERIALS_FILE, [record, ...existing]);
  void supabaseStore.upsertMaterial(record, shouldAttachLocalPdf ? pdfBuffer : undefined);
  return record;
}

let bulkWorkerRunning = false;
let bulkWorkerNeedsRescan = false;

async function processBulkQueueLoop(): Promise<void> {
  if (bulkWorkerRunning) {
    bulkWorkerNeedsRescan = true;
    return;
  }
  bulkWorkerRunning = true;

  try {
    do {
      bulkWorkerNeedsRescan = false;
      while (true) {
        const batches = readBulkBatches();
        let targetBatchIndex = -1;
        let targetItemIndex = -1;

        // Process oldest queued batch first so batches run cleanly in submission order
        for (let bIdx = batches.length - 1; bIdx >= 0; bIdx--) {
          const iIdx = batches[bIdx].items.findIndex((it) => it.status === 'queued');
          if (iIdx !== -1) {
            targetBatchIndex = bIdx;
            targetItemIndex = iIdx;
            break;
          }
        }

        if (targetBatchIndex === -1 || targetItemIndex === -1) {
          break;
        }

        const batchId = batches[targetBatchIndex].batchId;
        const itemId = batches[targetBatchIndex].items[targetItemIndex].itemId;

        // Mark item as processing
        batches[targetBatchIndex].items[targetItemIndex] = {
          ...batches[targetBatchIndex].items[targetItemIndex],
          status: 'processing',
          startedAtMs: Date.now(),
          error: undefined,
        };
        batches[targetBatchIndex] = recomputeBatchSummary(batches[targetBatchIndex]);
        writeBulkBatches(batches);

        // Execute PDF download (if URL) + AI autofill independently
        let outcomeUpdate: Partial<BulkUploadItem>;
        try {
          const currentBatch = batches[targetBatchIndex];
          const currentItem = currentBatch.items[targetItemIndex];

          let pdfBuffer: Buffer;
          let resolvedFilename = currentItem.originalFilename;
          let resolvedSizeBytes = currentItem.sizeBytes;

          if (currentItem.sourceType === 'url') {
            if (!currentItem.sourceUrl) {
              throw new Error('Missing public PDF link on queued item.');
            }
            const fetched = await fetchPublicPdfFromUrl(currentItem.sourceUrl, {
              titleHint: currentItem.titleHint,
            });
            pdfBuffer = fetched.buffer;
            resolvedFilename = fetched.filename;
            resolvedSizeBytes = fetched.sizeBytes;

            if (
              !currentBatch.autoPublish &&
              currentBatch.storageMode === 'attach-if-under-10mb' &&
              pdfBuffer.length <= MAX_BULK_PDF_BYTES
            ) {
              const cachePath = resolveBulkItemPdfPath(batchId, itemId);
              if (cachePath) {
                fs.mkdirSync(path.dirname(cachePath), { recursive: true });
                fs.writeFileSync(cachePath, pdfBuffer);
              }
            }
          } else {
            const pdfPath = resolveBulkItemPdfPath(batchId, itemId);
            if (!pdfPath || !fs.existsSync(pdfPath)) {
              throw new Error('Queued PDF file was removed from server storage.');
            }
            pdfBuffer = fs.readFileSync(pdfPath);
          }

          const autofillResult = await runMaterialAutofill({
            pdfBuffer,
            filename: resolvedFilename,
            folderHint: currentItem.titleHint || currentItem.folderHint,
          });
          const finalMetadata = applyDefaultTagOverride(
            autofillResult.metadata,
            currentBatch.defaultTag,
          );

          const enrichedItem: BulkUploadItem = {
            ...currentItem,
            originalFilename: resolvedFilename,
            sizeBytes: resolvedSizeBytes,
            totalPages: autofillResult.totalPages,
            providerUsed: autofillResult.providerUsed,
            geminiKeyLabel: autofillResult.geminiKeyLabel,
            fallbackUsed: autofillResult.fallbackUsed,
            metadata: finalMetadata,
            completedAtMs: Date.now(),
          };

          if (currentBatch.autoPublish) {
            const publishedRecord = publishBulkItemToCatalog({
              batch: currentBatch,
              item: enrichedItem,
              pdfBuffer,
              metadata: finalMetadata,
            });
            outcomeUpdate = {
              status: 'published',
              originalFilename: resolvedFilename,
              sizeBytes: resolvedSizeBytes,
              totalPages: autofillResult.totalPages,
              providerUsed: autofillResult.providerUsed,
              geminiKeyLabel: autofillResult.geminiKeyLabel,
              fallbackUsed: autofillResult.fallbackUsed,
              metadata: finalMetadata,
              publishedMaterialId: publishedRecord.materialId,
              publishedSlug: publishedRecord.slug,
              error: undefined,
              completedAtMs: Date.now(),
            };
          } else {
            outcomeUpdate = {
              status: 'ready',
              originalFilename: resolvedFilename,
              sizeBytes: resolvedSizeBytes,
              totalPages: autofillResult.totalPages,
              providerUsed: autofillResult.providerUsed,
              geminiKeyLabel: autofillResult.geminiKeyLabel,
              fallbackUsed: autofillResult.fallbackUsed,
              metadata: finalMetadata,
              error: undefined,
              completedAtMs: Date.now(),
            };
          }
        } catch (err) {
          outcomeUpdate = {
            status: 'failed',
            error: err instanceof Error ? err.message : 'Background AI autofill failed.',
            completedAtMs: Date.now(),
          };
        }

        // Re-read latest batches in case user queued/deleted/modified while AI was running
        const latestBatches = readBulkBatches();
        const freshBatchIdx = latestBatches.findIndex((b) => b.batchId === batchId);
        if (freshBatchIdx !== -1) {
          const freshItemIdx = latestBatches[freshBatchIdx].items.findIndex(
            (it) => it.itemId === itemId,
          );
          if (freshItemIdx !== -1) {
            latestBatches[freshBatchIdx].items[freshItemIdx] = {
              ...latestBatches[freshBatchIdx].items[freshItemIdx],
              ...outcomeUpdate,
            };
            if (latestBatches[freshBatchIdx].batchType === 'urls') {
              latestBatches[freshBatchIdx].zipSizeBytes = latestBatches[
                freshBatchIdx
              ].items.reduce((sum, it) => sum + (it.sizeBytes || 0), 0);
            }
            latestBatches[freshBatchIdx] = recomputeBatchSummary(latestBatches[freshBatchIdx]);
            writeBulkBatches(latestBatches);
          }
        }

        // Brief yield so HTTP requests remain snappy between heavy AI calls
        await new Promise((resolve) => setTimeout(resolve, 150));
      }
    } while (bulkWorkerNeedsRescan);
  } finally {
    bulkWorkerRunning = false;
  }
}

function scheduleBulkWorker(): void {
  setImmediate(() => {
    void processBulkQueueLoop();
  });
}

async function startServer(): Promise<void> {
  ensureDataDirs();

  const studentDb = new SqliteStudentStore(SQLITE_DB_FILE);
  studentDb.migrateFromLegacyJson(STUDENTS_FILE);

  // Recover any bulk AI autofill tasks interrupted by a server restart
  const storedBatches = readBulkBatches();
  if (storedBatches.length > 0) {
    const recovered = recoverInterruptedBatches(storedBatches);
    if (recovered.recoveredCount > 0) {
      writeBulkBatches(recovered.batches);
    }
    if (recovered.batches.some((b) => b.queuedCount > 0)) {
      scheduleBulkWorker();
    }
  }

  let currentRefillJob: BatchRefillJobState = readJsonFile<BatchRefillJobState>(
    REFILL_JOB_FILE,
    createIdleBatchRefillJob(),
  );
  if (currentRefillJob.status === 'running') {
    currentRefillJob = {
      ...currentRefillJob,
      status: currentRefillJob.failed > 0 ? 'completed_with_errors' : 'completed',
      currentMaterialId: undefined,
      currentTitle: undefined,
      completedAtMs: Date.now(),
    };
    writeJsonFile(REFILL_JOB_FILE, currentRefillJob);
  }
  let refillWorkerActive = false;

  const listCombinedAdminMaterials = async (): Promise<ServerMaterialRecord[]> => {
    const localItems = readJsonFile<ServerMaterialRecord[]>(MATERIALS_FILE, []);
    const localDeletedIds = readJsonFile<string[]>(DELETED_MATERIALS_FILE, []);
    const supabaseCatalog = await supabaseStore.listMaterials();
    if (!supabaseCatalog) {
      const deletedSet = new Set(localDeletedIds);
      return localItems.filter((m) => !deletedSet.has(m.materialId));
    }
    const deletedSet = new Set([...localDeletedIds, ...supabaseCatalog.deletedIds]);
    const latestById = new Map<string, ServerMaterialRecord>();
    for (const item of [...supabaseCatalog.materials, ...localItems]) {
      if (deletedSet.has(item.materialId)) continue;
      const prev = latestById.get(item.materialId);
      if (!prev || (item.updatedAtMs || 0) >= (prev.updatedAtMs || 0)) {
        latestById.set(item.materialId, item);
      }
    }
    return Array.from(latestById.values()).sort(
      (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0),
    );
  };

  const resolvePdfForAdminMaterial = async (
    record: ServerMaterialRecord,
  ): Promise<{ pdfBuffer?: Buffer; filename: string }> => {
    let filename = record.filename || `${record.slug || record.materialId}.pdf`;
    const localPath = resolvePdfPath(record.materialId);
    if (localPath && fs.existsSync(localPath)) {
      return { pdfBuffer: fs.readFileSync(localPath), filename };
    }
    if (record.hasAttachedPdf) {
      const remotePdf = await supabaseStore.getMaterialPdf(record.materialId);
      if (remotePdf) {
        return {
          pdfBuffer: remotePdf.buffer,
          filename: remotePdf.filename || filename,
        };
      }
    }
    if (record.externalUrl) {
      const fetched = await fetchPublicPdfFromUrl(record.externalUrl, {
        titleHint: record.title,
      });
      return {
        pdfBuffer: fetched.buffer,
        filename: fetched.filename || filename,
      };
    }
    return { filename };
  };

  const persistRefilledMaterialRecord = (updatedRecord: ServerMaterialRecord): void => {
    const localList = readJsonFile<ServerMaterialRecord[]>(MATERIALS_FILE, []);
    if (localList.some((m) => m.materialId === updatedRecord.materialId)) {
      const nextList = localList.map((m) =>
        m.materialId === updatedRecord.materialId ? updatedRecord : m,
      );
      writeJsonFile(MATERIALS_FILE, nextList);
    } else if (localList.length > 0 || !supabaseStore.isDbConfigured()) {
      writeJsonFile(MATERIALS_FILE, [updatedRecord, ...localList]);
    }
  };

  const startAdminMaterialBatchRefill = async (params: {
    scope: BatchRefillScope;
    materialIds?: string[];
    onlyUpdatedBeforeMs?: number;
  }): Promise<BatchRefillJobState> => {
    if (refillWorkerActive && currentRefillJob.status === 'running') {
      return currentRefillJob;
    }

    const allAdminMaterials = await listCombinedAdminMaterials();
    let targets = selectAdminMaterialsForRefill(
      allAdminMaterials,
      params.scope,
      params.materialIds,
    );
    if (typeof params.onlyUpdatedBeforeMs === 'number') {
      targets = targets.filter((m) => (m.updatedAtMs || 0) < params.onlyUpdatedBeforeMs!);
    }

    const jobId = `refill-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
    if (targets.length === 0) {
      currentRefillJob = {
        jobId,
        status: 'completed',
        scope: params.scope,
        total: 0,
        processed: 0,
        updated: 0,
        skipped: 0,
        failed: 0,
        startedAtMs: Date.now(),
        completedAtMs: Date.now(),
        recentOutcomes: [],
        errors: [],
      };
      writeJsonFile(REFILL_JOB_FILE, currentRefillJob);
      return currentRefillJob;
    }

    currentRefillJob = {
      jobId,
      status: 'running',
      scope: params.scope,
      total: targets.length,
      processed: 0,
      updated: 0,
      skipped: 0,
      failed: 0,
      currentMaterialId: targets[0].materialId,
      currentTitle: targets[0].title,
      currentStage: 'preparing',
      currentStepMessage: `Queued ${targets.length} uploaded material${targets.length === 1 ? '' : 's'} for Gemini AI analysis...`,
      activeItems: [],
      startedAtMs: Date.now(),
      recentOutcomes: [],
      errors: [],
    };
    writeJsonFile(REFILL_JOB_FILE, currentRefillJob);
    refillWorkerActive = true;

    void (async () => {
      let nextIdx = 0;
      const availableKeyCount = selectCandidateGeminiKeys(
        readGeminiKeyStore(),
        getGeminiKeyStoreSecret(),
        extractEnvGeminiKeys(process.env),
      ).length;
      const workerCount = availableKeyCount >= 2 ? 2 : 1;
      const pacingDelayMs = availableKeyCount >= 2 ? 500 : 1800;

      const isTransientRateLimitError = (msg: string): boolean =>
        /\b429\b|rate limit|quota|resource exhausted|503|overloaded|timed out/i.test(msg);

      const updateActiveItemState = (
        materialId: string,
        title: string,
        stage: 'preparing' | 'fetching_pdf' | 'analyzing_ai' | 'retrying_rate_limit' | 'saving',
        message: string,
      ) => {
        const prevActive = currentRefillJob.activeItems || [];
        const existingItem = prevActive.find((item) => item.materialId === materialId);
        const nextActive = [
          ...prevActive.filter((item) => item.materialId !== materialId),
          {
            materialId,
            title,
            stage,
            message,
            startedAtMs: existingItem?.startedAtMs ?? Date.now(),
          },
        ];
        currentRefillJob = {
          ...currentRefillJob,
          currentMaterialId: materialId,
          currentTitle: title,
          currentStage: stage,
          currentStepMessage: message,
          activeItems: nextActive,
        };
      };

      const removeActiveItemState = (materialId: string) => {
        const nextActive = (currentRefillJob.activeItems || []).filter(
          (item) => item.materialId !== materialId,
        );
        currentRefillJob = {
          ...currentRefillJob,
          activeItems: nextActive,
        };
      };

      const runWorker = async () => {
        while (true) {
          const idx = nextIdx++;
          if (idx >= targets.length) break;

          const target = targets[idx];
          updateActiveItemState(
            target.materialId,
            target.title,
            'fetching_pdf',
            `Loading PDF & preparing pages for "${target.title}" (${idx + 1}/${targets.length})...`,
          );

          try {
            const resolved = await resolvePdfForAdminMaterial(target);
            const retryDelaysMs = [7000, 15000, 28000];
            let autofill: Awaited<ReturnType<typeof runMaterialAutofill>> | null = null;
            let lastErr: unknown = null;

            for (let attempt = 0; attempt <= retryDelaysMs.length; attempt++) {
              try {
                updateActiveItemState(
                  target.materialId,
                  target.title,
                  'analyzing_ai',
                  resolved.pdfBuffer
                    ? `Gemini AI is reading "${target.title}" to extract chapters, subject & SEO metadata...`
                    : `Gemini AI is enriching "${target.title}" from existing catalog metadata...`,
                );
                autofill = await runMaterialAutofill({
                  pdfBuffer: resolved.pdfBuffer,
                  filename: resolved.filename,
                  folderHint: target.title,
                  ...(!resolved.pdfBuffer
                    ? {
                        existingMaterialHint: {
                          title: target.title,
                          subject: target.subject,
                          category: target.materialType,
                          summary: target.description,
                        },
                      }
                    : {}),
                });
                break;
              } catch (attemptErr) {
                lastErr = attemptErr;
                const msg = attemptErr instanceof Error ? attemptErr.message : String(attemptErr);
                if (attempt < retryDelaysMs.length && isTransientRateLimitError(msg)) {
                  const waitSeconds = Math.round(retryDelaysMs[attempt] / 1000);
                  updateActiveItemState(
                    target.materialId,
                    target.title,
                    'retrying_rate_limit',
                    `Gemini rate limit reached on "${target.title}" — cooling down ${waitSeconds}s before retry ${attempt + 1}/${retryDelaysMs.length}...`,
                  );
                  await new Promise((resolve) => setTimeout(resolve, retryDelaysMs[attempt]));
                  continue;
                }
                throw attemptErr;
              }
            }

            if (!autofill) {
              throw lastErr instanceof Error ? lastErr : new Error('Gemini AI refill failed.');
            }

            updateActiveItemState(
              target.materialId,
              target.title,
              'saving',
              `Saving updated chapters & SEO metadata for "${autofill.metadata.title || target.title}"...`,
            );

            const merged = mergeRefilledMaterialMetadata(target, autofill.metadata, {
              totalPages: autofill.totalPages,
              nowMs: Date.now(),
            });

            if (supabaseStore.isDbConfigured()) {
              const savedRemote = await supabaseStore.upsertMaterial(merged);
              if (!savedRemote) {
                throw new Error('Failed to save refilled material to Supabase.');
              }
            }
            persistRefilledMaterialRecord(merged);
            removeActiveItemState(target.materialId);

            currentRefillJob = {
              ...currentRefillJob,
              processed: currentRefillJob.processed + 1,
              updated: currentRefillJob.updated + 1,
              currentStepMessage: `Updated "${merged.title}" (${currentRefillJob.processed + 1}/${targets.length})`,
              recentOutcomes: [
                {
                  materialId: merged.materialId,
                  previousTitle: target.title,
                  newTitle: merged.title,
                  subject: merged.subject,
                  materialType: merged.materialType,
                  status: 'updated' as const,
                  modelUsed: autofill.modelUsed,
                  keyLabel: autofill.geminiKeyLabel,
                  sentPages: autofill.sentPages,
                  totalPages: autofill.totalPages,
                  updatedAtMs: merged.updatedAtMs,
                },
                ...currentRefillJob.recentOutcomes,
              ].slice(0, 25),
            };
          } catch (err) {
            const errMsg = err instanceof Error ? err.message : 'Gemini AI refill failed.';
            removeActiveItemState(target.materialId);
            currentRefillJob = {
              ...currentRefillJob,
              processed: currentRefillJob.processed + 1,
              failed: currentRefillJob.failed + 1,
              currentStepMessage: `Issue on "${target.title}": ${errMsg.slice(0, 120)}`,
              recentOutcomes: [
                {
                  materialId: target.materialId,
                  previousTitle: target.title,
                  newTitle: target.title,
                  subject: target.subject,
                  materialType: target.materialType,
                  status: 'failed' as const,
                  error: errMsg,
                  updatedAtMs: Date.now(),
                },
                ...currentRefillJob.recentOutcomes,
              ].slice(0, 25),
              errors: [
                ...currentRefillJob.errors,
                { materialId: target.materialId, title: target.title, error: errMsg },
              ].slice(0, 50),
            };
          }

          writeJsonFile(REFILL_JOB_FILE, currentRefillJob);
          await new Promise((resolve) => setTimeout(resolve, pacingDelayMs));
        }
      };

      try {
        await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
        currentRefillJob = {
          ...currentRefillJob,
          status: currentRefillJob.failed > 0 ? 'completed_with_errors' : 'completed',
          currentMaterialId: undefined,
          currentTitle: undefined,
          currentStage: 'complete',
          currentStepMessage: `Completed: ${currentRefillJob.updated} of ${currentRefillJob.total} updated${
            currentRefillJob.failed > 0 ? `, ${currentRefillJob.failed} failed` : ''
          }.`,
          activeItems: [],
          completedAtMs: Date.now(),
        };
        writeJsonFile(REFILL_JOB_FILE, currentRefillJob);
      } finally {
        refillWorkerActive = false;
      }
    })();

    return currentRefillJob;
  };

  const app = express();
  app.set('trust proxy', 1);
  app.use(compression());

  const applyAllowedCorsHeaders = (req: Request, res: Response): void => {
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
    if (
      origin &&
      isAllowedCorsOrigin(origin, process.env.ALLOWED_CORS_ORIGINS, process.env.APP_URL)
    ) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Max-Age', '86400');
    }
  };

  app.use('/api', (req, res, next) => {
    applyAllowedCorsHeaders(req, res);
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(['/assets', '/src/assets'], (req, res, next) => {
    applyAllowedCorsHeaders(req, res);
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  if (process.env.NODE_ENV !== 'production') {
    const distAssetsDir = path.resolve(__dirname, 'dist', 'assets');
    const distSrcAssetsDir = path.resolve(__dirname, 'dist', 'src', 'assets');
    if (fs.existsSync(distAssetsDir)) {
      app.use(
        '/assets',
        express.static(distAssetsDir, {
          fallthrough: true,
          maxAge: '365d',
          immutable: true,
        }),
      );
    }
    if (fs.existsSync(distSrcAssetsDir)) {
      app.use(
        '/src/assets',
        express.static(distSrcAssetsDir, {
          fallthrough: true,
          maxAge: '7d',
        }),
      );
    }
  }

  let cachedBuiltAssets: { mtimeMs: number; entries: ReturnType<typeof extractBuiltAssetEntries> } | null =
    null;
  const readBuiltAssetsCached = (): ReturnType<typeof extractBuiltAssetEntries> => {
    const builtIndexPath = path.resolve(__dirname, 'dist', 'index.html');
    try {
      const stat = fs.statSync(builtIndexPath);
      if (cachedBuiltAssets && cachedBuiltAssets.mtimeMs === stat.mtimeMs) {
        return cachedBuiltAssets.entries;
      }
      const builtHtml = fs.readFileSync(builtIndexPath, 'utf8');
      const entries = extractBuiltAssetEntries(builtHtml);
      cachedBuiltAssets = { mtimeMs: stat.mtimeMs, entries };
      return entries;
    } catch {
      return { scripts: [], styles: [], preloads: [] };
    }
  };

  const resolvePublicServerOrigin = (req: Request): string => {
    const siteUrl = (process.env.VITE_SITE_URL || '').trim();
    if (siteUrl) {
      try {
        return new URL(siteUrl).origin;
      } catch {
        // Fallback to APP_URL
      }
    }
    const appUrl = (process.env.APP_URL || '').trim();
    if (appUrl && !appUrl.includes('MY_APP_URL')) {
      try {
        return new URL(appUrl).origin;
      } catch {
        // Fallback to Render/request host
      }
    }
    const renderExternalUrl = (process.env.RENDER_EXTERNAL_URL || '').trim();
    if (renderExternalUrl) {
      try {
        return new URL(renderExternalUrl).origin;
      } catch {
        // Fallback to request host
      }
    }
    const forwardedProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
      .split(',')[0]
      .trim();
    const host = String(req.headers['x-forwarded-host'] || req.get('host') || `localhost:${PORT}`)
      .split(',')[0]
      .trim();
    return `${forwardedProto}://${host}`;
  };

  app.get('/api/health', (req, res) => {
    const serverOrigin = resolvePublicServerOrigin(req);
    const assets = readBuiltAssetsCached();
    const supabasePub = supabaseStore.getPublicConfig();
    res.json({
      ok: true,
      mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
      serverOrigin,
      builtAssetsReady: assets.scripts.length > 0,
      scriptCount: assets.scripts.length,
      styleCount: assets.styles.length,
      authProvider: 'supabase',
      supabaseConfigured: supabasePub.supabaseConfigured,
    });
  });

  app.get('/api/public-config', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    res.json(supabaseStore.getPublicConfig());
  });

  app.get('/blogspot-embed.js', (req, res) => {
    const serverOrigin = resolvePublicServerOrigin(req);
    const assets = readBuiltAssetsCached();
    const js = buildBlogspotEmbedJs(serverOrigin, assets, supabaseStore.getPublicConfig());
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=600');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.send(js);
  });

  app.get('/blogspot-theme.xml', (req, res) => {
    const detectedOrigin = resolvePublicServerOrigin(req);
    const requestedOrigin = typeof req.query.origin === 'string' ? req.query.origin : undefined;
    const targetOrigin = sanitizeEmbedOrigin(requestedOrigin, detectedOrigin);
    const xml = buildBloggerThemeXml(targetOrigin);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.query.download === '1') {
      res.setHeader('Content-Disposition', 'attachment; filename="jeestudios-blogspot-theme.xml"');
    }
    res.send(xml);
  });

  const toStudyMaterialFromServerRecord = (rec: ServerMaterialRecord): StudyMaterial => ({
    id: rec.materialId,
    slug: rec.slug || rec.materialId,
    title: rec.title,
    authorOrSource: `JEESTUDIO Verified (${rec.tag || 'Admin'})`,
    materialType: rec.materialType,
    subject: rec.subject,
    examTrack: rec.examTrack,
    editionOrYear: rec.dateUploaded || '2026 Release',
    pageCount: rec.pageCount || 12,
    fileSizeLabel: rec.fileSizeLabel || 'Verified PDF',
    summary: rec.description,
    topics: rec.highlights?.length ? rec.highlights : [rec.title],
    filename: rec.filename || `${rec.slug || rec.materialId}.pdf`,
    externalUrl: rec.externalUrl,
    seoTitle: rec.seoTitle,
    seoDescription: rec.seoDescription,
    previewPages: [
      {
        pageNumber: 1,
        heading: rec.title,
        keyPoints: rec.highlights?.length ? rec.highlights : [rec.description],
        formulas: [],
      },
    ],
  });

  app.get('/robots.txt', (req, res) => {
    const serverOrigin = resolvePublicServerOrigin(req);
    const robots = buildDynamicRobotsTxt(serverOrigin);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
    res.send(robots);
  });

  app.get('/sitemap.xml', async (req, res) => {
    const serverOrigin = resolvePublicServerOrigin(req);
    const localItems = readJsonFile<ServerMaterialRecord[]>(MATERIALS_FILE, []);
    const localDeleted = new Set(readJsonFile<string[]>(DELETED_MATERIALS_FILE, []));
    const supabaseCatalog = await supabaseStore.listMaterials();
    const deletedSet = new Set([
      ...localDeleted,
      ...(supabaseCatalog?.deletedIds || []),
    ]);

    const entries: SitemapMaterialEntry[] = [];
    const seenSlugs = new Set<string>();

    for (const rec of [...(supabaseCatalog?.materials || []), ...localItems]) {
      if (deletedSet.has(rec.materialId)) continue;
      const slug = rec.slug || rec.materialId;
      if (seenSlugs.has(slug)) continue;
      seenSlugs.add(slug);
      entries.push({
        slug,
        updatedAt: rec.updatedAtMs ? new Date(rec.updatedAtMs).toISOString().slice(0, 10) : undefined,
      });
    }

    for (const item of JEE_MATERIALS) {
      if (deletedSet.has(item.id) || seenSlugs.has(item.slug)) continue;
      seenSlugs.add(item.slug);
      entries.push({ slug: item.slug });
    }

    const requestedOrigin = typeof req.query.origin === 'string' ? req.query.origin : undefined;
    const targetOrigin = requestedOrigin
      ? sanitizeEmbedOrigin(requestedOrigin, serverOrigin)
      : serverOrigin;
    const blogspotViewMode = req.query.mode === 'blogspot';

    const xml = buildDynamicSitemapXml(targetOrigin, entries, { blogspotViewMode });
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
    if (req.query.download === '1') {
      res.setHeader('Content-Disposition', 'attachment; filename="sitemap.xml"');
    }
    res.send(xml);
  });

  app.get('/blogger-seo-import.xml', async (req, res) => {
    const requestedOrigin = typeof req.query.origin === 'string' ? req.query.origin : undefined;
    const blogspotOrigin = sanitizeEmbedOrigin(requestedOrigin, 'https://jeestudios.blogspot.com');
    const localItems = readJsonFile<ServerMaterialRecord[]>(MATERIALS_FILE, []);
    const localDeleted = new Set(readJsonFile<string[]>(DELETED_MATERIALS_FILE, []));
    const supabaseCatalog = await supabaseStore.listMaterials();
    const deletedSet = new Set([
      ...localDeleted,
      ...(supabaseCatalog?.deletedIds || []),
    ]);

    const mergedMaterials: StudyMaterial[] = [];
    const seenSlugs = new Set<string>();

    for (const rec of [...(supabaseCatalog?.materials || []), ...localItems]) {
      if (deletedSet.has(rec.materialId)) continue;
      const converted = toStudyMaterialFromServerRecord(rec);
      if (seenSlugs.has(converted.slug)) continue;
      seenSlugs.add(converted.slug);
      mergedMaterials.push(converted);
    }

    for (const item of JEE_MATERIALS) {
      if (deletedSet.has(item.id) || seenSlugs.has(item.slug)) continue;
      seenSlugs.add(item.slug);
      mergedMaterials.push(item);
    }

    const rawBatch = typeof req.query.batch === 'string' ? Number.parseInt(req.query.batch, 10) : NaN;
    const rawBatchSize =
      typeof req.query.batchSize === 'string' ? Number.parseInt(req.query.batchSize, 10) : NaN;
    const includeMaterialsAsPages =
      req.query.includeMaterialsAsPages === '1' || req.query.includeMaterialsAsPages === 'true';

    const xml = buildBloggerAtomImportXml({
      blogspotOrigin,
      materials: mergedMaterials,
      posts: CURATED_STUDY_POSTS,
      batch: Number.isFinite(rawBatch) && rawBatch >= 1 ? rawBatch : undefined,
      batchSize: Number.isFinite(rawBatchSize) && rawBatchSize >= 1 ? rawBatchSize : undefined,
      includeMaterialsAsPages,
    });

    const batchSuffix =
      Number.isFinite(rawBatch) && rawBatch >= 1 ? `-batch-${rawBatch}` : '';
    const pagesSuffix = includeMaterialsAsPages ? '-max-pages' : '';

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="jeestudios-blogger-seo-import${pagesSuffix}${batchSuffix}.xml"`,
    );
    res.send(xml);
  });

  app.use(express.json({ limit: '28mb' }));

  // Admin session & auth status
  app.get('/api/admin/status', (_req, res) => {
    res.json({
      setupRequired: isSetupRequired(),
      envManaged: hasEnvAdminPassword(),
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    if (hasEnvAdminPassword() || readStoredAdminCredential()) {
      res.status(409).json({
        error: 'Admin password has already been configured. Please sign in with your password.',
      });
      return;
    }

    const body = req.body as { username?: unknown; password?: unknown };
    const configuredUsername = getConfiguredAdminUsername(process.env);
    const username = normalizeAdminUsername(String(body?.username || ''));
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!username || username !== configuredUsername) {
      res.status(400).json({ error: 'Invalid administrator credentials.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const { saltHex, hashHex } = hashPasswordWithScrypt(password);
    const record: StoredAdminCredential = {
      username,
      saltHex,
      hashHex,
      claimedAt: new Date().toISOString(),
    };

    try {
      ensureDataDirs();
      fs.writeFileSync(AUTH_FILE, JSON.stringify(record, null, 2), { flag: 'wx', encoding: 'utf8' });
    } catch {
      res.status(409).json({
        error: 'Admin password has already been configured. Please sign in with your password.',
      });
      return;
    }

    const token = createAdminSessionToken(username, SESSION_SIGNING_SECRET);
    res.status(201).json({
      token,
      username,
      envManaged: false,
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const body = req.body as { username?: unknown; password?: unknown };
    const configuredUsername = getConfiguredAdminUsername(process.env);
    const username = normalizeAdminUsername(String(body?.username || ''));
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!username || !password) {
      res.status(400).json({ error: 'Please enter both admin username and password.' });
      return;
    }

    if (isSetupRequired()) {
      res.status(403).json({
        code: 'SETUP_REQUIRED',
        error: 'First-run setup needed: set your Admin password below to activate login.',
      });
      return;
    }

    if (username !== configuredUsername) {
      res.status(401).json({ error: 'Invalid admin username or password.' });
      return;
    }

    const envPassword = process.env.ADMIN_PASSWORD;
    let valid = false;
    if (envPassword && envPassword.length > 0) {
      valid = verifyPlaintextConstantTime(password, envPassword);
    } else {
      const stored = readStoredAdminCredential();
      if (stored && stored.username === username) {
        valid = verifyScryptPassword(password, stored.saltHex, stored.hashHex);
      }
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect admin password. Please try again.' });
      return;
    }

    const token = createAdminSessionToken(username, SESSION_SIGNING_SECRET);
    res.json({
      token,
      username,
      envManaged: hasEnvAdminPassword(),
    });
  });

  app.get('/api/admin/me', requireAdminAuth, (req: AuthedRequest, res) => {
    res.json({
      username: req.adminUsername,
      envManaged: hasEnvAdminPassword(),
    });
  });

  app.post('/api/admin/change-password', requireAdminAuth, (req: AuthedRequest, res) => {
    if (hasEnvAdminPassword()) {
      res.status(400).json({
        error: 'ADMIN_PASSWORD is set via environment secrets and cannot be overwritten from the UI.',
      });
      return;
    }

    const body = req.body as { newPassword?: unknown };
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const username = req.adminUsername || getConfiguredAdminUsername(process.env);
    const { saltHex, hashHex } = hashPasswordWithScrypt(newPassword);
    writeJsonFile(AUTH_FILE, {
      username,
      saltHex,
      hashHex,
      claimedAt: new Date().toISOString(),
    } satisfies StoredAdminCredential);

    res.json({ ok: true });
  });

  // Public Materials Catalog API (Supabase Postgres + local file cache)
  app.get('/api/materials', async (_req, res) => {
    const localItems = readJsonFile<ServerMaterialRecord[]>(MATERIALS_FILE, []);
    const localDeletedIds = readJsonFile<string[]>(DELETED_MATERIALS_FILE, []);
    const supabaseCatalog = await supabaseStore.listMaterials();

    if (!supabaseCatalog) {
      res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
      res.json({ materials: localItems, deletedIds: localDeletedIds });
      return;
    }

    const deletedSet = new Set([...localDeletedIds, ...supabaseCatalog.deletedIds]);
    const latestById = new Map<string, ServerMaterialRecord>();
    for (const item of [...supabaseCatalog.materials, ...localItems]) {
      if (deletedSet.has(item.materialId)) continue;
      const prev = latestById.get(item.materialId);
      if (!prev || (item.updatedAtMs || 0) >= (prev.updatedAtMs || 0)) {
        latestById.set(item.materialId, item);
      }
    }
    const combined = Array.from(latestById.values()).sort(
      (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0),
    );

    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
    res.json({ materials: combined, deletedIds: Array.from(deletedSet) });
  });

  app.get('/api/materials/:id/pdf', async (req, res) => {
    const materialId = String(req.params.id || '');
    const pdfPath = resolvePdfPath(materialId);
    if (pdfPath && fs.existsSync(pdfPath)) {
      const materials = readJsonFile<ServerMaterialRecord[]>(MATERIALS_FILE, []);
      const meta = materials.find((m) => m.materialId === materialId);
      const safeFilename = (meta?.filename || `${materialId}.pdf`).replace(/[^a-zA-Z0-9._-]/g, '-');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
      res.sendFile(pdfPath);
      return;
    }

    const remotePdf = isValidMaterialId(materialId)
      ? await supabaseStore.getMaterialPdf(materialId)
      : null;
    if (!remotePdf) {
      res.status(404).json({ error: 'PDF file not found.' });
      return;
    }

    const safeFilename = remotePdf.filename.replace(/[^a-zA-Z0-9._-]/g, '-') || `${materialId}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    res.send(remotePdf.buffer);
  });

  // Protected Admin Material CRUD
  app.post('/api/admin/materials', requireAdminAuth, async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const title = String(body.title || '').trim().slice(0, 160);
    if (title.length < 2) {
      res.status(400).json({ error: 'Please enter a material title (at least 2 characters).' });
      return;
    }

    const description = String(body.description || '').trim().slice(0, 600);
    if (description.length < 5) {
      res.status(400).json({ error: 'Please write a short description (at least 5 characters).' });
      return;
    }

    const externalUrl = String(body.externalUrl || '').trim().slice(0, 512);
    if (!isValidHttpUrl(externalUrl)) {
      res.status(400).json({ error: 'External download link must start with https:// or http://.' });
      return;
    }

    const validTypes = ['JEE Books', 'Previous Year Papers', 'Sample Papers', 'Notes', 'Formula Cards'];
    const validSubjects = ['Physics', 'Chemistry', 'Mathematics', 'All'];
    const materialType = validTypes.includes(String(body.materialType))
      ? (String(body.materialType) as ServerMaterialRecord['materialType'])
      : 'Notes';
    const subject = validSubjects.includes(String(body.subject))
      ? (String(body.subject) as ServerMaterialRecord['subject'])
      : 'Physics';
    const tag = String(body.tag || 'JEE').trim().slice(0, 40) || 'JEE';
    const dateUploaded =
      String(body.dateUploaded || new Date().toISOString().slice(0, 10)).slice(0, 25);

    const highlights = Array.isArray(body.highlights)
      ? body.highlights.map((h) => String(h).trim().slice(0, 400)).filter(Boolean).slice(0, 30)
      : [];

    const chapterRows = Array.isArray(body.chapterRows)
      ? body.chapterRows
          .map((row) => {
            const r = row as Record<string, unknown>;
            return {
              volume: String(r?.volume || '').trim().slice(0, 120),
              chapters: String(r?.chapters || '').trim().slice(0, 1200),
            };
          })
          .filter((r) => r.volume || r.chapters)
          .slice(0, 50)
      : [];

    const suffix = Date.now().toString(36).slice(-5);
    const materialId = `${slugifyMaterialId(title)}-${suffix}`.slice(0, 80);

    let pdfSizeBytes = 0;
    let hasAttachedPdf = false;
    let attachedPdfBuffer: Buffer | undefined;
    let filename = `${slugifyMaterialId(title)}.pdf`;

    if (typeof body.pdfBase64 === 'string' && body.pdfBase64.length > 0) {
      const validation = validatePdfBase64Payload(body.pdfBase64, 10 * 1024 * 1024);
      if (!validation.ok || !validation.buffer) {
        res.status(400).json({ error: validation.error || 'Attached PDF must be a valid PDF under 10 MB.' });
        return;
      }
      const pdfBuffer = validation.buffer;
      const pdfPath = resolvePdfPath(materialId);
      if (!pdfPath) {
        res.status(400).json({ error: 'Invalid material ID.' });
        return;
      }
      ensureDataDirs();
      fs.writeFileSync(pdfPath, pdfBuffer);
      attachedPdfBuffer = pdfBuffer;
      pdfSizeBytes = pdfBuffer.length;
      hasAttachedPdf = true;
      if (typeof body.pdfFilename === 'string' && body.pdfFilename.trim()) {
        filename = body.pdfFilename.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 160) || filename;
      }
    }

    const parsedPageCount =
      typeof body.pageCount === 'number' && Number.isFinite(body.pageCount) && body.pageCount > 0
        ? Math.min(2000, Math.round(body.pageCount))
        : Math.max(10, chapterRows.length > 0 ? chapterRows.length * 14 : 24);

    const detectedSizeBytes =
      typeof body.detectedSizeBytes === 'number' &&
      Number.isFinite(body.detectedSizeBytes) &&
      body.detectedSizeBytes > 0
        ? Math.round(body.detectedSizeBytes)
        : 0;

    const nowMs = Date.now();
    const record: ServerMaterialRecord = {
      materialId,
      slug: materialId,
      title,
      tag,
      materialType,
      subject,
      examTrack: deriveExamTrack(tag),
      description,
      highlights,
      chapterRows,
      seoTitle: typeof body.seoTitle === 'string' && body.seoTitle.trim()
        ? body.seoTitle.trim().slice(0, 120)
        : undefined,
      seoDescription: typeof body.seoDescription === 'string' && body.seoDescription.trim()
        ? body.seoDescription.trim().slice(0, 180)
        : undefined,
      dateUploaded,
      externalUrl: externalUrl || undefined,
      hasAttachedPdf,
      pdfFileSizeBytes: pdfSizeBytes,
      pageCount: parsedPageCount,
      fileSizeLabel: formatFileSizeLabel(pdfSizeBytes || detectedSizeBytes, Boolean(externalUrl)),
      filename,
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    };

    const existing = readJsonFile<ServerMaterialRecord[]>(MATERIALS_FILE, []);
    writeJsonFile(MATERIALS_FILE, [record, ...existing]);
    await supabaseStore.upsertMaterial(record, attachedPdfBuffer);
    res.status(201).json({ material: record });
  });

  app.put('/api/admin/materials/:id', requireAdminAuth, async (req, res) => {
    const materialId = String(req.params.id || '').trim();
    if (!isValidMaterialId(materialId)) {
      res.status(400).json({ error: 'Invalid material ID.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const title = String(body.title || '').trim().slice(0, 160);
    if (title.length < 2) {
      res.status(400).json({ error: 'Please enter a material title (at least 2 characters).' });
      return;
    }

    const description = String(body.description || '').trim().slice(0, 600);
    if (description.length < 5) {
      res.status(400).json({ error: 'Please write a short description (at least 5 characters).' });
      return;
    }

    const externalUrl = String(body.externalUrl || '').trim().slice(0, 512);
    if (!isValidHttpUrl(externalUrl)) {
      res.status(400).json({ error: 'External download link must start with https:// or http://.' });
      return;
    }

    const existingList = readJsonFile<ServerMaterialRecord[]>(MATERIALS_FILE, []);
    let existingRecord = existingList.find((m) => m.materialId === materialId);

    if (!existingRecord) {
      const supaCatalog = await supabaseStore.listMaterials();
      existingRecord = supaCatalog?.materials.find((m) => m.materialId === materialId);
    }

    if (!existingRecord) {
      const builtin = JEE_MATERIALS.find((m) => m.id === materialId);
      if (!builtin) {
        res.status(404).json({ error: 'Study material not found.' });
        return;
      }
      existingRecord = {
        materialId: builtin.id,
        slug: builtin.slug,
        title: builtin.title,
        tag: builtin.tag || builtin.examTrack,
        materialType: builtin.materialType,
        subject: builtin.subject,
        examTrack: builtin.examTrack,
        description: builtin.summary,
        highlights: builtin.highlights || builtin.topics || [],
        chapterRows: builtin.chapterRows || [],
        seoTitle: builtin.seoTitle,
        seoDescription: builtin.seoDescription,
        dateUploaded: builtin.dateUploaded || new Date().toISOString().slice(0, 10),
        externalUrl: builtin.externalUrl,
        hasAttachedPdf: Boolean(builtin.hasAttachedPdf),
        pdfFileSizeBytes: 0,
        pageCount: builtin.pageCount,
        fileSizeLabel: builtin.fileSizeLabel,
        filename: builtin.filename,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };
    }

    const validTypes = ['JEE Books', 'Previous Year Papers', 'Sample Papers', 'Notes', 'Formula Cards'];
    const validSubjects = ['Physics', 'Chemistry', 'Mathematics', 'All'];
    const materialType = validTypes.includes(String(body.materialType))
      ? (String(body.materialType) as ServerMaterialRecord['materialType'])
      : existingRecord.materialType;
    const subject = validSubjects.includes(String(body.subject))
      ? (String(body.subject) as ServerMaterialRecord['subject'])
      : existingRecord.subject;
    const tag = String(body.tag || existingRecord.tag || 'JEE').trim().slice(0, 40) || 'JEE';
    const dateUploaded =
      String(body.dateUploaded || existingRecord.dateUploaded || new Date().toISOString().slice(0, 10)).slice(
        0,
        25,
      );

    const highlights = Array.isArray(body.highlights)
      ? body.highlights.map((h) => String(h).trim().slice(0, 400)).filter(Boolean).slice(0, 30)
      : existingRecord.highlights;

    const chapterRows = Array.isArray(body.chapterRows)
      ? body.chapterRows
          .map((row) => {
            const r = row as Record<string, unknown>;
            return {
              volume: String(r?.volume || '').trim().slice(0, 120),
              chapters: String(r?.chapters || '').trim().slice(0, 1200),
            };
          })
          .filter((r) => r.volume || r.chapters)
          .slice(0, 50)
      : existingRecord.chapterRows;

    let pdfSizeBytes = existingRecord.pdfFileSizeBytes;
    let hasAttachedPdf = existingRecord.hasAttachedPdf;
    let attachedPdfBuffer: Buffer | undefined;
    let filename = existingRecord.filename || `${slugifyMaterialId(title)}.pdf`;

    if (typeof body.pdfBase64 === 'string' && body.pdfBase64.length > 0) {
      const validation = validatePdfBase64Payload(body.pdfBase64, 10 * 1024 * 1024);
      if (!validation.ok || !validation.buffer) {
        res.status(400).json({ error: validation.error || 'Attached PDF must be a valid PDF under 10 MB.' });
        return;
      }
      const pdfBuffer = validation.buffer;
      const pdfPath = resolvePdfPath(materialId);
      if (!pdfPath) {
        res.status(400).json({ error: 'Invalid material ID.' });
        return;
      }
      ensureDataDirs();
      fs.writeFileSync(pdfPath, pdfBuffer);
      attachedPdfBuffer = pdfBuffer;
      pdfSizeBytes = pdfBuffer.length;
      hasAttachedPdf = true;
      if (typeof body.pdfFilename === 'string' && body.pdfFilename.trim()) {
        filename = body.pdfFilename.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 160) || filename;
      }
    }

    const parsedPageCount =
      typeof body.pageCount === 'number' && Number.isFinite(body.pageCount) && body.pageCount > 0
        ? Math.min(2000, Math.round(body.pageCount))
        : existingRecord.pageCount || Math.max(10, chapterRows.length > 0 ? chapterRows.length * 14 : 24);

    const detectedSizeBytes =
      typeof body.detectedSizeBytes === 'number' &&
      Number.isFinite(body.detectedSizeBytes) &&
      body.detectedSizeBytes > 0
        ? Math.round(body.detectedSizeBytes)
        : 0;

    const updatedRecord: ServerMaterialRecord = {
      ...existingRecord,
      materialId,
      slug: existingRecord.slug || materialId,
      title,
      tag,
      materialType,
      subject,
      examTrack: deriveExamTrack(tag),
      description,
      highlights,
      chapterRows,
      seoTitle:
        typeof body.seoTitle === 'string' && body.seoTitle.trim()
          ? body.seoTitle.trim().slice(0, 120)
          : undefined,
      seoDescription:
        typeof body.seoDescription === 'string' && body.seoDescription.trim()
          ? body.seoDescription.trim().slice(0, 180)
          : undefined,
      dateUploaded,
      externalUrl: externalUrl || undefined,
      hasAttachedPdf,
      pdfFileSizeBytes: pdfSizeBytes,
      pageCount: parsedPageCount,
      fileSizeLabel:
        pdfSizeBytes > 0 || detectedSizeBytes > 0 || (externalUrl && !hasAttachedPdf)
          ? formatFileSizeLabel(pdfSizeBytes || detectedSizeBytes, Boolean(externalUrl))
          : existingRecord.fileSizeLabel,
      filename,
      updatedAtMs: Date.now(),
    };

    const nextList = [updatedRecord, ...existingList.filter((m) => m.materialId !== materialId)];
    writeJsonFile(MATERIALS_FILE, nextList);
    await supabaseStore.upsertMaterial(updatedRecord, attachedPdfBuffer);
    res.json({ material: updatedRecord });
  });

  app.delete('/api/admin/materials/:id', requireAdminAuth, async (req, res) => {
    const materialId = String(req.params.id || '');
    if (!isValidMaterialId(materialId)) {
      res.status(400).json({ error: 'Invalid material ID.' });
      return;
    }

    const existing = readJsonFile<ServerMaterialRecord[]>(MATERIALS_FILE, []);
    const next = existing.filter((m) => m.materialId !== materialId);
    writeJsonFile(MATERIALS_FILE, next);

    const deletedIds = readJsonFile<string[]>(DELETED_MATERIALS_FILE, []);
    if (!deletedIds.includes(materialId)) {
      writeJsonFile(DELETED_MATERIALS_FILE, [...deletedIds, materialId]);
    }

    const pdfPath = resolvePdfPath(materialId);
    if (pdfPath && fs.existsSync(pdfPath)) {
      fs.unlinkSync(pdfPath);
    }

    await supabaseStore.deleteMaterial(materialId);
    res.json({ ok: true, deletedId: materialId });
  });

  // Protected Admin Gemini AI Multi-Key Pool Management
  const buildGeminiPoolPayload = () => {
    const store = readGeminiKeyStore();
    const envKeys = extractEnvGeminiKeys(process.env);
    return {
      keys: toSanitizedGeminiKeys(store, envKeys),
      activeKeyId: store.activeKeyId,
      model: store.model,
      modelOptions: GEMINI_MODEL_OPTIONS,
      envKeyCount: envKeys.length,
    };
  };

  app.get('/api/admin/gemini-keys', requireAdminAuth, (_req, res) => {
    res.json(buildGeminiPoolPayload());
  });

  app.post('/api/admin/gemini-keys', requireAdminAuth, async (req, res) => {
    const body = (req.body || {}) as {
      apiKey?: unknown;
      label?: unknown;
      keysText?: unknown;
      validateLive?: unknown;
    };

    let entries: { label: string; apiKey: string }[] = [];
    let skipped: { input: string; reason: string }[] = [];

    if (typeof body.keysText === 'string' && body.keysText.trim()) {
      const parsed = parseBatchGeminiKeysInput(body.keysText);
      entries = parsed.entries;
      skipped = parsed.skipped;
      if (entries.length === 0) {
        const hint = skipped.length > 0 ? ` (${skipped[0].reason})` : '';
        res.status(400).json({
          error: `No valid Gemini API keys found${hint}. Gemini keys start with "AIza".`,
          skipped,
        });
        return;
      }
    } else {
      const apiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
      const label = typeof body.label === 'string' ? body.label.trim().slice(0, 60) : '';
      if (!apiKey) {
        res.status(400).json({ error: 'Please paste a Gemini API key (starts with AIza).' });
        return;
      }
      entries = [{ label, apiKey }];
    }

    const secret = getGeminiKeyStoreSecret();
    try {
      const current = readGeminiKeyStore();
      const added = addManagedGeminiKeys(current, entries, secret);
      let nextStore = added.store;

      if (body.validateLive === true && added.addedCount > 0) {
        const newlyAdded = nextStore.keys.slice(-added.addedCount);
        for (const rec of newlyAdded) {
          try {
            const plain = decryptGeminiApiKey(rec, secret);
            const live = await testGeminiApiKeyLive(plain, nextStore.model);
            if (live.ok) {
              nextStore = recordGeminiKeySuccess(nextStore, rec.keyId);
            } else {
              const classified = classifyGeminiFailure({
                httpStatus: live.httpStatus,
                errorMessage: live.errorMessage || 'Key verification failed',
              });
              if (classified.shouldRotateKey) {
                nextStore = recordGeminiKeyFailureAndRotate(nextStore, rec.keyId, classified).store;
              }
            }
          } catch {
            // Keep stored key if temporary network error
          }
        }
      }

      writeGeminiKeyStore(nextStore);
      const envKeys = extractEnvGeminiKeys(process.env);
      res.status(201).json({
        addedCount: added.addedCount,
        duplicateCount: added.duplicateCount,
        skipped,
        keys: toSanitizedGeminiKeys(nextStore, envKeys),
        activeKeyId: nextStore.activeKeyId,
        model: nextStore.model,
        modelOptions: GEMINI_MODEL_OPTIONS,
        envKeyCount: envKeys.length,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to save Gemini API key.',
      });
    }
  });

  app.put('/api/admin/gemini-keys/settings', requireAdminAuth, (req, res) => {
    const body = (req.body || {}) as { model?: unknown };
    const model = typeof body.model === 'string' ? body.model.trim() : '';
    if (!isValidGeminiModelId(model)) {
      res.status(400).json({ error: 'Please select or enter a valid Gemini model ID.' });
      return;
    }
    const store = readGeminiKeyStore();
    writeGeminiKeyStore({ ...store, model });
    res.json(buildGeminiPoolPayload());
  });

  app.post('/api/admin/gemini-keys/:keyId/activate', requireAdminAuth, (req, res) => {
    const keyId = String(req.params.keyId || '').trim();
    try {
      const next = activateGeminiKey(readGeminiKeyStore(), keyId);
      writeGeminiKeyStore(next);
      res.json(buildGeminiPoolPayload());
    } catch (err) {
      res.status(404).json({
        error: err instanceof Error ? err.message : 'Gemini API key not found.',
      });
    }
  });

  app.post('/api/admin/gemini-keys/:keyId/toggle', requireAdminAuth, (req, res) => {
    const keyId = String(req.params.keyId || '').trim();
    try {
      const next = toggleGeminiKeyEnabled(readGeminiKeyStore(), keyId);
      writeGeminiKeyStore(next);
      res.json(buildGeminiPoolPayload());
    } catch (err) {
      res.status(404).json({
        error: err instanceof Error ? err.message : 'Gemini API key not found.',
      });
    }
  });

  app.post('/api/admin/gemini-keys/:keyId/move', requireAdminAuth, (req, res) => {
    const keyId = String(req.params.keyId || '').trim();
    const direction = (req.body as { direction?: unknown })?.direction === 'up' ? 'up' : 'down';
    try {
      const next = moveGeminiKeyPriority(readGeminiKeyStore(), keyId, direction);
      writeGeminiKeyStore(next);
      res.json(buildGeminiPoolPayload());
    } catch (err) {
      res.status(404).json({
        error: err instanceof Error ? err.message : 'Gemini API key not found.',
      });
    }
  });

  app.post('/api/admin/gemini-keys/:keyId/test', requireAdminAuth, async (req, res) => {
    const keyId = String(req.params.keyId || '').trim();
    const store = readGeminiKeyStore();
    const record = store.keys.find((k) => k.keyId === keyId);
    if (!record) {
      res.status(404).json({ error: 'Gemini API key not found.' });
      return;
    }

    let plainKey: string;
    try {
      plainKey = decryptGeminiApiKey(record, getGeminiKeyStoreSecret());
    } catch {
      res.status(500).json({ error: 'Unable to decrypt stored Gemini key.' });
      return;
    }

    const live = await testGeminiApiKeyLive(plainKey, store.model);
    if (live.ok) {
      const updated = activateGeminiKey(recordGeminiKeySuccess(store, keyId), keyId);
      writeGeminiKeyStore(updated);
      res.json({
        ok: true,
        message: `Key verified against ${store.model} and set active.`,
        ...buildGeminiPoolPayload(),
      });
      return;
    }

    const classified = classifyGeminiFailure({
      httpStatus: live.httpStatus,
      errorMessage: live.errorMessage || 'Verification failed.',
    });
    const rotated = recordGeminiKeyFailureAndRotate(store, keyId, classified);
    writeGeminiKeyStore(rotated.store);

    res.status(400).json({
      ok: false,
      error: classified.summary,
      ...buildGeminiPoolPayload(),
    });
  });

  app.delete('/api/admin/gemini-keys/:keyId', requireAdminAuth, (req, res) => {
    const keyId = String(req.params.keyId || '').trim();
    const store = readGeminiKeyStore();
    if (!store.keys.some((k) => k.keyId === keyId)) {
      res.status(404).json({ error: 'Gemini API key not found.' });
      return;
    }
    const next = deleteGeminiKey(store, keyId);
    writeGeminiKeyStore(next);
    res.json(buildGeminiPoolPayload());
  });

  // Protected Admin Material Metadata Auto-Fill (Native PDF inlineData -> Gemini 3.5 Flash Lite Multi-Key Pool)
  app.post('/api/admin/materials/autofill', requireAdminAuth, async (req, res) => {
    const body = (req.body || {}) as {
      pdfBase64?: unknown;
      pdfFilename?: unknown;
      externalUrl?: unknown;
      materialId?: unknown;
      titleHint?: unknown;
    };

    const externalUrl = typeof body.externalUrl === 'string' ? body.externalUrl.trim() : '';
    const materialId = typeof body.materialId === 'string' ? body.materialId.trim() : '';
    const titleHint = typeof body.titleHint === 'string' ? body.titleHint.trim().slice(0, 140) : '';

    let pdfBuffer: Buffer | undefined;
    let filename = String(body.pdfFilename || 'study-material.pdf').trim().slice(0, 160);
    let detectedSizeBytes: number | undefined;
    let existingMaterialHint:
      | { title?: string; subject?: string; category?: string; summary?: string }
      | undefined;

    if (typeof body.pdfBase64 === 'string' && body.pdfBase64.trim().length > 0) {
      const validation = validatePdfBase64Payload(body.pdfBase64, 10 * 1024 * 1024);
      if (!validation.ok || !validation.buffer) {
        res.status(400).json({ error: validation.error || 'Please attach a valid PDF (max 10 MB).' });
        return;
      }
      pdfBuffer = validation.buffer;
    } else if (externalUrl) {
      try {
        const fetched = await fetchPublicPdfFromUrl(externalUrl, { titleHint });
        pdfBuffer = fetched.buffer;
        filename = fetched.filename;
        detectedSizeBytes = fetched.sizeBytes;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Unable to download public PDF from the provided link.';
        res.status(400).json({ error: msg });
        return;
      }
    } else if (materialId && isValidMaterialId(materialId)) {
      const localMats = readJsonFile<ServerMaterialRecord[]>(MATERIALS_FILE, []);
      let existingRec = localMats.find((m) => m.materialId === materialId);
      if (!existingRec) {
        const supaCatalog = await supabaseStore.listMaterials();
        existingRec = supaCatalog?.materials.find((m) => m.materialId === materialId);
      }

      const localPath = resolvePdfPath(materialId);
      if (localPath && fs.existsSync(localPath)) {
        pdfBuffer = fs.readFileSync(localPath);
      } else {
        const remotePdf = await supabaseStore.getMaterialPdf(materialId);
        if (remotePdf) {
          pdfBuffer = remotePdf.buffer;
          filename = remotePdf.filename;
        } else if (existingRec?.externalUrl) {
          try {
            const fetched = await fetchPublicPdfFromUrl(existingRec.externalUrl, {
              titleHint: titleHint || existingRec.title,
            });
            pdfBuffer = fetched.buffer;
            filename = fetched.filename;
            detectedSizeBytes = fetched.sizeBytes;
          } catch {
            // Fall back to existing record hint below
          }
        }
      }

      const builtinRec = !existingRec ? JEE_MATERIALS.find((m) => m.id === materialId) : undefined;
      if (existingRec) {
        filename = existingRec.filename || filename;
        if (!pdfBuffer) {
          existingMaterialHint = {
            title: existingRec.title,
            subject: existingRec.subject,
            category: existingRec.materialType,
            summary: existingRec.description,
          };
        }
      } else if (builtinRec) {
        filename = builtinRec.filename || filename;
        if (!pdfBuffer) {
          existingMaterialHint = {
            title: builtinRec.title,
            subject: builtinRec.subject,
            category: builtinRec.materialType,
            summary: builtinRec.summary,
          };
        }
      }

      if (!pdfBuffer && !existingMaterialHint) {
        res.status(404).json({ error: 'Could not find the PDF or material record to analyze.' });
        return;
      }
    } else {
      res.status(400).json({ error: 'Please attach a PDF file or enter a public PDF link to auto-fill.' });
      return;
    }

    try {
      const result = await runMaterialAutofill({
        pdfBuffer,
        filename,
        folderHint: titleHint || undefined,
        existingMaterialHint,
      });
      res.json({
        ...result,
        detectedFilename: filename,
        ...(detectedSizeBytes ? { detectedSizeBytes } : {}),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to analyze PDF with Gemini AI.';
      const status =
        msg.includes('not configured') || msg.includes('Gemini AI Keys') ? 400 : 502;
      res.status(status).json({ error: msg });
    }
  });

  // Protected Admin Batch Gemini AI Refill for Existing Uploaded Catalog Materials
  app.get('/api/admin/materials/refill-all', requireAdminAuth, (_req, res) => {
    res.json({ job: currentRefillJob });
  });

  app.post('/api/admin/materials/refill-all', requireAdminAuth, async (req, res) => {
    const body = (req.body || {}) as {
      scope?: unknown;
      materialIds?: unknown;
    };
    const scope: BatchRefillScope = body.scope === 'incomplete' ? 'incomplete' : 'all';
    const materialIds = Array.isArray(body.materialIds)
      ? body.materialIds
          .map((id) => String(id || '').trim())
          .filter((id) => isValidMaterialId(id))
          .slice(0, 500)
      : undefined;

    try {
      const job = await startAdminMaterialBatchRefill({ scope, materialIds });
      res.status(job.status === 'running' ? 202 : 200).json({ job });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to start batch Gemini AI refill.',
      });
    }
  });

  // Replace attached PDF of an existing uploaded catalog material (e.g. after watermark removal)
  app.post('/api/admin/materials/:id/replace-pdf', requireAdminAuth, (req, res) => {
    const materialId = String(req.params.id || '');
    const pdfPath = resolvePdfPath(materialId);
    if (!pdfPath) {
      res.status(400).json({ error: 'Invalid material ID.' });
      return;
    }

    const existing = readJsonFile<ServerMaterialRecord[]>(MATERIALS_FILE, []);
    const index = existing.findIndex((m) => m.materialId === materialId);
    if (index === -1) {
      res.status(404).json({
        error: 'This built-in catalog item has no editable server record yet. Use "Publish to Library" to upload the clean PDF.',
      });
      return;
    }

    const body = req.body as {
      watermarkJobId?: unknown;
      pdfBase64?: unknown;
      pdfFilename?: unknown;
    };

    let pdfBuffer: Buffer;
    let nextFilename = existing[index].filename;

    if (typeof body.watermarkJobId === 'string' && body.watermarkJobId.trim()) {
      const jobPaths = resolveCleanedPdfPaths(body.watermarkJobId.trim());
      if (!jobPaths || !fs.existsSync(jobPaths.pdfPath)) {
        res.status(404).json({ error: 'Cleaned PDF job was not found.' });
        return;
      }
      pdfBuffer = fs.readFileSync(jobPaths.pdfPath);
      const jobMeta = readJsonFile<StoredWatermarkJob | null>(jobPaths.metaPath, null);
      if (jobMeta?.cleanFilename) {
        nextFilename = sanitizeCleanPdfFilename(jobMeta.cleanFilename, '');
      }
    } else {
      const validation = validatePdfBase64Payload(body.pdfBase64, 10 * 1024 * 1024);
      if (!validation.ok || !validation.buffer) {
        res.status(400).json({ error: validation.error || 'Invalid PDF payload.' });
        return;
      }
      pdfBuffer = validation.buffer;
      if (typeof body.pdfFilename === 'string' && body.pdfFilename.trim()) {
        nextFilename = sanitizeCleanPdfFilename(body.pdfFilename.trim(), '');
      }
    }

    if (pdfBuffer.length === 0 || pdfBuffer.length > 10 * 1024 * 1024) {
      res.status(400).json({ error: 'Catalog attachment PDF must be under 10 MB.' });
      return;
    }

    ensureDataDirs();
    fs.writeFileSync(pdfPath, pdfBuffer);

    const updatedRecord: ServerMaterialRecord = {
      ...existing[index],
      hasAttachedPdf: true,
      pdfFileSizeBytes: pdfBuffer.length,
      fileSizeLabel: formatFileSizeLabel(pdfBuffer.length, Boolean(existing[index].externalUrl)),
      filename: nextFilename,
      updatedAtMs: Date.now(),
    };
    existing[index] = updatedRecord;
    writeJsonFile(MATERIALS_FILE, existing);
    void supabaseStore.upsertMaterial(updatedRecord, pdfBuffer);

    res.json({ material: updatedRecord });
  });

  async function resolveAuthenticatedStudent(
    req: Request,
  ): Promise<{
    uid: string;
    email?: string;
    displayName?: string;
    photoURL?: string;
    provider?: StoredAuthProvider;
    hasPassword?: boolean;
    kind: 'sqlite' | 'supabase';
  } | null> {
    const authHeader = req.headers.authorization || '';
    const tokenMatch = authHeader.match(/^Bearer\s+(.+)$/i);
    const token = tokenMatch?.[1]?.trim();
    if (!token) return null;

    const sqlitePayload = verifyStudentSessionToken(token, SESSION_SIGNING_SECRET);
    if (sqlitePayload) {
      return { uid: sqlitePayload.sub, email: sqlitePayload.email, kind: 'sqlite' };
    }

    const supabaseVerified = await supabaseStore.verifyAccessToken(token);
    if (supabaseVerified) {
      return {
        uid: supabaseVerified.uid,
        email: supabaseVerified.email,
        displayName: supabaseVerified.displayName,
        photoURL: supabaseVerified.photoURL,
        provider: supabaseVerified.provider,
        hasPassword: supabaseVerified.hasPassword,
        kind: 'supabase',
      };
    }

    return null;
  }

  // Manual student sign-up stored directly in .data/jeestudio.sqlite3
  app.post('/api/students/register', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const displayName = String(body.name || body.displayName || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 254);
    const mobileNumber = String(body.mobileNumber || '').trim().slice(0, 20);
    const rawClass = body.studentClass;
    const studentClass: StoredStudentClass =
      rawClass === '11th' || rawClass === '12th' || rawClass === '12th +' ? rawClass : '12th';
    const city = String(body.city || '').trim().slice(0, 80);
    const password = typeof body.password === 'string' ? body.password : '';

    if (displayName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!isValidStudentEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!isValidStudentMobile(mobileNumber)) {
      res.status(400).json({ error: 'Please enter a valid mobile number (7–15 digits).' });
      return;
    }
    if (city.length < 2) {
      res.status(400).json({ error: 'Please enter your city.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Please create a password with at least 6 characters.' });
      return;
    }

    const existing = studentDb.getStudentByEmail(email);
    if (existing) {
      const hasPassword = Boolean(existing.passwordHashHex && existing.passwordSaltHex);
      res.status(409).json({
        error: hasPassword
          ? 'An account with this email already exists. Switch to Existing Student Log In.'
          : 'This email is already registered with Google. Click "Continue with Google" above.',
      });
      return;
    }

    const uid = `stu-${crypto.randomBytes(10).toString('hex')}`;
    const { saltHex, hashHex } = hashPasswordWithScrypt(password);
    const created = studentDb.upsertStudent({
      uid,
      displayName,
      email,
      mobileNumber,
      studentClass,
      city,
      authProvider: 'password',
      passwordConfigured: true,
      passwordSaltHex: saltHex,
      passwordHashHex: hashHex,
      profileCompleted: true,
    });

    const token = createStudentSessionToken(created.uid, created.email, SESSION_SIGNING_SECRET);
    res.status(201).json({
      token,
      profile: stripStudentSecrets(created),
      downloads: [],
      bookmarks: [],
    });
  });

  // Manual student login verified against .data/jeestudio.sqlite3
  app.post('/api/students/login', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const email = String(body.email || '').trim().toLowerCase().slice(0, 254);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!isValidStudentEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Please enter your password (at least 6 characters).' });
      return;
    }

    const existing = studentDb.getStudentByEmail(email);
    if (!existing) {
      res.status(401).json({
        error: 'No student account found with this email. Create an account or Continue with Google.',
      });
      return;
    }
    if (!existing.passwordSaltHex || !existing.passwordHashHex) {
      res.status(400).json({
        error: 'This account uses Google Sign-In. Please click "Continue with Google" above.',
      });
      return;
    }

    const valid = verifyScryptPassword(password, existing.passwordSaltHex, existing.passwordHashHex);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password. Please double-check and try again.' });
      return;
    }

    studentDb.touchLogin(existing.uid);
    const updated = studentDb.getStudentByUid(existing.uid) || existing;
    const token = createStudentSessionToken(updated.uid, updated.email, SESSION_SIGNING_SECRET);

    res.json({
      token,
      profile: stripStudentSecrets(updated),
      downloads: studentDb.listDownloads(updated.uid),
      bookmarks: studentDb.listBookmarks(updated.uid),
    });
  });

  app.get('/api/students/me', async (req, res) => {
    const verified = await resolveAuthenticatedStudent(req);
    if (!verified) {
      res.status(401).json({ error: 'Student session expired or invalid.' });
      return;
    }

    const remoteProfile =
      verified.kind === 'supabase' ? await supabaseStore.getStudentByUid(verified.uid) : null;
    const localProfile = studentDb.getStudentByUid(verified.uid);
    const student = remoteProfile || (localProfile ? stripStudentSecrets(localProfile) : null);

    if (!student) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }

    const [remoteDownloads, remoteBookmarks] =
      verified.kind === 'supabase' && supabaseStore.isDbConfigured()
        ? await Promise.all([
            supabaseStore.listDownloads(verified.uid),
            supabaseStore.listBookmarks(verified.uid),
          ])
        : [[], []];

    res.json({
      profile: student,
      downloads:
        remoteDownloads.length > 0 ? remoteDownloads : studentDb.listDownloads(verified.uid),
      bookmarks:
        remoteBookmarks.length > 0 ? remoteBookmarks : studentDb.listBookmarks(verified.uid),
    });
  });

  // Student directory sync (authenticated by Supabase JWT access token OR SQLite student session token)
  app.post('/api/students/sync', async (req, res) => {
    const verified = await resolveAuthenticatedStudent(req);
    if (!verified) {
      res.status(401).json({ error: 'Invalid or missing student token.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const existing = studentDb.getStudentByUid(verified.uid);
    const remoteExisting =
      verified.kind === 'supabase' ? await supabaseStore.getStudentByUid(verified.uid) : null;
    const baseExisting = remoteExisting || existing;

    const rawClass = body.studentClass;
    const studentClass: StoredStudentClass | undefined =
      rawClass === '11th' || rawClass === '12th' || rawClass === '12th +'
        ? rawClass
        : baseExisting?.studentClass;

    const rawProvider = body.authProvider;
    const authProvider =
      rawProvider === 'google' || rawProvider === 'password' || rawProvider === 'google+password'
        ? rawProvider
        : verified.provider || baseExisting?.authProvider || 'password';

    const rawPassword = typeof body.password === 'string' ? body.password : '';
    let passwordSaltHex = existing?.passwordSaltHex;
    let passwordHashHex = existing?.passwordHashHex;
    if (rawPassword.length >= 6 && rawPassword.length <= 128) {
      const hashed = hashPasswordWithScrypt(rawPassword);
      passwordSaltHex = hashed.saltHex;
      passwordHashHex = hashed.hashHex;
    }

    const displayName = String(
      body.displayName || verified.displayName || baseExisting?.displayName || 'JEE Aspirant',
    ).slice(0, 120);
    const email = String(verified.email || body.email || baseExisting?.email || '').slice(0, 254);
    const mobileNumber =
      typeof body.mobileNumber === 'string' && body.mobileNumber.trim()
        ? body.mobileNumber.trim().slice(0, 20)
        : baseExisting?.mobileNumber;
    const city =
      typeof body.city === 'string' && body.city.trim()
        ? body.city.trim().slice(0, 80)
        : baseExisting?.city;
    const passwordConfigured = Boolean(
      body.passwordConfigured ??
        verified.hasPassword ??
        baseExisting?.passwordConfigured ??
        Boolean(passwordHashHex),
    );
    const profileCompleted = Boolean(body.profileCompleted ?? baseExisting?.profileCompleted);

    const savedLocal = studentDb.upsertStudent({
      uid: verified.uid,
      displayName,
      email,
      mobileNumber,
      studentClass,
      city,
      authProvider,
      passwordConfigured,
      passwordSaltHex,
      passwordHashHex,
      profileCompleted,
    });

    const savedRemote = await supabaseStore.upsertStudent({
      uid: verified.uid,
      displayName,
      email,
      mobileNumber,
      studentClass,
      city,
      authProvider,
      passwordConfigured,
      profileCompleted,
      photoURL: verified.photoURL,
    });

    res.json({ ok: true, profile: savedRemote || stripStudentSecrets(savedLocal) });
  });

  app.post('/api/students/downloads', async (req, res) => {
    const verified = await resolveAuthenticatedStudent(req);
    if (!verified) {
      res.status(401).json({ error: 'Invalid or missing student token.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    if (!studentDb.getStudentByUid(verified.uid)) {
      const bootstrapStudent = {
        uid: verified.uid,
        displayName: String(
          verified.displayName || verified.email?.split('@')[0] || 'JEE Aspirant',
        ).slice(0, 120),
        email: String(verified.email || '').slice(0, 254),
        authProvider: verified.provider || (verified.kind === 'supabase' ? 'google' : 'password'),
        passwordConfigured: Boolean(verified.hasPassword || verified.kind === 'sqlite'),
        profileCompleted: true,
      } as const;
      studentDb.upsertStudent(bootstrapStudent);
      await supabaseStore.upsertStudent({
        ...bootstrapStudent,
        photoURL: verified.photoURL,
      });
    }

    const dlRecord = {
      downloadId: String(body.downloadId || `dl-${Date.now()}`).slice(0, 128),
      userId: verified.uid,
      materialId: String(body.materialId || '').slice(0, 80),
      materialTitle: String(body.materialTitle || '').slice(0, 160),
      materialType: String(body.materialType || 'Notes').slice(0, 40),
      subject: String(body.subject || 'Physics').slice(0, 30),
      examTrack: String(body.examTrack || 'Both').slice(0, 30),
      downloadedAtMs: Date.now(),
    };

    const downloads = studentDb.recordDownload(dlRecord);
    const remoteDownloads = await supabaseStore.recordDownload(dlRecord);

    res.json({ ok: true, downloads: remoteDownloads || downloads });
  });

  app.delete('/api/students/downloads/:downloadId', async (req, res) => {
    const verified = await resolveAuthenticatedStudent(req);
    if (!verified) {
      res.status(401).json({ error: 'Invalid or missing student token.' });
      return;
    }
    const downloadId = String(req.params.downloadId || '').slice(0, 128);
    if (downloadId) {
      studentDb.deleteDownload(verified.uid, downloadId);
      await supabaseStore.deleteDownload(verified.uid, downloadId);
    }
    res.json({ ok: true });
  });

  app.post('/api/students/bookmarks/toggle', async (req, res) => {
    const verified = await resolveAuthenticatedStudent(req);
    if (!verified) {
      res.status(401).json({ error: 'Invalid or missing student token.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const materialId = String(body.materialId || '').slice(0, 80);
    if (!materialId) {
      res.status(400).json({ error: 'Missing materialId.' });
      return;
    }

    if (!studentDb.getStudentByUid(verified.uid)) {
      const bootstrapStudent = {
        uid: verified.uid,
        displayName: String(
          verified.displayName || verified.email?.split('@')[0] || 'JEE Aspirant',
        ).slice(0, 120),
        email: String(verified.email || '').slice(0, 254),
        authProvider: verified.provider || (verified.kind === 'supabase' ? 'google' : 'password'),
        passwordConfigured: Boolean(verified.hasPassword || verified.kind === 'sqlite'),
        profileCompleted: true,
      } as const;
      studentDb.upsertStudent(bootstrapStudent);
      await supabaseStore.upsertStudent({
        ...bootstrapStudent,
        photoURL: verified.photoURL,
      });
    }

    const bmRecord = {
      bookmarkId: String(body.bookmarkId || `bm-${materialId}`).slice(0, 128),
      userId: verified.uid,
      materialId,
      materialTitle: String(body.materialTitle || '').slice(0, 160),
      materialType: String(body.materialType || 'Notes').slice(0, 40),
      subject: String(body.subject || 'Physics').slice(0, 30),
      examTrack: String(body.examTrack || 'Both').slice(0, 30),
      savedAtMs: Date.now(),
    };

    const result = studentDb.toggleBookmark(bmRecord);
    const remoteResult = await supabaseStore.toggleBookmark(bmRecord);

    res.json({ ok: true, ...(remoteResult || result) });
  });

  app.post('/api/students/requests', async (req, res) => {
    const verified = await resolveAuthenticatedStudent(req);
    const body = (req.body || {}) as Record<string, unknown>;
    const studentName = String(body.studentName || '').trim().slice(0, 100);
    const email = String(body.email || '').trim().slice(0, 254);
    const materialTitle = String(body.materialTitle || '').trim().slice(0, 160);
    const subject = String(body.subject || 'Physics').slice(0, 30);
    const examTrack = String(body.examTrack || 'Both').slice(0, 30);
    const notes = String(body.notes || '').trim().slice(0, 1500);

    if (studentName.length < 2 || !isValidStudentEmail(email) || materialTitle.length < 2 || notes.length < 5) {
      res.status(400).json({ error: 'Please complete all required material request fields.' });
      return;
    }

    const requestId = `req-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const reqRecord = {
      requestId,
      userId: verified?.uid,
      studentName,
      email,
      materialTitle,
      subject,
      examTrack,
      notes,
      createdAtMs: Date.now(),
    };
    studentDb.insertMaterialRequest(reqRecord);
    const persistedSupabase = await supabaseStore.insertMaterialRequest(reqRecord);
    res.status(201).json({ ok: true, requestId, persistedToCloud: persistedSupabase });
  });

  app.get('/api/admin/users', requireAdminAuth, async (_req, res) => {
    const remoteUsers = await supabaseStore.listAllStudentsWithDownloads();
    const localUsers = studentDb.listAllStudentsWithDownloads();
    if (!remoteUsers) {
      res.json({ users: localUsers });
      return;
    }

    const mergedByEmail = new Map<string, (typeof localUsers)[number]>();
    for (const user of [...remoteUsers, ...localUsers]) {
      const key = user.email.toLowerCase() || user.uid;
      if (!mergedByEmail.has(key)) {
        mergedByEmail.set(key, user);
      }
    }
    res.json({ users: Array.from(mergedByEmail.values()) });
  });

  // Protected Admin AI PDF Watermark Remover Agent (Gemini + ComPDF)
  app.get('/api/admin/watermark-agent/jobs', requireAdminAuth, (_req, res) => {
    ensureDataDirs();
    try {
      const files = fs.readdirSync(CLEANED_PDF_DIR).filter((name) => name.endsWith('.json'));
      const jobs: StoredWatermarkJob[] = [];
      for (const file of files) {
        const parsed = readJsonFile<StoredWatermarkJob | null>(
          path.resolve(CLEANED_PDF_DIR, file),
          null,
        );
        if (parsed && isValidWatermarkJobId(parsed.jobId)) {
          const paths = resolveCleanedPdfPaths(parsed.jobId);
          if (paths && fs.existsSync(paths.pdfPath)) {
            jobs.push(parsed);
          }
        }
      }
      jobs.sort((a, b) => b.createdAtMs - a.createdAtMs);
      res.json({ jobs: jobs.slice(0, 12) });
    } catch {
      res.json({ jobs: [] });
    }
  });

  app.get('/api/admin/watermark-agent/:jobId/pdf', requireAdminAuth, (req, res) => {
    const jobId = String(req.params.jobId || '');
    const paths = resolveCleanedPdfPaths(jobId);
    if (!paths || !fs.existsSync(paths.pdfPath)) {
      res.status(404).json({ error: 'Cleaned PDF job was not found or has expired.' });
      return;
    }

    const meta = readJsonFile<StoredWatermarkJob | null>(paths.metaPath, null);
    const safeFilename = sanitizeCleanPdfFilename(
      meta?.cleanFilename || `${jobId}-clean.pdf`,
      '',
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    res.sendFile(paths.pdfPath);
  });

  app.post('/api/admin/watermark-agent', requireAdminAuth, async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const engine: 'code' | 'compdf' = body.engine === 'compdf' ? 'compdf' : 'code';
    const instructions = String(body.instructions || '').trim().slice(0, 600);
    const targetTermsRaw = String(body.targetTerms || '').trim().slice(0, 400);
    const pdfPassword = String(body.password || '').trim().slice(0, 128);
    const pageRange = String(body.pageRange || '').trim().slice(0, 60);
    const requestedMaterialId = String(body.materialId || '').trim();
    const applyToCatalogMaterial = Boolean(body.applyToCatalogMaterial);

    const targetTerms = targetTermsRaw
      .split(/[,\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 3);

    let pdfBuffer: Buffer;
    let originalFilename = String(body.pdfFilename || 'study-material.pdf').trim().slice(0, 160);

    if (requestedMaterialId) {
      const matPath = resolvePdfPath(requestedMaterialId);
      if (!matPath || !fs.existsSync(matPath)) {
        res.status(404).json({ error: 'Selected catalog material does not have a local PDF file.' });
        return;
      }
      pdfBuffer = fs.readFileSync(matPath);
      if (pdfBuffer.length === 0 || pdfBuffer.length > MAX_WATERMARK_PDF_BYTES) {
        res.status(400).json({ error: 'Catalog PDF exceeds the 20 MB processing limit.' });
        return;
      }
      const materials = readJsonFile<ServerMaterialRecord[]>(MATERIALS_FILE, []);
      const meta = materials.find((m) => m.materialId === requestedMaterialId);
      if (meta?.filename) {
        originalFilename = meta.filename;
      }
    } else {
      const validation = validatePdfBase64Payload(body.pdfBase64, MAX_WATERMARK_PDF_BYTES);
      if (!validation.ok || !validation.buffer) {
        res.status(400).json({ error: validation.error || 'Invalid PDF upload.' });
        return;
      }
      pdfBuffer = validation.buffer;
    }

    let cleanedBuffer: Buffer;
    let externalCleanFilename: string | undefined;
    let statsSummary = '';
    let deterministicPlan: string[] = [];

    if (engine === 'compdf') {
      const compdfApiKey = process.env.COMPDF_API_KEY?.trim();
      if (!compdfApiKey) {
        res.status(400).json({
          stage: 'config',
          error:
            'ComPDF API key is missing in Settings > Secrets (COMPDF_API_KEY). Switch to the Built-in Code Engine or add COMPDF_API_KEY in Secrets.',
        });
        return;
      }

      try {
        const form = new FormData();
        form.append(
          'file',
          new Blob([new Uint8Array(pdfBuffer)], { type: 'application/pdf' }),
          path.basename(originalFilename) || 'input.pdf',
        );
        if (pdfPassword) form.append('password', pdfPassword);
        if (pageRange) form.append('pageRange', pageRange);

        const comPdfResp = await fetch(COMPDF_DEL_WATERMARK_URL, {
          method: 'POST',
          headers: { 'x-api-key': compdfApiKey },
          body: form,
        });

        const contentType = (comPdfResp.headers.get('content-type') || '').toLowerCase();
        if (!comPdfResp.ok) {
          const errBody = await comPdfResp.text().catch(() => '');
          let parsedErr = errBody.slice(0, 300);
          try {
            const jsonErr = JSON.parse(errBody) as { msg?: string; message?: string; error?: string };
            parsedErr = jsonErr.msg || jsonErr.message || jsonErr.error || parsedErr;
          } catch {
            // Keep raw snippet
          }
          res.status(comPdfResp.status >= 400 && comPdfResp.status < 600 ? comPdfResp.status : 502).json({
            stage: 'compdf',
            error: parsedErr || `ComPDF watermark API returned HTTP ${comPdfResp.status}.`,
          });
          return;
        }

        if (contentType.includes('application/pdf') || contentType.includes('application/octet-stream')) {
          cleanedBuffer = Buffer.from(await comPdfResp.arrayBuffer());
        } else {
          const rawText = await comPdfResp.text();
          if (rawText.startsWith('%PDF-')) {
            cleanedBuffer = Buffer.from(rawText, 'latin1');
          } else {
            const jsonPayload = JSON.parse(rawText);
            const normalized = normalizeComPdfJsonResponse(jsonPayload);
            if (!normalized.ok || !normalized.downloadUrl) {
              res.status(502).json({
                stage: 'compdf',
                error: normalized.errorMessage || 'ComPDF API did not return a cleaned PDF.',
              });
              return;
            }
            externalCleanFilename = normalized.fileName;
            const fileResp = await fetch(normalized.downloadUrl);
            if (!fileResp.ok) {
              res.status(502).json({
                stage: 'compdf',
                error: `Unable to download cleaned PDF from ComPDF (${fileResp.status}).`,
              });
              return;
            }
            cleanedBuffer = Buffer.from(await fileResp.arrayBuffer());
          }
        }

        const magicHeader = cleanedBuffer
          .subarray(0, Math.min(cleanedBuffer.length, 1024))
          .toString('latin1');
        if (cleanedBuffer.length === 0 || !magicHeader.includes('%PDF-')) {
          res.status(502).json({
            stage: 'compdf',
            error: 'ComPDF response did not contain valid PDF bytes.',
          });
          return;
        }
        statsSummary = 'Processed through ComPDF Cloud watermark removal API.';
        deterministicPlan = [
          'Submitted PDF to ComPDF Cloud watermark engine',
          'Verified output %PDF- stream integrity',
        ];
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Network error calling ComPDF API.';
        res.status(502).json({
          stage: 'compdf',
          error: `ComPDF watermark removal failed: ${msg}`,
        });
        return;
      }
    } else {
      // Built-in programmatic code engine (pdf-lib + zlib, works offline with zero paid watermark keys)
      try {
        const cleanedResult = await removePdfWatermarksProgrammatically({
          pdfBuffer,
          targetTerms,
          pageRange,
        });
        cleanedBuffer = cleanedResult.cleanedBuffer;
        statsSummary = cleanedResult.stats.summary;
        deterministicPlan = [
          `Parsed ${cleanedResult.stats.pagesProcessed} PDF page stream(s)`,
          cleanedResult.stats.annotationsRemoved > 0 || cleanedResult.stats.ocgLayersDisabled > 0
            ? `Stripped ${cleanedResult.stats.annotationsRemoved} annotation(s) and ${cleanedResult.stats.ocgLayersDisabled} OCG layer(s)`
            : 'Checked OCG watermark layers & Stamp/Watermark annotations',
          cleanedResult.stats.xobjectsStripped > 0 || cleanedResult.stats.streamBlocksRemoved > 0
            ? `Removed ${cleanedResult.stats.xobjectsStripped} overlay XObject(s) and ${cleanedResult.stats.streamBlocksRemoved} inline watermark text block(s)`
            : 'Verified content streams and re-compressed clean PDF output',
        ];
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Failed to parse and clean PDF watermark layers.';
        res.status(400).json({
          stage: 'code',
          error: `PDF code cleaner could not process this file: ${msg}`,
        });
        return;
      }
    }

    // Optional AI metadata/subject enrichment (never fails code cleaning if keys aren't present)
    let analysis: AgentAnalysisResult = parseGeminiAgentAnalysis(undefined, originalFilename);
    analysis = {
      ...analysis,
      detectedWatermarkSummary: statsSummary || analysis.detectedWatermarkSummary,
      agentPlan: deterministicPlan.length > 0 ? deterministicPlan : analysis.agentPlan,
    };

    try {
      const autofillMeta = await runMaterialAutofill({
        pdfBuffer: cleanedBuffer,
        filename: originalFilename,
      });
      analysis = {
        ...analysis,
        detectedWatermarkSummary: statsSummary
          ? `${statsSummary} ${instructions ? `(${instructions.slice(0, 80)})` : ''}`.trim()
          : analysis.detectedWatermarkSummary,
        recommendedTitle: autofillMeta.metadata.title,
        suggestedFilename: sanitizeCleanPdfFilename(autofillMeta.metadata.title, '-clean'),
        subjectGuess: autofillMeta.metadata.subject,
        summary: autofillMeta.metadata.description,
        highlights: autofillMeta.metadata.highlights,
        agentPlan: [
          ...deterministicPlan,
          `Auto-classified subject & title via ${
            autofillMeta.providerUsed === 'gemini'
              ? `Gemini AI (${autofillMeta.geminiKeyLabel || 'Primary'})`
              : autofillMeta.providerUsed === 'openrouter'
                ? 'OpenRouter AI'
                : 'Google AI Studio'
          }`,
        ],
      };
    } catch {
      // Optional AI metadata enrichment failed or keys not set — keep deterministic cleaning summary!
    }

    // Persist cleaned PDF for secure admin download, material replacement, or library publish
    const jobId = `wm-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
    const paths = resolveCleanedPdfPaths(jobId);
    if (!paths) {
      res.status(500).json({ error: 'Unable to allocate output PDF storage path.' });
      return;
    }

    const cleanFilename = sanitizeCleanPdfFilename(
      externalCleanFilename || analysis.suggestedFilename || originalFilename,
      '-clean',
    );
    const jobRecord: StoredWatermarkJob = {
      jobId,
      originalFilename,
      cleanFilename,
      originalBytes: pdfBuffer.length,
      cleanedBytes: cleanedBuffer.length,
      engineUsed: engine,
      statsSummary,
      sourceMaterialId: requestedMaterialId || undefined,
      analysis,
      downloadUrl: `/api/admin/watermark-agent/${jobId}/pdf`,
      createdAtMs: Date.now(),
    };

    ensureDataDirs();
    fs.writeFileSync(paths.pdfPath, cleanedBuffer);
    writeJsonFile(paths.metaPath, jobRecord);

    let updatedMaterial: ServerMaterialRecord | undefined;
    if (applyToCatalogMaterial && requestedMaterialId && cleanedBuffer.length <= 10 * 1024 * 1024) {
      const targetPath = resolvePdfPath(requestedMaterialId);
      const existing = readJsonFile<ServerMaterialRecord[]>(MATERIALS_FILE, []);
      const idx = existing.findIndex((m) => m.materialId === requestedMaterialId);
      if (targetPath && idx !== -1) {
        fs.writeFileSync(targetPath, cleanedBuffer);
        updatedMaterial = {
          ...existing[idx],
          hasAttachedPdf: true,
          pdfFileSizeBytes: cleanedBuffer.length,
          fileSizeLabel: formatFileSizeLabel(cleanedBuffer.length, Boolean(existing[idx].externalUrl)),
          filename: cleanFilename,
          updatedAtMs: Date.now(),
        };
        existing[idx] = updatedMaterial;
        writeJsonFile(MATERIALS_FILE, existing);
      }
    }

    res.json({
      ...jobRecord,
      ...(updatedMaterial ? { updatedMaterial } : {}),
    });
  });

  // Protected Admin Bulk ZIP Upload & Background AI Autofill Routes
  const bulkZipUpload = multer({
    dest: BULK_TMP_DIR,
    limits: {
      fileSize: MAX_ZIP_UPLOAD_BYTES,
      files: 1,
    },
  });

  app.get('/api/admin/bulk-upload/jobs', requireAdminAuth, (_req, res) => {
    const batches = readBulkBatches().sort((a, b) => b.createdAtMs - a.createdAtMs);
    res.json({
      batches,
      workerActive: bulkWorkerRunning,
    });
  });

  app.get('/api/admin/bulk-upload/jobs/:batchId', requireAdminAuth, (req, res) => {
    const batchId = String(req.params.batchId || '');
    if (!isValidBatchId(batchId)) {
      res.status(400).json({ error: 'Invalid batch ID.' });
      return;
    }
    const batch = readBulkBatches().find((b) => b.batchId === batchId);
    if (!batch) {
      res.status(404).json({ error: 'Bulk upload batch not found.' });
      return;
    }
    res.json({ batch, workerActive: bulkWorkerRunning });
  });

  app.post(
    '/api/admin/bulk-upload',
    requireAdminAuth,
    (req, res, next) => {
      bulkZipUpload.single('zipFile')(req, res, (err: unknown) => {
        if (err) {
          const msg =
            err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE'
              ? 'ZIP archive exceeds the 200 MB upload limit.'
              : err instanceof Error
                ? err.message
                : 'Unable to receive ZIP upload.';
          res.status(400).json({ error: msg });
          return;
        }
        next();
      });
    },
    (req, res) => {
      const uploadedFile = req.file;
      if (!uploadedFile) {
        res.status(400).json({ error: 'Please select a .zip archive containing PDF files.' });
        return;
      }

      try {
        const zipBuffer = fs.readFileSync(uploadedFile.path);
        const { pdfs, skipped } = extractPdfsFromZipBuffer(zipBuffer);

        if (pdfs.length === 0) {
          const reasonHint =
            skipped.length > 0
              ? ` Skipped ${skipped.length} item(s): ${skipped
                  .slice(0, 3)
                  .map((s) => `${s.name} (${s.reason})`)
                  .join(', ')}.`
              : '';
          res.status(400).json({
            error: `No valid PDF files under 10 MB were found in "${uploadedFile.originalname}".${reasonHint}`,
            skippedEntries: skipped,
          });
          return;
        }

        const body = req.body as Record<string, unknown>;
        const autoPublish = String(body.autoPublish ?? 'true').toLowerCase() !== 'false';
        const defaultTag = String(body.defaultTag || 'Auto').trim().slice(0, 40) || 'Auto';
        const rawDate = String(body.dateUploaded || '').trim();
        const dateUploaded = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
          ? rawDate
          : new Date().toISOString().slice(0, 10);

        const batchId = `bulk-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
        const batchDir = resolveBulkBatchDir(batchId);
        if (!batchDir) {
          res.status(500).json({ error: 'Unable to allocate bulk batch directory.' });
          return;
        }
        fs.mkdirSync(batchDir, { recursive: true });

        const items: BulkUploadItem[] = [];
        for (let idx = 0; idx < pdfs.length; idx++) {
          const pdf = pdfs[idx];
          const itemId = `item-${idx + 1}-${crypto.randomBytes(2).toString('hex')}`;
          const itemPath = resolveBulkItemPdfPath(batchId, itemId);
          if (!itemPath) continue;
          fs.writeFileSync(itemPath, pdf.buffer);
          items.push({
            itemId,
            originalFilename: pdf.originalFilename,
            folderHint: pdf.folderHint,
            sizeBytes: pdf.buffer.length,
            status: 'queued',
          });
        }

        const nowMs = Date.now();
        const batch = recomputeBatchSummary(
          {
            batchId,
            zipFilename: sanitizeZipFilename(uploadedFile.originalname),
            zipSizeBytes: uploadedFile.size,
            autoPublish,
            defaultTag,
            dateUploaded,
            status: 'queued',
            totalFiles: items.length,
            queuedCount: items.length,
            processingCount: 0,
            readyCount: 0,
            publishedCount: 0,
            failedCount: 0,
            skippedEntries: skipped.slice(0, 50),
            items,
            createdAtMs: nowMs,
            updatedAtMs: nowMs,
          },
          nowMs,
        );

        const existingBatches = readBulkBatches();
        writeBulkBatches([batch, ...existingBatches]);
        scheduleBulkWorker();

        res.status(202).json({ batch, workerActive: true });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to process ZIP upload.';
        res.status(400).json({ error: msg });
      } finally {
        try {
          if (uploadedFile.path && fs.existsSync(uploadedFile.path)) {
            fs.unlinkSync(uploadedFile.path);
          }
        } catch {
          // Ignore temp file cleanup errors
        }
      }
    },
  );

  app.post('/api/admin/bulk-upload/urls', requireAdminAuth, (req, res) => {
    const body = (req.body || {}) as {
      urlsText?: unknown;
      autoPublish?: unknown;
      defaultTag?: unknown;
      dateUploaded?: unknown;
      storageMode?: unknown;
      batchName?: unknown;
    };

    const rawText = typeof body.urlsText === 'string' ? body.urlsText : '';
    const { entries, skipped } = parseBulkPdfUrlList(rawText);

    if (entries.length === 0) {
      const hint =
        skipped.length > 0
          ? ` (${skipped.slice(0, 2).map((s) => `${s.name}: ${s.reason}`).join('; ')})`
          : '';
      res.status(400).json({
        error: `Please paste at least one valid public http:// or https:// PDF link${hint}.`,
        skippedEntries: skipped,
      });
      return;
    }

    const autoPublish = String(body.autoPublish ?? 'true').toLowerCase() !== 'false';
    const defaultTag = String(body.defaultTag || 'Auto').trim().slice(0, 40) || 'Auto';
    const rawDate = String(body.dateUploaded || '').trim();
    const dateUploaded = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
      ? rawDate
      : new Date().toISOString().slice(0, 10);
    const storageMode: BulkUrlStorageMode =
      body.storageMode === 'attach-if-under-10mb' ? 'attach-if-under-10mb' : 'link-only';
    const batchLabel =
      typeof body.batchName === 'string' && body.batchName.trim()
        ? body.batchName.trim().slice(0, 100)
        : `Public PDF Links (${entries.length} link${entries.length === 1 ? '' : 's'})`;

    const batchId = `urls-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
    const items: BulkUploadItem[] = entries.map((entry, idx) => ({
      itemId: `url-${idx + 1}-${crypto.randomBytes(2).toString('hex')}`,
      sourceType: 'url',
      sourceUrl: entry.sourceUrl,
      titleHint: entry.titleHint || undefined,
      originalFilename: entry.fallbackFilename,
      folderHint: entry.titleHint || '',
      sizeBytes: 0,
      status: 'queued',
    }));

    const nowMs = Date.now();
    const batch = recomputeBatchSummary(
      {
        batchId,
        batchType: 'urls',
        storageMode,
        zipFilename: batchLabel,
        zipSizeBytes: 0,
        autoPublish,
        defaultTag,
        dateUploaded,
        status: 'queued',
        totalFiles: items.length,
        queuedCount: items.length,
        processingCount: 0,
        readyCount: 0,
        publishedCount: 0,
        failedCount: 0,
        skippedEntries: skipped.slice(0, 50),
        items,
        createdAtMs: nowMs,
        updatedAtMs: nowMs,
      },
      nowMs,
    );

    const existingBatches = readBulkBatches();
    writeBulkBatches([batch, ...existingBatches]);
    scheduleBulkWorker();

    res.status(202).json({ batch, workerActive: true });
  });

  app.post(
    '/api/admin/bulk-upload/jobs/:batchId/items/:itemId/retry',
    requireAdminAuth,
    (req, res) => {
      const batchId = String(req.params.batchId || '');
      const itemId = String(req.params.itemId || '');
      if (!isValidBatchId(batchId) || !isValidBulkItemId(itemId)) {
        res.status(400).json({ error: 'Invalid batch or item ID.' });
        return;
      }

      const batches = readBulkBatches();
      const bIdx = batches.findIndex((b) => b.batchId === batchId);
      if (bIdx === -1) {
        res.status(404).json({ error: 'Bulk upload batch not found.' });
        return;
      }
      const iIdx = batches[bIdx].items.findIndex((it) => it.itemId === itemId);
      if (iIdx === -1) {
        res.status(404).json({ error: 'Queued PDF item not found.' });
        return;
      }

      const targetItem = batches[bIdx].items[iIdx];
      if (targetItem.sourceType === 'url') {
        if (!targetItem.sourceUrl) {
          res.status(400).json({ error: 'Original public PDF URL is missing on this item.' });
          return;
        }
      } else {
        const itemPath = resolveBulkItemPdfPath(batchId, itemId);
        if (!itemPath || !fs.existsSync(itemPath)) {
          res.status(404).json({ error: 'Original PDF file for this item is no longer available.' });
          return;
        }
      }

      batches[bIdx].items[iIdx] = {
        ...targetItem,
        status: 'queued',
        error: undefined,
        startedAtMs: undefined,
        completedAtMs: undefined,
      };
      batches[bIdx] = recomputeBatchSummary(batches[bIdx]);
      writeBulkBatches(batches);
      scheduleBulkWorker();

      res.json({ batch: batches[bIdx], workerActive: true });
    },
  );

  app.post(
    '/api/admin/bulk-upload/jobs/:batchId/items/:itemId/publish',
    requireAdminAuth,
    (req, res) => {
      const batchId = String(req.params.batchId || '');
      const itemId = String(req.params.itemId || '');
      if (!isValidBatchId(batchId) || !isValidBulkItemId(itemId)) {
        res.status(400).json({ error: 'Invalid batch or item ID.' });
        return;
      }

      const batches = readBulkBatches();
      const bIdx = batches.findIndex((b) => b.batchId === batchId);
      if (bIdx === -1) {
        res.status(404).json({ error: 'Bulk upload batch not found.' });
        return;
      }
      const iIdx = batches[bIdx].items.findIndex((it) => it.itemId === itemId);
      if (iIdx === -1) {
        res.status(404).json({ error: 'Queued PDF item not found.' });
        return;
      }

      const item = batches[bIdx].items[iIdx];
      const itemPath = resolveBulkItemPdfPath(batchId, itemId);
      const hasLocalPdf = Boolean(itemPath && fs.existsSync(itemPath));

      if (item.sourceType !== 'url' && !hasLocalPdf) {
        res.status(404).json({ error: 'Original PDF file for this item is no longer available.' });
        return;
      }
      if (item.sourceType === 'url' && !item.sourceUrl) {
        res.status(400).json({ error: 'Public PDF URL is missing for this item.' });
        return;
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const mergedRaw = {
        ...(item.metadata || {}),
        ...(typeof body.title === 'string' && body.title.trim() ? { title: body.title.trim() } : {}),
        ...(typeof body.tag === 'string' && body.tag.trim() ? { tag: body.tag.trim() } : {}),
        ...(typeof body.category === 'string' && body.category.trim()
          ? { category: body.category.trim() }
          : {}),
        ...(typeof body.subject === 'string' && body.subject.trim()
          ? { subject: body.subject.trim() }
          : {}),
        ...(typeof body.description === 'string' && body.description.trim()
          ? { description: body.description.trim() }
          : {}),
        ...(Array.isArray(body.highlights) ? { highlights: body.highlights } : {}),
        ...(Array.isArray(body.chapterRows) ? { chapterRows: body.chapterRows } : {}),
        ...(typeof body.seoTitle === 'string' ? { seoTitle: body.seoTitle.trim() } : {}),
        ...(typeof body.seoDescription === 'string'
          ? { seoDescription: body.seoDescription.trim() }
          : {}),
      };

      const finalMetadata = normalizeAutofillResponse(mergedRaw, item.originalFilename);
      const pdfBuffer = hasLocalPdf && itemPath ? fs.readFileSync(itemPath) : undefined;
      const published = publishBulkItemToCatalog({
        batch: batches[bIdx],
        item,
        pdfBuffer,
        metadata: finalMetadata,
      });

      batches[bIdx].items[iIdx] = {
        ...item,
        status: 'published',
        metadata: finalMetadata,
        publishedMaterialId: published.materialId,
        publishedSlug: published.slug,
        error: undefined,
        completedAtMs: item.completedAtMs || Date.now(),
      };
      batches[bIdx] = recomputeBatchSummary(batches[bIdx]);
      writeBulkBatches(batches);

      res.json({ batch: batches[bIdx], material: published });
    },
  );

  app.post('/api/admin/bulk-upload/jobs/:batchId/publish-all', requireAdminAuth, (req, res) => {
    const batchId = String(req.params.batchId || '');
    if (!isValidBatchId(batchId)) {
      res.status(400).json({ error: 'Invalid batch ID.' });
      return;
    }

    const batches = readBulkBatches();
    const bIdx = batches.findIndex((b) => b.batchId === batchId);
    if (bIdx === -1) {
      res.status(404).json({ error: 'Bulk upload batch not found.' });
      return;
    }

    let newlyPublished = 0;
    for (let iIdx = 0; iIdx < batches[bIdx].items.length; iIdx++) {
      const item = batches[bIdx].items[iIdx];
      if (item.status !== 'ready' || !item.metadata) continue;
      const itemPath = resolveBulkItemPdfPath(batchId, item.itemId);
      const hasLocalPdf = Boolean(itemPath && fs.existsSync(itemPath));
      if (item.sourceType !== 'url' && !hasLocalPdf) continue;
      if (item.sourceType === 'url' && !item.sourceUrl) continue;

      const pdfBuffer = hasLocalPdf && itemPath ? fs.readFileSync(itemPath) : undefined;
      const published = publishBulkItemToCatalog({
        batch: batches[bIdx],
        item,
        pdfBuffer,
        metadata: item.metadata,
      });
      batches[bIdx].items[iIdx] = {
        ...item,
        status: 'published',
        publishedMaterialId: published.materialId,
        publishedSlug: published.slug,
      };
      newlyPublished++;
    }

    batches[bIdx] = recomputeBatchSummary(batches[bIdx]);
    writeBulkBatches(batches);

    res.json({ batch: batches[bIdx], publishedCount: newlyPublished });
  });

  app.delete('/api/admin/bulk-upload/jobs/:batchId', requireAdminAuth, (req, res) => {
    const batchId = String(req.params.batchId || '');
    if (!isValidBatchId(batchId)) {
      res.status(400).json({ error: 'Invalid batch ID.' });
      return;
    }

    const batches = readBulkBatches();
    const nextBatches = batches.filter((b) => b.batchId !== batchId);
    writeBulkBatches(nextBatches);

    const batchDir = resolveBulkBatchDir(batchId);
    if (batchDir && fs.existsSync(batchDir)) {
      fs.rmSync(batchDir, { recursive: true, force: true });
    }

    res.json({ ok: true, deletedBatchId: batchId });
  });

  // Consistent JSON error responses for malformed JSON or oversized payloads
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (!err) {
      next();
      return;
    }
    const errObj = err as { type?: string; status?: number; message?: string };
    if (errObj.type === 'entity.too.large' || errObj.status === 413) {
      res.status(413).json({ error: 'Request payload exceeds the server size limit.' });
      return;
    }
    if (errObj instanceof SyntaxError || errObj.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    res.status(500).json({ error: errObj.message || 'Internal server error.' });
  });

  // Frontend middleware / static serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const distAssetsDir = path.resolve(distDir, 'assets');
    if (fs.existsSync(distAssetsDir)) {
      app.use('/assets', express.static(distAssetsDir, { maxAge: '365d', immutable: true }));
    }
    app.use(
      express.static(distDir, {
        maxAge: '1h',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );

    const resolveSeoMaterialByParam = async (rawSlugOrId: string): Promise<StudyMaterial | null> => {
      const cleaned = decodeURIComponent(String(rawSlugOrId || '')).trim();
      if (!cleaned) return null;

      const localItems = readJsonFile<ServerMaterialRecord[]>(MATERIALS_FILE, []);
      const localHit = localItems.find((m) => m.slug === cleaned || m.materialId === cleaned);
      if (localHit) return toStudyMaterialFromServerRecord(localHit);

      const builtInHit = JEE_MATERIALS.find((m) => m.slug === cleaned || m.id === cleaned);
      if (builtInHit) return builtInHit;

      const supabaseCatalog = await supabaseStore.listMaterials();
      const sbHit = supabaseCatalog?.materials.find(
        (m) => m.slug === cleaned || m.materialId === cleaned,
      );
      return sbHit ? toStudyMaterialFromServerRecord(sbHit) : null;
    };

    app.get(['/materials/:slug', '/download/:slug'], async (req, res) => {
      const indexPath = path.resolve(distDir, 'index.html');
      try {
        const html = fs.readFileSync(indexPath, 'utf8');
        const material = await resolveSeoMaterialByParam(String(req.params.slug || ''));
        res.setHeader('Cache-Control', 'no-cache');
        if (!material) {
          res.send(html);
          return;
        }
        const serverOrigin = resolvePublicServerOrigin(req);
        res.send(injectMaterialPageSeoHtml(html, serverOrigin, material));
      } catch {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexPath);
      }
    });

    const STATIC_ROUTE_SEO_MAP: Record<string, { path: string; title: string; description: string }> = {
      '/about': {
        path: '/about',
        title: 'About JEESTUDIO | Editorial JEE Main & Advanced Study Archive',
        description:
          'Learn how JEESTUDIO curates Physics, Chemistry, and Mathematics JEE books, 2024–2026 solved PYQs, subject-wise notes, and formula cards for aspirants.',
      },
      '/editorial-policy': {
        path: '/editorial-policy',
        title: 'Editorial Policy & Syllabus Standards | JEESTUDIO',
        description:
          'How JEESTUDIO reviews, fact-checks, and updates JEE Main & Advanced notes, solved PYQ archives, and formula sheets against the NTA syllabus.',
      },
      '/contact': {
        path: '/contact',
        title: 'Contact JEESTUDIO | Student & Academic Support',
        description:
          'Contact the JEESTUDIO editorial team at webpro.devolopers@gmail.com for JEE material requests, PDF feedback, or copyright inquiries.',
      },
      '/privacy-policy': {
        path: '/privacy-policy',
        title: 'Privacy Policy & AdSense Cookie Notice | JEESTUDIO',
        description:
          'Read the JEESTUDIO Privacy Policy covering student data protection, Google AdSense advertising cookies, and data deletion rights.',
      },
      '/terms': {
        path: '/terms',
        title: 'Terms and Conditions of Use | JEESTUDIO',
        description:
          'Read the Terms and Conditions governing educational use of JEESTUDIO study guides, PDFs, and student accounts.',
      },
      '/disclaimer': {
        path: '/disclaimer',
        title: 'Educational Disclaimer & DMCA Copyright Policy | JEESTUDIO',
        description:
          'Independent educational non-affiliation statement and DMCA copyright removal procedure for JEESTUDIO.',
      },
      '/physics/electrostatics-jee-notes': {
        path: '/physics/electrostatics-jee-notes',
        title: 'Electrostatics Class 12 JEE Notes, Formulas & Solved PYQs | JEESTUDIO',
        description:
          "Master Class 12 Electrostatics for JEE Main & Advanced with Coulomb's Law, Gauss's Law, Electric Potential, worked PYQs, and downloadable PDF.",
      },
      ...Object.fromEntries(
        PYQ_SESSION_PAGES.map((cfg) => [
          cfg.routePath,
          {
            path: cfg.routePath,
            title: cfg.seoTitle,
            description: cfg.seoDescription,
          },
        ]),
      ),
    };

    app.get('*', (req, res) => {
      const indexPath = path.resolve(distDir, 'index.html');
      const normalizedPath = req.path.replace(/\/+$/, '') || '/';
      const staticMeta = STATIC_ROUTE_SEO_MAP[normalizedPath];
      res.setHeader('Cache-Control', 'no-cache');
      if (staticMeta) {
        try {
          const html = fs.readFileSync(indexPath, 'utf8');
          const serverOrigin = resolvePublicServerOrigin(req);
          res.send(injectStaticPageSeoHtml(html, serverOrigin, staticMeta));
          return;
        } catch {
          // Fallback to static index.html
        }
      }
      res.sendFile(indexPath);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JEESTUDIO server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
