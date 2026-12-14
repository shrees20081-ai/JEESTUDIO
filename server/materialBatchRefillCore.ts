import type { AutofillMaterialMetadata } from './materialAutofillCore.ts';

export type BatchRefillScope = 'all' | 'incomplete';

export type BatchRefillStatus =
  | 'idle'
  | 'running'
  | 'completed'
  | 'completed_with_errors';

export type BatchRefillItemStatus = 'updated' | 'skipped' | 'failed';

export type BatchRefillStage =
  | 'preparing'
  | 'fetching_pdf'
  | 'analyzing_ai'
  | 'retrying_rate_limit'
  | 'saving'
  | 'complete';

export interface BatchRefillActiveItem {
  materialId: string;
  title: string;
  stage: Exclude<BatchRefillStage, 'complete'>;
  message: string;
  startedAtMs: number;
}

export interface BatchRefillItemOutcome {
  materialId: string;
  previousTitle: string;
  newTitle: string;
  subject: string;
  materialType: string;
  status: BatchRefillItemStatus;
  modelUsed?: string;
  keyLabel?: string;
  sentPages?: number;
  totalPages?: number;
  error?: string;
  updatedAtMs: number;
}

export interface BatchRefillJobState {
  jobId: string;
  status: BatchRefillStatus;
  scope: BatchRefillScope;
  total: number;
  processed: number;
  updated: number;
  skipped: number;
  failed: number;
  currentMaterialId?: string;
  currentTitle?: string;
  currentStage?: BatchRefillStage;
  currentStepMessage?: string;
  activeItems?: BatchRefillActiveItem[];
  startedAtMs?: number;
  completedAtMs?: number;
  recentOutcomes: BatchRefillItemOutcome[];
  errors: Array<{
    materialId: string;
    title: string;
    error: string;
  }>;
}

export interface FormattedBatchRefillProgress {
  percentage: number;
  remaining: number;
  stageLabel: string;
  headline: string;
  statusMessage: string;
}

const STAGE_LABEL_MAP: Record<BatchRefillStage, string> = {
  preparing: 'Preparing Batch',
  fetching_pdf: 'Loading PDF',
  analyzing_ai: 'Gemini AI Analysis',
  retrying_rate_limit: 'Rate-Limit Cooldown',
  saving: 'Saving Metadata',
  complete: 'Finished',
};

export function formatBatchRefillProgress(job: BatchRefillJobState): FormattedBatchRefillProgress {
  const safeTotal = Math.max(0, job.total || 0);
  const safeProcessed = Math.min(safeTotal, Math.max(0, job.processed || 0));
  const remaining = Math.max(0, safeTotal - safeProcessed);
  const percentage =
    safeTotal === 0
      ? job.status === 'completed' || job.status === 'completed_with_errors'
        ? 100
        : 0
      : Math.min(100, Math.round((safeProcessed / safeTotal) * 100));

  const stage: BatchRefillStage =
    job.currentStage || (job.status === 'running' ? 'analyzing_ai' : 'complete');
  const stageLabel = STAGE_LABEL_MAP[stage] || 'Processing';

  if (job.status === 'idle') {
    return {
      percentage: 0,
      remaining: 0,
      stageLabel: 'Idle',
      headline: 'Gemini AI Batch Refill Ready',
      statusMessage: 'Click Re-fill All with AI to inspect PDFs and refresh catalog metadata.',
    };
  }

  if (job.status === 'running') {
    const headline = `Gemini AI is refilling uploaded PDFs (${safeProcessed} of ${safeTotal})`;
    const statusMessage =
      job.currentStepMessage?.trim() ||
      (job.currentTitle
        ? `Analyzing "${job.currentTitle}" with Gemini AI...`
        : 'Preparing uploaded materials for Gemini AI inspection...');
    return {
      percentage,
      remaining,
      stageLabel,
      headline,
      statusMessage,
    };
  }

  const headline =
    job.status === 'completed_with_errors'
      ? `Gemini AI Batch Refill finished with ${job.failed} issue${job.failed === 1 ? '' : 's'}`
      : `Gemini AI Batch Refill Complete`;
  const statusMessage =
    job.currentStepMessage?.trim() ||
    `Updated ${job.updated} of ${safeTotal} uploaded materials${
      job.failed > 0 ? ` (${job.failed} failed)` : ''
    }.`;

  return {
    percentage: safeTotal === 0 ? 100 : percentage,
    remaining: 0,
    stageLabel: 'Finished',
    headline,
    statusMessage,
  };
}

