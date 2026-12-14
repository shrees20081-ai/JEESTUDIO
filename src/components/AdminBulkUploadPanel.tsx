import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Archive,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  FileText,
  FolderArchive,
  Link2,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { MaterialType, StudyMaterial, SubjectType } from '../types';
import { apiUrl } from '../utils/apiUrl';

export type BulkItemStatus = 'queued' | 'processing' | 'ready' | 'published' | 'failed';
export type BulkBatchStatus = 'queued' | 'processing' | 'completed' | 'completed_with_errors';
export type BulkItemSourceType = 'zip' | 'url';
export type BulkBatchType = 'zip' | 'urls';
export type BulkUrlStorageMode = 'link-only' | 'attach-if-under-10mb';

export interface BulkItemMetadata {
  title: string;
  tag: 'JEE' | 'JEE Main' | 'JEE Advanced' | 'Both';
  category: MaterialType;
  subject: SubjectType;
  description: string;
  highlights: string[];
  chapterRows: { volume: string; chapters: string }[];
  seoTitle: string;
  seoDescription: string;
}

export interface BulkUploadItem {
  itemId: string;
  sourceType?: BulkItemSourceType;
  sourceUrl?: string;
  titleHint?: string;
  originalFilename: string;
  folderHint: string;
  sizeBytes: number;
  status: BulkItemStatus;
  totalPages?: number;
  providerUsed?: 'gemini' | 'groq' | 'google-ai-studio' | 'openrouter';
  geminiKeyLabel?: string;
  groqKeyLabel?: string;
  fallbackUsed?: boolean;
  metadata?: BulkItemMetadata;
  publishedMaterialId?: string;
  publishedSlug?: string;
  error?: string;
  startedAtMs?: number;
  completedAtMs?: number;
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
  status: BulkBatchStatus;
  totalFiles: number;
  queuedCount: number;
  processingCount: number;
  readyCount: number;
  publishedCount: number;
  failedCount: number;
  skippedEntries: { name: string; reason: string }[];
  items: BulkUploadItem[];
  createdAtMs: number;
  updatedAtMs: number;
}

interface AdminBulkUploadPanelProps {
  onOpenMaterialPage: (material: StudyMaterial) => void;
  onStatusNotice?: (message: string) => void;
}

const DEFAULT_TAG_OPTIONS = ['Auto', 'JEE', 'JEE Main', 'JEE Advanced', 'Both'] as const;
const CATEGORY_OPTIONS: MaterialType[] = [
  'Notes',
  'JEE Books',
  'Previous Year Papers',
  'Sample Papers',
  'Formula Cards',
];
const SUBJECT_OPTIONS: SubjectType[] = ['Physics', 'Chemistry', 'Mathematics', 'All'];
const TAG_OPTIONS = ['JEE', 'JEE Main', 'JEE Advanced', 'Both'] as const;

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function getBatchStatusLabel(status: BulkBatchStatus): string {
  if (status === 'queued') return 'Queued';
  if (status === 'processing') return 'AI Processing in Background';
  if (status === 'completed_with_errors') return 'Completed with Errors';
  return 'Completed';
}

function previewBulkUrlInput(rawText: string): { validCount: number; invalidCount: number } {
  let validCount = 0;
  let invalidCount = 0;
  const seen = new Set<string>();

  for (const rawLine of rawText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const pipeIdx = line.indexOf('|');
    const chunks =
      pipeIdx > 0 && /https?:\/\//i.test(line.slice(pipeIdx + 1))
        ? [line]
        : line.split(/,\s*(?=https?:\/\/)/i);

    for (const chunk of chunks) {
      const piece = chunk.trim();
      if (!piece) continue;
      const chunkPipe = piece.indexOf('|');
      const urlCandidate =
        chunkPipe > 0 && /https?:\/\//i.test(piece.slice(chunkPipe + 1))
          ? piece.slice(chunkPipe + 1).trim()
          : piece;
      try {
        const parsed = new URL(urlCandidate);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          invalidCount++;
          continue;
        }
        const key = parsed.toString();
        if (seen.has(key)) {
          invalidCount++;
          continue;
        }
        seen.add(key);
        validCount++;
      } catch {
        invalidCount++;
      }
    }
  }

  return { validCount, invalidCount };
}

