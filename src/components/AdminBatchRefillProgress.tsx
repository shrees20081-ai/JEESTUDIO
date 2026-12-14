import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  FileSearch,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import {
  BatchRefillJobSummary,
  formatBatchRefillProgress,
  formatElapsedDuration,
} from '../utils/batchRefillProgress';

interface AdminBatchRefillProgressProps {
  job: BatchRefillJobSummary | null;
  starting: boolean;
  onDismiss: () => void;
}

const STAGE_BADGE_STYLES: Record<string, string> = {
  preparing: 'bg-[#FFF7ED] dark:bg-[#261F1B] text-[#C2410C] dark:text-[#FB923C] border-[#FED7AA] dark:border-[#4A3325]',
  fetching_pdf: 'bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-900',
  analyzing_ai: 'bg-[#FFEDD5] dark:bg-[#2E2118] text-[#C2410C] dark:text-[#FDBA74] border-[#FDBA74] dark:border-[#6B3E21]',
  retrying_rate_limit: 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-900',
  saving: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900',
  complete: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900',
};

export function AdminBatchRefillProgress({
  job,
  starting,
  onDismiss,
}: AdminBatchRefillProgressProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  const isRunning = job?.status === 'running';

  useEffect(() => {
    if (!isRunning && !starting) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isRunning, starting]);

  if (!starting && (!job || job.status === 'idle' || (job.total === 0 && job.status !== 'completed'))) {
    return null;
  }

  const formatted = job
    ? formatBatchRefillProgress(job)
    : {
        percentage: 0,
        remaining: 0,
        stageLabel: 'Preparing Batch',
        headline: 'Starting Gemini AI Batch Refill...',
        statusMessage: 'Queuing uploaded PDFs and checking active Gemini API keys...',
      };

  const elapsed = job?.startedAtMs
    ? formatElapsedDuration(job.startedAtMs, job.completedAtMs, nowMs)
    : '0s';
  const isIndeterminate = starting && !isRunning;
  const hasErrors = Boolean(job && (job.failed > 0 || job.status === 'completed_with_errors'));
  const activeStageKey = job?.currentStage || (isRunning ? 'analyzing_ai' : 'complete');
  const stageBadgeClass =
    STAGE_BADGE_STYLES[activeStageKey] || STAGE_BADGE_STYLES.analyzing_ai;
  const recentOutcomes = job?.recentOutcomes ? [...job.recentOutcomes].reverse().slice(0, 5) : [];

  return (
    <div
      role="status"
      aria-live="polite"
      className="px-5 py-4 bg-gradient-to-br from-[#FFFBF7] to-[#FFF7ED] dark:from-[#1A1411] dark:to-[#17120F] border-b border-[#FED7AA] dark:border-[#352C26] space-y-3.5"
    >
      {/* Header Row: Live Pulse / Status Icon + Headline + Stage Badge + Timer + Percentage */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-start sm:items-center gap-2.5">
          {isRunning || starting ? (
            <span className="relative flex h-3 w-3 shrink-0 mt-1 sm:mt-0" aria-hidden="true">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#EA580C] opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-[#EA580C]" />
            </span>
          ) : hasErrors ? (
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          )}

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                {formatted.headline}
              </span>
              {(isRunning || starting) && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#EA580C] text-white">
                  <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                  Live
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${stageBadgeClass}`}
              >
                {(isRunning || starting) && (
                  <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                )}
                {formatted.stageLabel}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#57534E] dark:text-[#B8ACA3]">
              {formatted.statusMessage}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
          {job?.startedAtMs && (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#57534E] dark:text-[#B8ACA3] tabular-nums">
              <Clock className="w-3 h-3 text-[#EA580C]" aria-hidden="true" />
              {elapsed}
            </span>
          )}
          <span className="font-mono text-sm font-bold text-[#C2410C] dark:text-[#FB923C] tabular-nums">
            {isIndeterminate ? '...' : `${formatted.percentage}%`}
          </span>
          {!isRunning && !starting && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss batch refill progress"
              className="p-1 text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB] rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Animated Progress Bar */}
      <div
        role="progressbar"
        aria-label="Gemini AI batch refill progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={isIndeterminate ? undefined : formatted.percentage}
        className="relative w-full h-3 rounded-full bg-[#FFEDD5] dark:bg-[#2E2118] overflow-hidden border border-[#FED7AA]/70 dark:border-[#4A3325]"
      >
        {isIndeterminate ? (
          <div className="h-full rounded-full bg-gradient-to-r from-[#EA580C] via-[#FB923C] to-[#EA580C] jeestudio-progress-indeterminate" />
        ) : (
          <div
            className={`relative h-full rounded-full transition-[width] duration-500 ease-out overflow-hidden ${
              hasErrors && !isRunning
                ? 'bg-amber-500'
                : !isRunning
                  ? 'bg-emerald-600'
                  : 'bg-gradient-to-r from-[#C2410C] via-[#EA580C] to-[#FB923C]'
            }`}
            style={{ width: `${Math.max(isRunning ? 4 : 0, Math.min(100, formatted.percentage))}%` }}
          >
            {isRunning && (
              <>
                <div className="absolute inset-0 jeestudio-progress-stripes" />
                <div className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent jeestudio-progress-shimmer" />
              </>
            )}
          </div>
        )}
      </div>

      {/* Stat Counters Grid */}
      {job && job.total > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="px-3 py-2 rounded-xl bg-white dark:bg-[#1C1714] border border-[#FED7AA]/70 dark:border-[#352C26] flex items-center justify-between">
            <span className="text-[#57534E] dark:text-[#B8ACA3]">Processed</span>
            <span className="font-mono font-bold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
              {job.processed}/{job.total}
            </span>
          </div>
          <div className="px-3 py-2 rounded-xl bg-white dark:bg-[#1C1714] border border-[#FED7AA]/70 dark:border-[#352C26] flex items-center justify-between">
            <span className="text-[#57534E] dark:text-[#B8ACA3]">Updated</span>
            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {job.updated}
            </span>
          </div>
          <div className="px-3 py-2 rounded-xl bg-white dark:bg-[#1C1714] border border-[#FED7AA]/70 dark:border-[#352C26] flex items-center justify-between">
            <span className="text-[#57534E] dark:text-[#B8ACA3]">Remaining</span>
            <span className="font-mono font-bold text-[#C2410C] dark:text-[#FB923C] tabular-nums">
              {formatted.remaining}
            </span>
          </div>
          <div className="px-3 py-2 rounded-xl bg-white dark:bg-[#1C1714] border border-[#FED7AA]/70 dark:border-[#352C26] flex items-center justify-between">
            <span className="text-[#57534E] dark:text-[#B8ACA3]">Failed</span>
            <span
              className={`font-mono font-bold tabular-nums ${
                job.failed > 0
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-[#57534E] dark:text-[#B8ACA3]'
              }`}
            >
              {job.failed}
            </span>
          </div>
        </div>
      )}

      {/* Active Parallel Worker Status Pills */}
      {isRunning && job?.activeItems && job.activeItems.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#57534E] dark:text-[#B8ACA3]">
            Active Gemini Workers
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {job.activeItems.map((worker) => (
              <div
                key={worker.materialId}
                className="px-3 py-2 rounded-xl bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#4A3325] flex items-center gap-2 text-xs"
              >
                <FileSearch className="w-3.5 h-3.5 text-[#EA580C] shrink-0 animate-pulse" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[#1C1917] dark:text-[#F5F0EB] truncate">
                    {worker.title}
                  </p>
                  <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3] truncate">
                    {worker.message}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live Outcomes Feed */}
      {recentOutcomes.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#57534E] dark:text-[#B8ACA3]">
            Recent AI Refill Activity
          </p>
          <ul className="space-y-1.5">
            {recentOutcomes.map((item) => (
              <li
                key={`${item.materialId}-${item.updatedAtMs}`}
                className="px-3 py-2 rounded-xl bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {item.status === 'updated' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" aria-hidden="true" />
                  )}
                  <span className="font-semibold text-[#1C1917] dark:text-[#F5F0EB] truncate">
                    {item.newTitle || item.previousTitle}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#57534E] dark:text-[#B8ACA3] shrink-0">
                  <span className="font-semibold text-[#C2410C] dark:text-[#FB923C]">
                    {item.subject}
                  </span>
                  {item.modelUsed && (
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Cpu className="w-3 h-3" aria-hidden="true" />
                      {item.modelUsed}
                    </span>
                  )}
                  {item.sentPages && item.totalPages && (
                    <span className="font-mono tabular-nums">
                      {item.sentPages}/{item.totalPages} pp
                    </span>
                  )}
                  {item.error && (
                    <span className="text-red-700 dark:text-red-300 truncate max-w-[260px]">
                      {item.error}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