export interface RefillableMaterialLike {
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

export function createIdleBatchRefillJob(): BatchRefillJobState {
  return {
    jobId: 'idle',
    status: 'idle',
    scope: 'all',
    total: 0,
    processed: 0,
    updated: 0,
    skipped: 0,
    failed: 0,
    activeItems: [],
    recentOutcomes: [],
    errors: [],
  };
}

const NON_PHYSICS_TITLE_HINT =
  /\b(vector|geometry|calculus|binomial|permutation|combination|matrix|matrices|determinant|complex number|quadratic|trigonometry|algebra|differential|integral|limit|continuity|sequence|series|statistics|probability|sets|relations|conic|parabola|ellipse|hyperbola|hydrocarbon|organic|inorganic|coordination|chemical|equilibrium|redox|electrochemistry|halogen|block elements|biomolecule|aldehyde|ketone|amine|carboxylic|alcohol|phenol|ether|thermo|kinetics|atomic structure|periodic)\b/i;

export function needsGeminiMetadataRefill(material: RefillableMaterialLike): boolean {
  if (!material.chapterRows || material.chapterRows.length === 0) return true;
  if (!material.description || material.description.trim().length < 100) return true;
  if (!material.seoTitle || !material.seoDescription) return true;
  if (/^\d{2}\s+/.test(material.title.trim())) return true;
  if (
    material.materialType === 'Previous Year Papers' &&
    /^jee mains?\s+(?:april\s+|january\s+)?202\d\s+paper\s+[12]$/i.test(material.title.trim())
  ) {
    return true;
  }
  if (material.subject === 'Physics' && NON_PHYSICS_TITLE_HINT.test(material.title)) {
    return true;
  }
  return false;
}

export function selectAdminMaterialsForRefill<T extends RefillableMaterialLike>(
  materials: T[],
  scope: BatchRefillScope,
  materialIds?: string[],
): T[] {
  if (Array.isArray(materialIds) && materialIds.length > 0) {
    const allowed = new Set(materialIds.map((id) => id.trim()).filter(Boolean));
    return materials.filter((m) => allowed.has(m.materialId));
  }
  if (scope === 'incomplete') {
    return materials.filter((m) => needsGeminiMetadataRefill(m));
  }
  return [...materials];
}

export function deriveExamTrackFromTag(tag: string): 'JEE Main' | 'JEE Advanced' | 'Both' {
  const lower = tag.toLowerCase();
  if (lower.includes('advanced') && !lower.includes('main')) return 'JEE Advanced';
  if (lower.includes('main') && !lower.includes('advanced')) return 'JEE Main';
  return 'Both';
}

export function mergeRefilledMaterialMetadata<T extends RefillableMaterialLike>(
  existing: T,
  metadata: AutofillMaterialMetadata,
  opts?: { totalPages?: number; nowMs?: number },
): T {
  const cleanTitle = metadata.title.trim().slice(0, 160) || existing.title;
  const cleanTag = metadata.tag.trim().slice(0, 40) || existing.tag || 'JEE';
  const chapterRows = (metadata.chapterRows || []).slice(0, 50);
  const totalPages =
    typeof opts?.totalPages === 'number' && Number.isFinite(opts.totalPages) && opts.totalPages > 0
      ? Math.min(2000, Math.round(opts.totalPages))
      : existing.pageCount;

  return {
    ...existing,
    title: cleanTitle,
    tag: cleanTag,
    materialType: metadata.category,
    subject: metadata.subject,
    examTrack: deriveExamTrackFromTag(cleanTag),
    description: metadata.description.trim().slice(0, 600) || existing.description,
    highlights: (metadata.highlights || []).slice(0, 30),
    chapterRows: chapterRows.length > 0 ? chapterRows : existing.chapterRows,
    seoTitle: metadata.seoTitle ? metadata.seoTitle.trim().slice(0, 120) : existing.seoTitle,
    seoDescription: metadata.seoDescription
      ? metadata.seoDescription.trim().slice(0, 180)
      : existing.seoDescription,
    pageCount: totalPages,
    updatedAtMs: opts?.nowMs ?? Date.now(),
  };
}