export function AdminBulkUploadPanel({
  onOpenMaterialPage,
  onStatusNotice,
}: AdminBulkUploadPanelProps) {
  const { adminToken } = useAuth();
  const { refreshCatalog, findMaterialBySlugOrId } = useCatalog();

  const [sourceMode, setSourceMode] = useState<'urls' | 'zip'>('urls');
  const [urlsText, setUrlsText] = useState('');
  const [urlBatchName, setUrlBatchName] = useState('');
  const [storageMode, setStorageMode] = useState<BulkUrlStorageMode>('link-only');
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [autoPublish, setAutoPublish] = useState(true);
  const [defaultTag, setDefaultTag] = useState<string>('Auto');
  const [dateUploaded, setDateUploaded] = useState(() => new Date().toISOString().slice(0, 10));

  const [uploading, setUploading] = useState(false);
  const [uploadProgressPct, setUploadProgressPct] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [batches, setBatches] = useState<BulkUploadBatch[]>([]);
  const [loadingBatches, setLoadingBatches] = useState(true);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [showSkipped, setShowSkipped] = useState(false);

  const parsedUrlPreview = useMemo(() => previewBulkUrlInput(urlsText), [urlsText]);

  // Inline edit state for inspecting / publishing a 'ready' or 'failed' item
  const [editDraft, setEditDraft] = useState<{
    itemId: string;
    title: string;
    tag: string;
    category: MaterialType;
    subject: SubjectType;
    description: string;
  } | null>(null);

  const prevPublishedTotalRef = useRef<number>(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadBatches = useCallback(
    async (silent = false) => {
      if (!adminToken) return;
      if (!silent) setLoadingBatches(true);
      try {
        const resp = await fetch(apiUrl('/api/admin/bulk-upload/jobs'), {
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (!resp.ok) return;
        const data = (await resp.json()) as { batches?: BulkUploadBatch[] };
        const nextBatches = Array.isArray(data.batches) ? data.batches : [];
        setBatches(nextBatches);

        setSelectedBatchId((prev) => {
          if (prev && nextBatches.some((b) => b.batchId === prev)) return prev;
          return nextBatches[0]?.batchId || null;
        });

        const totalPublished = nextBatches.reduce((sum, b) => sum + b.publishedCount, 0);
        if (totalPublished > prevPublishedTotalRef.current) {
          prevPublishedTotalRef.current = totalPublished;
          void refreshCatalog();
        } else if (prevPublishedTotalRef.current === 0 && totalPublished > 0) {
          prevPublishedTotalRef.current = totalPublished;
        }
      } catch {
        // Non-fatal background refresh error
      } finally {
        if (!silent) setLoadingBatches(false);
      }
    },
    [adminToken, refreshCatalog],
  );

  useEffect(() => {
    void loadBatches(false);
  }, [loadBatches]);

  const hasActiveWork = useMemo(
    () => batches.some((b) => b.queuedCount > 0 || b.processingCount > 0),
    [batches],
  );

  useEffect(() => {
    if (!hasActiveWork || !adminToken) return;
    const timer = window.setInterval(() => {
      void loadBatches(true);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [adminToken, hasActiveWork, loadBatches]);

  const activeBatch = useMemo(
    () => batches.find((b) => b.batchId === selectedBatchId) || batches[0] || null,
    [batches, selectedBatchId],
  );

  const handleSelectZipFile = (file: File | null) => {
    setUploadError(null);
    if (!file) {
      setZipFile(null);
      return;
    }
    if (!file.name.toLowerCase().endsWith('.zip') && file.type !== 'application/zip') {
      setUploadError('Please select a valid .zip archive containing your PDFs.');
      setZipFile(null);
      return;
    }
    if (file.size > 200 * 1024 * 1024) {
      setUploadError('Selected ZIP archive exceeds the 200 MB upload limit.');
      setZipFile(null);
      return;
    }
    setZipFile(file);
  };

  const handleStartBulkUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) {
      setUploadError('Admin sign-in expired. Please sign in again.');
      return;
    }

    if (sourceMode === 'urls') {
      if (parsedUrlPreview.validCount === 0) {
        setUploadError('Please paste at least one valid public http:// or https:// PDF link.');
        return;
      }

      setUploadError(null);
      setUploading(true);
      setUploadProgressPct(0);

      try {
        const resp = await fetch(apiUrl('/api/admin/bulk-upload/urls'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            urlsText,
            batchName: urlBatchName.trim() || undefined,
            autoPublish,
            defaultTag,
            dateUploaded,
            storageMode,
          }),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          batch?: BulkUploadBatch;
          error?: string;
        };
        if (!resp.ok || !data.batch) {
          throw new Error(data.error || 'Unable to queue public PDF links.');
        }

        const createdBatch = data.batch;
        setBatches((prev) => [
          createdBatch,
          ...prev.filter((b) => b.batchId !== createdBatch.batchId),
        ]);
        setSelectedBatchId(createdBatch.batchId);
        setUrlsText('');
        setUrlBatchName('');
        onStatusNotice?.(
          `Queued ${createdBatch.totalFiles} public PDF link${createdBatch.totalFiles === 1 ? '' : 's'}. Server AI is inspecting each PDF and running autofill in the background.`,
        );
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : 'Unable to queue public PDF links.');
      } finally {
        setUploading(false);
      }
      return;
    }

    if (!zipFile) {
      setUploadError('Please choose a .zip file containing PDF documents.');
      return;
    }

    setUploadError(null);
    setUploading(true);
    setUploadProgressPct(0);

    try {
      const formData = new FormData();
      formData.append('zipFile', zipFile);
      formData.append('autoPublish', autoPublish ? 'true' : 'false');
      formData.append('defaultTag', defaultTag);
      formData.append('dateUploaded', dateUploaded);

      const createdBatch = await new Promise<BulkUploadBatch>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', apiUrl('/api/admin/bulk-upload'));
        xhr.setRequestHeader('Authorization', `Bearer ${adminToken}`);

        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable && ev.total > 0) {
            setUploadProgressPct(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
          }
        };

        xhr.onload = () => {
          let parsed: { batch?: BulkUploadBatch; error?: string } = {};
          try {
            parsed = JSON.parse(xhr.responseText || '{}') as {
              batch?: BulkUploadBatch;
              error?: string;
            };
          } catch {
            // Non-JSON error response
          }
          if (xhr.status >= 200 && xhr.status < 300 && parsed.batch) {
            setUploadProgressPct(100);
            resolve(parsed.batch);
          } else {
            reject(new Error(parsed.error || 'Unable to upload ZIP archive.'));
          }
        };

        xhr.onerror = () => reject(new Error('Network error while uploading ZIP archive.'));
        xhr.send(formData);
      });

      setBatches((prev) => [
        createdBatch,
        ...prev.filter((b) => b.batchId !== createdBatch.batchId),
      ]);
      setSelectedBatchId(createdBatch.batchId);
      setZipFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      onStatusNotice?.(
        `Queued ${createdBatch.totalFiles} PDF${createdBatch.totalFiles === 1 ? '' : 's'} from "${createdBatch.zipFilename}". Server AI autofill is now running in the background.`,
      );
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to start bulk upload.');
    } finally {
      setUploading(false);
    }
  };

  const handleRetryItem = async (batchId: string, itemId: string) => {
    if (!adminToken) return;
    setBusyActionId(itemId);
    setUploadError(null);
    try {
      const resp = await fetch(
        apiUrl(
          `/api/admin/bulk-upload/jobs/${encodeURIComponent(batchId)}/items/${encodeURIComponent(itemId)}/retry`,
        ),
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        },
      );
      const data = (await resp.json().catch(() => ({}))) as {
        batch?: BulkUploadBatch;
        error?: string;
      };
      if (!resp.ok || !data.batch) {
        throw new Error(data.error || 'Unable to retry PDF item.');
      }
      setBatches((prev) => prev.map((b) => (b.batchId === batchId ? data.batch! : b)));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to retry PDF item.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handlePublishItem = async (
    batchId: string,
    item: BulkUploadItem,
    overrides?: {
      title: string;
      tag: string;
      category: MaterialType;
      subject: SubjectType;
      description: string;
    },
  ) => {
    if (!adminToken) return;
    setBusyActionId(item.itemId);
    setUploadError(null);
    try {
      const resp = await fetch(
        apiUrl(
          `/api/admin/bulk-upload/jobs/${encodeURIComponent(batchId)}/items/${encodeURIComponent(item.itemId)}/publish`,
        ),
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(overrides || {}),
        },
      );
      const data = (await resp.json().catch(() => ({}))) as {
        batch?: BulkUploadBatch;
        material?: { title?: string };
        error?: string;
      };
      if (!resp.ok || !data.batch) {
        throw new Error(data.error || 'Unable to publish PDF item.');
      }
      setBatches((prev) => prev.map((b) => (b.batchId === batchId ? data.batch! : b)));
      setEditDraft(null);
      await refreshCatalog();
      onStatusNotice?.(`Published "${data.material?.title || item.originalFilename}" to Study Library.`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to publish PDF item.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handlePublishAllReady = async (batchId: string) => {
    if (!adminToken) return;
    setBusyActionId(`publish-all-${batchId}`);
    setUploadError(null);
    try {
      const resp = await fetch(
        apiUrl(`/api/admin/bulk-upload/jobs/${encodeURIComponent(batchId)}/publish-all`),
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        },
      );
      const data = (await resp.json().catch(() => ({}))) as {
        batch?: BulkUploadBatch;
        publishedCount?: number;
        error?: string;
      };
      if (!resp.ok || !data.batch) {
        throw new Error(data.error || 'Unable to publish ready items.');
      }
      setBatches((prev) => prev.map((b) => (b.batchId === batchId ? data.batch! : b)));
      await refreshCatalog();
      onStatusNotice?.(`Published ${data.publishedCount || 0} PDF(s) to Study Library.`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to publish ready items.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleDeleteBatch = async (batchId: string) => {
    if (!adminToken) return;
    setBusyActionId(`delete-${batchId}`);
    setUploadError(null);
    try {
      const resp = await fetch(apiUrl(`/api/admin/bulk-upload/jobs/${encodeURIComponent(batchId)}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!resp.ok) {
        const data = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || 'Unable to delete batch log.');
      }
      setBatches((prev) => {
        const next = prev.filter((b) => b.batchId !== batchId);
        if (selectedBatchId === batchId) {
          setSelectedBatchId(next[0]?.batchId || null);
        }
        return next;
      });
      onStatusNotice?.('Removed bulk upload batch history (published catalog PDFs remain live).');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to delete batch log.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleToggleInspect = (item: BulkUploadItem) => {
    if (expandedItemId === item.itemId) {
      setExpandedItemId(null);
      setEditDraft(null);
      return;
    }
    setExpandedItemId(item.itemId);
    if (item.status === 'ready' || item.status === 'failed') {
      const fallbackTitle = item.originalFilename.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
      setEditDraft({
        itemId: item.itemId,
        title: item.metadata?.title || fallbackTitle,
        tag: item.metadata?.tag || 'JEE',
        category: item.metadata?.category || 'Notes',
        subject: item.metadata?.subject || 'Physics',
        description:
          item.metadata?.description ||
          `Download ${fallbackTitle} PDF for JEE Main and JEE Advanced preparation.`,
      });
    } else {
      setEditDraft(null);
    }
  };

  const handleOpenPublishedMaterial = async (item: BulkUploadItem) => {
    const slugOrId = item.publishedSlug || item.publishedMaterialId;
    if (!slugOrId) return;
    let found = findMaterialBySlugOrId(slugOrId);
    if (!found) {
      await refreshCatalog();
      found = findMaterialBySlugOrId(slugOrId);
    }
    if (found) {
      onOpenMaterialPage(found);
    } else {
      window.history.pushState({}, '', `/download/${encodeURIComponent(slugOrId)}`);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const progressStats = useMemo(() => {
    if (!activeBatch || activeBatch.totalFiles === 0) {
      return { done: 0, pct: 0 };
    }
    const done =
      activeBatch.publishedCount + activeBatch.readyCount + activeBatch.failedCount;
    const pct = Math.round((done / activeBatch.totalFiles) * 100);
    return { done, pct };
  }, [activeBatch]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: ZIP Upload & Server Queue Configuration */}
        <form
          onSubmit={handleStartBulkUpload}
          className="lg:col-span-5 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-5 sm:p-6 space-y-5"
        >
          <div className="border-b border-[#E7E5E4] dark:border-[#352C26] pb-4 space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
              <FolderArchive className="w-3.5 h-3.5" aria-hidden="true" />
              Server-Side Background Queue
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#1C1917] dark:text-[#F5F0EB]">
              {sourceMode === 'urls' ? 'Bulk AI Autofill from Public PDF Links' : 'Bulk Upload PDFs via ZIP'}
            </h2>
            <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
              {sourceMode === 'urls'
                ? 'Paste up to 100 public PDF links (Google Drive, Docs, Dropbox, GitHub, or direct PDF URLs). Our server fetches each PDF, inspects its actual pages natively, and runs Gemini AI Agent autofill with automatic key fallback in the background.'
                : 'Upload one .zip containing up to 100 PDFs. Our server extracts each PDF and runs Gemini AI Agent autofill with automatic multi-key fallback in the background—even if you close your browser or laptop.'}
            </p>

            {/* Input Source Switcher */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setSourceMode('urls');
                  setUploadError(null);
                }}
                className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  sourceMode === 'urls'
                    ? 'bg-[#EA580C] text-white'
                    : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                Public PDF Links
              </button>
              <button
                type="button"
                onClick={() => {
                  setSourceMode('zip');
                  setUploadError(null);
                }}
                className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  sourceMode === 'zip'
                    ? 'bg-[#EA580C] text-white'
                    : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                }`}
              >
                <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                ZIP Archive
              </button>
            </div>
          </div>

          {uploadError && (
            <div
              role="alert"
              className="p-3.5 text-xs font-medium text-red-800 dark:text-red-200 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl break-words [overflow-wrap:anywhere]"
            >
              {uploadError}
            </div>
          )}

          {sourceMode === 'urls' ? (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="bulk-urls-input"
                    className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB]"
                  >
                    Public PDF Links (1 per line · up to 100)
                  </label>
                  <span className="font-mono text-[11px] text-[#C2410C] dark:text-[#FB923C] tabular-nums">
                    {parsedUrlPreview.validCount} valid
                    {parsedUrlPreview.invalidCount > 0
                      ? ` · ${parsedUrlPreview.invalidCount} skipped`
                      : ''}
                  </span>
                </div>
                <textarea
                  id="bulk-urls-input"
                  rows={6}
                  value={urlsText}
                  onChange={(e) => {
                    setUrlsText(e.target.value);
                    if (uploadError) setUploadError(null);
                  }}
                  placeholder={
                    'https://drive.google.com/file/d/1ABC.../view?usp=sharing\nElectrostatics Notes | https://example.com/jee/electrostatics.pdf\nhttps://github.com/org/repo/blob/main/physics/optics.pdf'
                  }
                  className="w-full px-3.5 py-2.5 font-mono text-xs bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FDBA74] dark:border-[#4A3325] rounded-2xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#78716C] focus:outline-none focus:border-[#EA580C] leading-relaxed"
                />
                <p className="mt-1.5 text-[11px] text-[#57534E] dark:text-[#B8ACA3]">
                  Optional title hint format: <span className="font-mono">Topic Name | https://...</span>.
                  Supports files up to 60 MB for content inspection.
                </p>
              </div>

              <div>
                <label
                  htmlFor="bulk-url-batch-name"
                  className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
                >
                  Batch Label (Optional)
                </label>
                <input
                  id="bulk-url-batch-name"
                  type="text"
                  value={urlBatchName}
                  onChange={(e) => setUrlBatchName(e.target.value)}
                  placeholder="e.g. Physics PYQs & Drive Pack"
                  className="w-full min-h-[40px] px-3.5 py-2 text-xs bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div className="space-y-2">
                <span className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB]">
                  Student Download Delivery
                </span>
                <div className="grid grid-cols-2 gap-2 p-1 bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] rounded-xl">
                  <button
                    type="button"
                    onClick={() => setStorageMode('link-only')}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      storageMode === 'link-only'
                        ? 'bg-[#EA580C] text-white'
                        : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                    }`}
                  >
                    Public Link (&gt;10 MB OK)
                  </button>
                  <button
                    type="button"
                    onClick={() => setStorageMode('attach-if-under-10mb')}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      storageMode === 'attach-if-under-10mb'
                        ? 'bg-[#EA580C] text-white'
                        : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                    }`}
                  >
                    Host Copy if ≤ 10 MB
                  </button>
                </div>
                <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3]">
                  {storageMode === 'link-only'
                    ? 'Inspects PDF contents for AI metadata, then links students directly to your public PDF URL.'
                    : 'Stores a local server copy when the PDF is ≤ 10 MB, and falls back to the public URL for larger files.'}
                </p>
              </div>
            </div>
          ) : (
            /* ZIP File Dropzone */
            <div>
              <label
                htmlFor="bulk-zip-input"
                className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
              >
                Select ZIP Archive (Max 200 MB · 10 MB per PDF)
              </label>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const dropped = e.dataTransfer.files?.[0] || null;
                  handleSelectZipFile(dropped);
                }}
                className={`border border-dashed rounded-2xl p-4 transition-colors space-y-3 ${
                  dragOver
                    ? 'border-[#EA580C] bg-[#FFF7ED] dark:bg-[#261F1B]'
                    : 'border-[#FDBA74] dark:border-[#4A3325] bg-[#FFFBF7] dark:bg-[#120F0D]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] flex items-center justify-center text-[#EA580C] dark:text-[#FB923C] shrink-0">
                    <Archive className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <input
                    ref={fileInputRef}
                    id="bulk-zip-input"
                    type="file"
                    accept=".zip,application/zip,application/x-zip-compressed"
                    onChange={(e) => handleSelectZipFile(e.target.files?.[0] || null)}
                    className="text-xs text-[#57534E] dark:text-[#B8ACA3] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[#FED7AA] dark:file:border-[#4A3325] file:text-xs file:font-semibold file:bg-[#FFF7ED] dark:file:bg-[#261F1B] file:text-[#C2410C] dark:file:text-[#FB923C] hover:file:bg-[#FFEDD5] cursor-pointer w-full"
                  />
                </div>
                {zipFile ? (
                  <p className="font-mono text-[11px] text-[#C2410C] dark:text-[#FB923C] tabular-nums">
                    Ready: {zipFile.name} ({formatBytes(zipFile.size)})
                  </p>
                ) : (
                  <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3]">
                    Tip: Nested folders inside the ZIP (e.g. Physics/Mechanics/) give AI extra
                    subject context.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Delivery Mode Toggle */}
          <div className="space-y-2">
            <span className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB]">
              After AI Autofill Finishes Each PDF
            </span>
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] rounded-xl">
              <button
                type="button"
                onClick={() => setAutoPublish(true)}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  autoPublish
                    ? 'bg-[#EA580C] text-white'
                    : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                }`}
              >
                Auto-Publish Live
              </button>
              <button
                type="button"
                onClick={() => setAutoPublish(false)}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  !autoPublish
                    ? 'bg-[#EA580C] text-white'
                    : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                }`}
              >
                Stage for Review
              </button>
            </div>
            <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3]">
              {autoPublish
                ? 'Each PDF goes live in Study Library immediately after AI finishes filling its details.'
                : 'Each PDF pauses in Ready state so you can review or edit AI fields before publishing.'}
            </p>
          </div>

          {/* Default Tag & Upload Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="bulk-default-tag"
                className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
              >
                Exam Tag
              </label>
              <select
                id="bulk-default-tag"
                value={defaultTag}
                onChange={(e) => setDefaultTag(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 text-xs bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
              >
                {DEFAULT_TAG_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === 'Auto' ? 'Auto (AI Detects)' : opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="bulk-upload-date"
                className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
              >
                Date Uploaded
              </label>
              <input
                id="bulk-upload-date"
                type="date"
                required
                value={dateUploaded}
                onChange={(e) => setDateUploaded(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 text-xs bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
              />
            </div>
          </div>

          {uploading && sourceMode === 'zip' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                <span>Uploading ZIP to server...</span>
                <span className="font-mono tabular-nums">{uploadProgressPct}%</span>
              </div>
              <div className="h-2 w-full bg-[#FFF7ED] dark:bg-[#261F1B] rounded-full overflow-hidden border border-[#FED7AA] dark:border-[#4A3325]">
                <div
                  className="h-full bg-[#EA580C] transition-all duration-150"
                  style={{ width: `${uploadProgressPct}%` }}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={
              uploading || (sourceMode === 'zip' ? !zipFile : parsedUrlPreview.validCount === 0)
            }
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-2xl shadow-sm disabled:opacity-60 transition-colors cursor-pointer"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                {sourceMode === 'urls'
                  ? 'Queueing Public PDF Links...'
                  : 'Uploading & Extracting ZIP...'}
              </>
            ) : sourceMode === 'urls' ? (
              <>
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                Start Background Link Autofill
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" aria-hidden="true" />
                Start Background Bulk Upload
              </>
            )}
          </button>
        </form>

        {/* Right: Active Batch Status & Recent Batches */}
        <div className="lg:col-span-7 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E5E4] dark:border-[#352C26] pb-4">
            <div>
              <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                Background AI Autofill Progress
              </p>
              <h3 className="mt-1 font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                {activeBatch ? activeBatch.zipFilename : 'No Bulk Batches Queued Yet'}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              {batches.length > 1 && (
                <select
                  aria-label="Select bulk upload batch"
                  value={activeBatch?.batchId || ''}
                  onChange={(e) => {
                    setSelectedBatchId(e.target.value);
                    setExpandedItemId(null);
                    setEditDraft(null);
                  }}
                  className="min-h-[38px] max-w-[200px] px-3 py-1.5 text-xs bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] truncate"
                >
                  {batches.map((b) => (
                    <option key={b.batchId} value={b.batchId}>
                      {b.zipFilename} ({b.totalFiles} {b.batchType === 'urls' ? 'links' : 'PDFs'})
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={() => void loadBatches(false)}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] rounded-xl cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingBatches ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>

          {!activeBatch ? (
            <div className="py-12 px-4 text-center space-y-3 border border-dashed border-[#E7E5E4] dark:border-[#352C26] rounded-2xl bg-[#FFFBF7] dark:bg-[#120F0D]">
              <Sparkles
                className="w-8 h-8 mx-auto text-[#EA580C] dark:text-[#FB923C]"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0EB]">
                Paste public PDF links or upload a ZIP to autofill in the background
              </p>
              <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] max-w-md mx-auto leading-relaxed">
                Each PDF is fetched and inspected natively on the server via Gemini AI Agent with automatic key rotation. Close your laptop anytime after submitting—background autofill keeps running and saves every completed material automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Batch Meta & Safe-to-Close Notice */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E] dark:text-[#B8ACA3]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[#1C1917] dark:text-[#F5F0EB]">
                    {getBatchStatusLabel(activeBatch.status)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {activeBatch.batchType === 'urls'
                      ? activeBatch.zipSizeBytes > 0
                        ? `${activeBatch.totalFiles} Links · ${formatBytes(activeBatch.zipSizeBytes)} inspected`
                        : `${activeBatch.totalFiles} Public Links`
                      : formatBytes(activeBatch.zipSizeBytes)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {activeBatch.autoPublish ? 'Auto-Publish Enabled' : 'Review Before Publish'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {new Date(activeBatch.createdAtMs).toLocaleString()}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={busyActionId === `delete-${activeBatch.batchId}`}
                  onClick={() => void handleDeleteBatch(activeBatch.batchId)}
                  aria-label={`Delete batch ${activeBatch.zipFilename}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 dark:text-red-400 hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Clear Batch
                </button>
              </div>

              {/* KPI Count Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div className="p-3 bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl">
                  <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3]">Total PDFs</p>
                  <p className="mt-0.5 font-mono text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
                    {activeBatch.totalFiles}
                  </p>
                </div>
                <div className="p-3 bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl">
                  <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3]">Queued</p>
                  <p className="mt-0.5 font-mono text-lg font-bold text-[#57534E] dark:text-[#B8ACA3] tabular-nums">
                    {activeBatch.queuedCount}
                  </p>
                </div>
                <div className="p-3 bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl">
                  <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3]">Autofilling</p>
                  <p className="mt-0.5 font-mono text-lg font-bold text-[#EA580C] dark:text-[#FB923C] tabular-nums">
                    {activeBatch.processingCount}
                  </p>
                </div>
                <div className="p-3 bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl">
                  <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3]">
                    {activeBatch.autoPublish ? 'Published' : 'Ready / Live'}
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {activeBatch.publishedCount + activeBatch.readyCount}
                  </p>
                </div>
                <div className="p-3 bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl">
                  <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3]">Failed</p>
                  <p className="mt-0.5 font-mono text-lg font-bold text-red-700 dark:text-red-400 tabular-nums">
                    {activeBatch.failedCount}
                  </p>
                </div>
              </div>

              {/* Overall Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#57534E] dark:text-[#B8ACA3]">
                    {activeBatch.queuedCount > 0 || activeBatch.processingCount > 0
                      ? 'Safe to close laptop — server worker will finish remaining PDFs automatically.'
                      : 'All PDFs in this batch have finished processing.'}
                  </span>
                  <span className="font-mono font-semibold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
                    {progressStats.done}/{activeBatch.totalFiles} ({progressStats.pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full bg-[#FFF7ED] dark:bg-[#261F1B] rounded-full overflow-hidden border border-[#FED7AA] dark:border-[#4A3325]">
                  <div
                    className="h-full bg-[#EA580C] transition-all duration-300"
                    style={{ width: `${progressStats.pct}%` }}
                  />
                </div>
              </div>

              {/* Bulk Actions / Skipped Notice */}
              {(activeBatch.readyCount > 0 || activeBatch.skippedEntries.length > 0) && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  {activeBatch.skippedEntries.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setShowSkipped((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:underline cursor-pointer"
                    >
                      {activeBatch.skippedEntries.length} non-PDF, invalid, or oversized item(s) skipped
                      {showSkipped ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  ) : (
                    <span />
                  )}

                  {activeBatch.readyCount > 0 && (
                    <button
                      type="button"
                      disabled={busyActionId === `publish-all-${activeBatch.batchId}`}
                      onClick={() => void handlePublishAllReady(activeBatch.batchId)}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl disabled:opacity-60 whitespace-nowrap cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      Publish All Ready ({activeBatch.readyCount})
                    </button>
                  )}
                </div>
              )}

              {showSkipped && activeBatch.skippedEntries.length > 0 && (
                <div className="p-3.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-2xl text-xs space-y-1">
                  <p className="font-semibold text-amber-900 dark:text-amber-200">
                    Skipped Entries:
                  </p>
                  <ul className="space-y-0.5 text-amber-800 dark:text-amber-300">
                    {activeBatch.skippedEntries.map((entry, idx) => (
                      <li key={`${entry.name}-${idx}`} className="font-mono text-[11px] break-all">
                        {entry.name} — {entry.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Per-PDF Queue Table */}
      {activeBatch && (
        <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl overflow-hidden">
          <div className="px-5 py-4 bg-[#FFF7ED] dark:bg-[#261F1B] border-b border-[#FED7AA] dark:border-[#352C26] flex items-center justify-between gap-3">
            <h3 className="font-display text-base font-bold text-[#1C1917] dark:text-[#F5F0EB]">
              {activeBatch.batchType === 'urls'
                ? `Public PDF Links in "${activeBatch.zipFilename}"`
                : `Extracted PDFs in "${activeBatch.zipFilename}"`}
            </h3>
            <span className="font-mono text-xs text-[#57534E] dark:text-[#B8ACA3] tabular-nums">
              {activeBatch.items.length}{' '}
              {activeBatch.batchType === 'urls' ? 'link' : 'file'}
              {activeBatch.items.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFFBF7] dark:bg-[#17120F] text-[#57534E] dark:text-[#B8ACA3] border-b border-[#FED7AA] dark:border-[#352C26]">
                <tr>
                  <th scope="col" className="px-5 py-3.5 font-semibold">
                    PDF Source
                  </th>
                  <th scope="col" className="px-4 py-3.5 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3.5 font-semibold">
                    AI Autofilled Details
                  </th>
                  <th scope="col" className="px-4 py-3.5 font-semibold">
                    Size / Pages
                  </th>
                  <th scope="col" className="px-5 py-3.5 font-semibold text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E5E4] dark:divide-[#352C26]">
                {activeBatch.items.map((item) => {
                  const isExpanded = expandedItemId === item.itemId;
                  return (
                    <React.Fragment key={item.itemId}>
                      <tr className="hover:bg-[#FFF7ED]/50 dark:hover:bg-[#261F1B]/60 transition-colors">
                        <td className="px-5 py-3.5 font-semibold text-[#1C1917] dark:text-[#F5F0EB]">
                          <div className="flex items-start gap-2">
                            {item.sourceType === 'url' ? (
                              <Link2
                                className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C] shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                            ) : (
                              <FileText
                                className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C] shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                            )}
                            <div className="min-w-0">
                              <div className="break-words">{item.originalFilename}</div>
                              {item.sourceUrl && (
                                <a
                                  href={item.sourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 max-w-[260px] truncate text-[11px] font-mono font-normal text-[#C2410C] dark:text-[#FB923C] hover:underline"
                                  title={item.sourceUrl}
                                >
                                  <span className="truncate">{item.sourceUrl}</span>
                                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                                </a>
                              )}
                              {item.folderHint && item.folderHint !== item.titleHint && (
                                <div className="text-[11px] font-normal text-[#57534E] dark:text-[#B8ACA3]">
                                  Folder: {item.folderHint}
                                </div>
                              )}
                              {item.titleHint && (
                                <div className="text-[11px] font-normal text-[#57534E] dark:text-[#B8ACA3]">
                                  Hint: {item.titleHint}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {item.status === 'queued' && (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[#57534E] dark:text-[#B8ACA3]">
                              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                              Queued
                            </span>
                          )}
                          {item.status === 'processing' && (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[#EA580C] dark:text-[#FB923C]">
                              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                              {item.sourceType === 'url'
                                ? 'Inspecting Link & AI...'
                                : 'AI Autofilling...'}
                            </span>
                          )}
                          {item.status === 'ready' && (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[#C2410C] dark:text-[#FB923C]">
                              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                              Ready to Publish
                            </span>
                          )}
                          {item.status === 'published' && (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Published
                            </span>
                          )}
                          {item.status === 'failed' && (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-red-700 dark:text-red-400">
                              <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              Failed
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          {item.metadata ? (
                            <div>
                              <div className="font-semibold text-[#1C1917] dark:text-[#F5F0EB]">
                                {item.metadata.title}
                              </div>
                              <div className="text-[11px] text-[#57534E] dark:text-[#B8ACA3] flex flex-wrap items-center gap-1.5">
                                <span>{item.metadata.category}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-[#C2410C] dark:text-[#FB923C]">
                                  {item.metadata.subject === 'All'
                                    ? 'All Subjects'
                                    : item.metadata.subject}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{item.metadata.tag}</span>
                                {(item.providerUsed === 'gemini' || item.providerUsed === 'groq') &&
                                  (item.geminiKeyLabel || item.groqKeyLabel) && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
                                        {item.providerUsed === 'gemini' ? 'Gemini' : 'Groq'}:{' '}
                                        {item.geminiKeyLabel || item.groqKeyLabel}
                                        {item.fallbackUsed ? ' (auto-fallback)' : ''}
                                      </span>
                                    </>
                                  )}
                              </div>
                            </div>
                          ) : item.status === 'failed' ? (
                            <span className="text-[11px] text-red-700 dark:text-red-400 break-words [overflow-wrap:anywhere]">
                              {item.error || 'AI autofill could not process this PDF.'}
                            </span>
                          ) : (
                            <span className="text-[11px] text-[#57534E] dark:text-[#B8ACA3]">
                              Waiting for background AI classification...
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 font-mono text-[#57534E] dark:text-[#B8ACA3] tabular-nums whitespace-nowrap">
                          {item.sizeBytes > 0 ? formatBytes(item.sizeBytes) : 'Pending fetch'}
                          {item.totalPages ? ` · ${item.totalPages}p` : ''}
                        </td>

                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleInspect(item)}
                              aria-label={`Inspect details for ${item.originalFilename}`}
                              className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 font-semibold text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB] border border-[#E7E5E4] dark:border-[#352C26] rounded-lg cursor-pointer"
                            >
                              {isExpanded ? 'Hide' : 'Details'}
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>

                            {item.status === 'failed' && (
                              <button
                                type="button"
                                disabled={busyActionId === item.itemId}
                                onClick={() => void handleRetryItem(activeBatch.batchId, item.itemId)}
                                className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 font-semibold text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] rounded-lg disabled:opacity-60 cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                Retry AI
                              </button>
                            )}

                            {item.status === 'ready' && (
                              <button
                                type="button"
                                disabled={busyActionId === item.itemId}
                                onClick={() => void handlePublishItem(activeBatch.batchId, item)}
                                className="inline-flex items-center gap-1 min-h-[34px] px-3 py-1 font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-lg disabled:opacity-60 cursor-pointer"
                              >
                                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                                Publish
                              </button>
                            )}

                            {item.status === 'published' && item.publishedSlug && (
                              <button
                                type="button"
                                onClick={() => void handleOpenPublishedMaterial(item)}
                                className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline cursor-pointer"
                              >
                                Open Page
                                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[#FFFBF7] dark:bg-[#17120F]">
                          <td colSpan={5} className="px-6 py-4 space-y-4">
                            {item.metadata && item.status === 'published' && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                                <div className="space-y-2">
                                  <p className="font-bold text-[#C2410C] dark:text-[#FB923C]">
                                    AI Description &amp; SEO
                                  </p>
                                  <p className="text-[#1C1917] dark:text-[#F5F0EB] leading-relaxed">
                                    {item.metadata.description}
                                  </p>
                                  <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3]">
                                    SEO Title: {item.metadata.seoTitle}
                                  </p>
                                  <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3]">
                                    SEO Desc: {item.metadata.seoDescription}
                                  </p>
                                </div>
                                <div className="space-y-2">
                                  <p className="font-bold text-[#C2410C] dark:text-[#FB923C]">
                                    Highlights &amp; Chapters
                                  </p>
                                  <ul className="list-disc pl-4 space-y-1 text-[#57534E] dark:text-[#B8ACA3]">
                                    {item.metadata.highlights.map((h, hIdx) => (
                                      <li key={`${h}-${hIdx}`}>{h}</li>
                                    ))}
                                  </ul>
                                  {item.metadata.chapterRows.length > 0 && (
                                    <div className="pt-1 space-y-1 text-[11px] text-[#57534E] dark:text-[#B8ACA3]">
                                      {item.metadata.chapterRows.map((row, rIdx) => (
                                        <div key={`${row.volume}-${rIdx}`}>
                                          <strong className="text-[#1C1917] dark:text-[#F5F0EB]">
                                            {row.volume}:
                                          </strong>{' '}
                                          {row.chapters}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}

                            {(item.status === 'ready' || item.status === 'failed') &&
                              editDraft &&
                              editDraft.itemId === item.itemId && (
                                <div className="space-y-3">
                                  <p className="text-xs font-bold text-[#C2410C] dark:text-[#FB923C]">
                                    {item.status === 'failed'
                                      ? 'Edit Metadata Manually & Publish (or click Retry AI above)'
                                      : 'Review / Edit AI Autofilled Metadata Before Publishing'}
                                  </p>
                                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                                    <div className="md:col-span-2">
                                      <label className="block text-[11px] font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1">
                                        Title
                                      </label>
                                      <input
                                        type="text"
                                        value={editDraft.title}
                                        onChange={(e) =>
                                          setEditDraft({ ...editDraft, title: e.target.value })
                                        }
                                        className="w-full min-h-[38px] px-3 py-1.5 text-xs bg-white dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-lg text-[#1C1917] dark:text-[#F5F0EB]"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1">
                                        Category
                                      </label>
                                      <select
                                        value={editDraft.category}
                                        onChange={(e) =>
                                          setEditDraft({
                                            ...editDraft,
                                            category: e.target.value as MaterialType,
                                          })
                                        }
                                        className="w-full min-h-[38px] px-3 py-1.5 text-xs bg-white dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-lg text-[#1C1917] dark:text-[#F5F0EB]"
                                      >
                                        {CATEGORY_OPTIONS.map((c) => (
                                          <option key={c} value={c}>
                                            {c}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1">
                                        Subject
                                      </label>
                                      <select
                                        value={editDraft.subject}
                                        onChange={(e) =>
                                          setEditDraft({
                                            ...editDraft,
                                            subject: e.target.value as SubjectType,
                                          })
                                        }
                                        className="w-full min-h-[38px] px-3 py-1.5 text-xs bg-white dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-lg text-[#1C1917] dark:text-[#F5F0EB]"
                                      >
                                        {SUBJECT_OPTIONS.map((s) => (
                                          <option key={s} value={s}>
                                            {s}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                                    <div>
                                      <label className="block text-[11px] font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1">
                                        Tag
                                      </label>
                                      <select
                                        value={editDraft.tag}
                                        onChange={(e) =>
                                          setEditDraft({ ...editDraft, tag: e.target.value })
                                        }
                                        className="w-full min-h-[38px] px-3 py-1.5 text-xs bg-white dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-lg text-[#1C1917] dark:text-[#F5F0EB]"
                                      >
                                        {TAG_OPTIONS.map((t) => (
                                          <option key={t} value={t}>
                                            {t}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                    <div className="md:col-span-3">
                                      <label className="block text-[11px] font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1">
                                        Description
                                      </label>
                                      <input
                                        type="text"
                                        value={editDraft.description}
                                        onChange={(e) =>
                                          setEditDraft({
                                            ...editDraft,
                                            description: e.target.value,
                                          })
                                        }
                                        className="w-full min-h-[38px] px-3 py-1.5 text-xs bg-white dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-lg text-[#1C1917] dark:text-[#F5F0EB]"
                                      />
                                    </div>
                                  </div>

                                  <div className="flex justify-end">
                                    <button
                                      type="button"
                                      disabled={busyActionId === item.itemId}
                                      onClick={() =>
                                        void handlePublishItem(activeBatch.batchId, item, {
                                          title: editDraft.title,
                                          tag: editDraft.tag,
                                          category: editDraft.category,
                                          subject: editDraft.subject,
                                          description: editDraft.description,
                                        })
                                      }
                                      className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl disabled:opacity-60 cursor-pointer"
                                    >
                                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                                      Save &amp; Publish to Library
                                    </button>
                                  </div>
                                </div>
                              )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
