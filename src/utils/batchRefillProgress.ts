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

export interface BatchRefillJobSummary {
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
  recentOutcomes?: BatchRefillItemOutcome[];
  errors?: Array<{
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

export function formatBatchRefillProgress(job: BatchRefillJobSummary): FormattedBatchRefillProgress {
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
      : 'Gemini AI Batch Refill Complete';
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

export function formatElapsedDuration(startedAtMs?: number, endedAtMs?: number, nowMs = Date.now()): string {
  if (!startedAtMs || startedAtMs <= 0) return '0s';
  const targetEnd = endedAtMs && endedAtMs >= startedAtMs ? endedAtMs : nowMs;
  const totalSeconds = Math.max(0, Math.floor((targetEnd - startedAtMs) / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}
