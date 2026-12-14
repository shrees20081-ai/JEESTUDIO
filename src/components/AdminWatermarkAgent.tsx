import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eraser,
  FileText,
  FolderUp,
  Loader2,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { StudyMaterial, SubjectType } from '../types';
import { apiUrl } from '../utils/apiUrl';

export interface WatermarkAgentAnalysis {
  detectedWatermarkSummary: string;
  recommendedTitle: string;
  suggestedFilename: string;
  subjectGuess: SubjectType;
  summary: string;
  highlights: string[];
  agentPlan: string[];
}

export interface WatermarkAgentJob {
  jobId: string;
  originalFilename: string;
  cleanFilename: string;
  originalBytes: number;
  cleanedBytes: number;
  engineUsed?: 'code' | 'compdf';
  statsSummary?: string;
  sourceMaterialId?: string;
  analysis: WatermarkAgentAnalysis;
  downloadUrl: string;
  createdAtMs: number;
}

export interface CleanPdfPublishDraft {
  title: string;
  subject: SubjectType;
  description: string;
  highlightsRaw: string;
  pdfFile: File;
}

interface AdminWatermarkAgentProps {
  catalogPdfs: StudyMaterial[];
  preselectedMaterial?: StudyMaterial | null;
  onClearPreselectedMaterial?: () => void;
  onPublishToLibrary: (draft: CleanPdfPublishDraft) => void;
  onStatusNotice?: (message: string) => void;
}

function formatByteSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read selected PDF file.'));
    reader.readAsDataURL(file);
  });
}

export function AdminWatermarkAgent({
  catalogPdfs,
  preselectedMaterial,
  onClearPreselectedMaterial,
  onPublishToLibrary,
  onStatusNotice,
}: AdminWatermarkAgentProps) {
  const { adminToken } = useAuth();
  const { replaceAdminMaterialPdf } = useCatalog();

  const [sourceMode, setSourceMode] = useState<'upload' | 'catalog'>('upload');
  const [engine, setEngine] = useState<'code' | 'compdf'>('code');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedMaterialId, setSelectedMaterialId] = useState('');
  const [targetTerms, setTargetTerms] = useState('');
  const [instructions, setInstructions] = useState(
    'Remove all diagonal coaching logos, brand stamps, and footer watermarks while preserving equations and diagrams.',
  );
  const [pageRange, setPageRange] = useState('');
  const [pdfPassword, setPdfPassword] = useState('');

  const [running, setRunning] = useState(false);
  const [busyJobActionId, setBusyJobActionId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeJob, setActiveJob] = useState<WatermarkAgentJob | null>(null);
  const [recentJobs, setRecentJobs] = useState<WatermarkAgentJob[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(false);

  const attachedCatalogPdfs = catalogPdfs.filter((m) => m.hasAttachedPdf);

  useEffect(() => {
    if (!preselectedMaterial) return;
    setErrorMsg(null);
    if (preselectedMaterial.hasAttachedPdf) {
      setSourceMode('catalog');
      setSelectedMaterialId(preselectedMaterial.id);
    } else {
      setSourceMode('upload');
    }
  }, [preselectedMaterial]);

  const loadRecentJobs = useCallback(async () => {
    if (!adminToken) return;
    setLoadingJobs(true);
    try {
      const resp = await fetch(apiUrl('/api/admin/watermark-agent/jobs'), {
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });
      if (resp.ok) {
        const data = (await resp.json()) as { jobs?: WatermarkAgentJob[] };
        const jobs = Array.isArray(data.jobs) ? data.jobs : [];
        setRecentJobs(jobs);
        if (!activeJob && jobs.length > 0) {
          setActiveJob(jobs[0]);
        }
      }
    } catch {
      // Non-fatal history read failure
    } finally {
      setLoadingJobs(false);
    }
  }, [activeJob, adminToken]);

  useEffect(() => {
    void loadRecentJobs();
  }, [loadRecentJobs]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setErrorMsg(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (file.type && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setErrorMsg('Please select a valid .pdf document.');
      setSelectedFile(null);
      e.target.value = '';
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setErrorMsg('Selected PDF exceeds the 20 MB processing limit.');
      setSelectedFile(null);
      e.target.value = '';
      return;
    }
    setSelectedFile(file);
  };

  const handleRunAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!adminToken) {
      setErrorMsg('Admin session expired. Please sign in again.');
      return;
    }

    if (sourceMode === 'upload' && !selectedFile) {
      setErrorMsg('Please choose a PDF file to remove watermarks.');
      return;
    }
    if (sourceMode === 'catalog' && !selectedMaterialId) {
      setErrorMsg('Please select a catalog PDF from the dropdown.');
      return;
    }

    setRunning(true);
    try {
      let payload: Record<string, unknown>;
      if (sourceMode === 'upload' && selectedFile) {
        const pdfBase64 = await readFileAsBase64(selectedFile);
        payload = {
          engine,
          pdfBase64,
          pdfFilename: selectedFile.name,
          targetTerms: targetTerms.trim(),
          instructions: instructions.trim(),
          pageRange: pageRange.trim(),
          password: pdfPassword.trim(),
        };
      } else {
        payload = {
          engine,
          materialId: selectedMaterialId,
          targetTerms: targetTerms.trim(),
          instructions: instructions.trim(),
          pageRange: pageRange.trim(),
          password: pdfPassword.trim(),
        };
      }

      const resp = await fetch(apiUrl('/api/admin/watermark-agent'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });

      const data = (await resp.json().catch(() => ({}))) as WatermarkAgentJob & {
        error?: string;
      };
      if (!resp.ok || !data.jobId) {
        throw new Error(data.error || 'PDF watermark remover could not process the file.');
      }

      setActiveJob(data);
      setRecentJobs((prev) => [data, ...prev.filter((j) => j.jobId !== data.jobId)].slice(0, 12));
      onStatusNotice?.(`Watermark removed cleanly: "${data.cleanFilename}" is ready.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to process PDF watermark removal.',
      );
    } finally {
      setRunning(false);
    }
  };

  const fetchCleanPdfBlob = async (job: WatermarkAgentJob): Promise<Blob> => {
    if (!adminToken) {
      throw new Error('Admin session expired. Please sign in again.');
    }
    const resp = await fetch(apiUrl(job.downloadUrl), {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });
    if (!resp.ok) {
      const errData = (await resp.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Unable to download cleaned PDF.');
    }
    return resp.blob();
  };

  const handleDownloadCleanedPdf = async (job: WatermarkAgentJob) => {
    setBusyJobActionId(job.jobId);
    setErrorMsg(null);
    try {
      const blob = await fetchCleanPdfBlob(job);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = job.cleanFilename || 'cleaned-material.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to download cleaned PDF.');
    } finally {
      setBusyJobActionId(null);
    }
  };

  const handlePublishCleanPdf = async (job: WatermarkAgentJob) => {
    setBusyJobActionId(job.jobId);
    setErrorMsg(null);
    try {
      const blob = await fetchCleanPdfBlob(job);
      if (blob.size > 10 * 1024 * 1024) {
        throw new Error(
          'Cleaned PDF exceeds the 10 MB direct catalog attachment limit. Download it locally and link via External Download Link.',
        );
      }
      const cleanFile = new File([blob], job.cleanFilename, { type: 'application/pdf' });
      onPublishToLibrary({
        title: job.analysis.recommendedTitle,
        subject: job.analysis.subjectGuess,
        description: job.analysis.summary,
        highlightsRaw: job.analysis.highlights.join('\n'),
        pdfFile: cleanFile,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to prepare cleaned PDF for library upload.',
      );
    } finally {
      setBusyJobActionId(null);
    }
  };

  const handleReplaceMaterialPdf = async (job: WatermarkAgentJob) => {
    const targetMaterialId = job.sourceMaterialId || preselectedMaterial?.id;
    if (!targetMaterialId) return;

    setBusyJobActionId(job.jobId);
    setErrorMsg(null);
    try {
      const updated = await replaceAdminMaterialPdf(targetMaterialId, job.jobId);
      onStatusNotice?.(
        `Replaced "${updated.title}" PDF cleanly (${updated.fileSizeLabel}) in Study Library.`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save cleaned PDF back to the material.',
      );
    } finally {
      setBusyJobActionId(null);
    }
  };

  const replaceableMaterialId =
    activeJob?.sourceMaterialId ||
    (preselectedMaterial?.sourceKind === 'admin' ? preselectedMaterial.id : undefined);

  return (
    <div className="space-y-6">
      {preselectedMaterial && (
        <div className="p-4 bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <p className="font-semibold text-[#C2410C] dark:text-[#FB923C]">
              Target Material: {preselectedMaterial.title}
            </p>
            <p className="text-[#57534E] dark:text-[#B8ACA3]">
              {preselectedMaterial.hasAttachedPdf
                ? 'Attached catalog PDF selected below. Click "Run PDF Watermark Remover" to strip watermarks and update or download the file.'
                : 'This catalog entry does not have an attached local PDF yet. Upload its PDF file below to strip watermarks and attach the clean file.'}
            </p>
          </div>
          {onClearPreselectedMaterial && (
            <button
              type="button"
              onClick={onClearPreselectedMaterial}
              className="font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear Target
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Code-Based Watermark Remover Controls */}
        <form
          onSubmit={handleRunAgent}
          className="lg:col-span-6 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#E7E5E4] dark:border-[#352C26] pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
                PDF Watermark Cleaner · Built-in Code Engine
              </div>
              <h2 className="mt-1 font-display text-lg sm:text-xl font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                Remove PDF Watermarks
              </h2>
              <p className="mt-1 text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                Programmatically strips diagonal text overlays, watermark layers (OCGs), repeating stamp XObjects, and custom branding URLs right in Node—zero external keys needed.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 text-xs font-medium text-red-800 dark:text-red-200 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl break-words [overflow-wrap:anywhere]"
            >
              {errorMsg}
            </div>
          )}

          {/* Processing Engine Toggle */}
          <div className="space-y-2">
            <span className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB]">
              Removal Engine
            </span>
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setEngine('code');
                  setErrorMsg(null);
                }}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  engine === 'code'
                    ? 'bg-[#EA580C] text-white'
                    : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                }`}
              >
                Built-in Code Engine
              </button>
              <button
                type="button"
                onClick={() => {
                  setEngine('compdf');
                  setErrorMsg(null);
                }}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  engine === 'compdf'
                    ? 'bg-[#EA580C] text-white'
                    : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                }`}
              >
                ComPDF API (Optional)
              </button>
            </div>
          </div>

          {/* Source toggle */}
          <div className="space-y-2">
            <span className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB]">
              PDF Source
            </span>
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setSourceMode('upload');
                  setErrorMsg(null);
                }}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  sourceMode === 'upload'
                    ? 'bg-[#EA580C] text-white'
                    : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                }`}
              >
                Upload PDF File
              </button>
              <button
                type="button"
                onClick={() => {
                  setSourceMode('catalog');
                  setErrorMsg(null);
                }}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  sourceMode === 'catalog'
                    ? 'bg-[#EA580C] text-white'
                    : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                }`}
              >
                Catalog PDFs ({attachedCatalogPdfs.length})
              </button>
            </div>
          </div>

          {sourceMode === 'upload' ? (
            <div>
              <label
                htmlFor="watermark-pdf-input"
                className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
              >
                Select PDF Document (Max 20 MB)
              </label>
              <div className="border border-dashed border-[#FDBA74] dark:border-[#4A3325] bg-[#FFFBF7] dark:bg-[#120F0D] rounded-2xl p-4 space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] flex items-center justify-center text-[#EA580C] dark:text-[#FB923C] shrink-0">
                    <FolderUp className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <input
                    id="watermark-pdf-input"
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileInput}
                    className="text-xs text-[#57534E] dark:text-[#B8ACA3] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[#FED7AA] dark:file:border-[#4A3325] file:text-xs file:font-semibold file:bg-[#FFF7ED] dark:file:bg-[#261F1B] file:text-[#C2410C] dark:file:text-[#FB923C] hover:file:bg-[#FFEDD5] cursor-pointer w-full"
                  />
                </div>
                {selectedFile && (
                  <p className="font-mono text-[11px] text-[#C2410C] dark:text-[#FB923C] tabular-nums">
                    Selected: {selectedFile.name} ({formatByteSize(selectedFile.size)})
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div>
              <label
                htmlFor="watermark-catalog-select"
                className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
              >
                Select Attached Catalog PDF
              </label>
              <select
                id="watermark-catalog-select"
                value={selectedMaterialId}
                onChange={(e) => setSelectedMaterialId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-xs bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
              >
                <option value="">
                  {attachedCatalogPdfs.length === 0
                    ? 'No admin PDFs attached yet'
                    : 'Choose an uploaded material PDF...'}
                </option>
                {attachedCatalogPdfs.map((mat) => (
                  <option key={mat.id} value={mat.id}>
                    {mat.title} ({mat.fileSizeLabel})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="watermark-target-terms"
              className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
            >
              Custom Watermark Text / Branding URLs to Strip (Optional)
            </label>
            <input
              id="watermark-target-terms"
              type="text"
              value={targetTerms}
              onChange={(e) => setTargetTerms(e.target.value)}
              placeholder="e.g. ALLEN, Resonance, t.me/jeepdf, CONFIDENTIAL"
              className="w-full min-h-[42px] px-3.5 py-2 text-xs bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div>
            <label
              htmlFor="watermark-agent-instructions"
              className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
            >
              Cleanup Notes
            </label>
            <textarea
              id="watermark-agent-instructions"
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Optional notes for metadata classification..."
              className="w-full px-3.5 py-2.5 text-xs bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="watermark-page-range"
                className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
              >
                Page Range (Optional)
              </label>
              <input
                id="watermark-page-range"
                type="text"
                value={pageRange}
                onChange={(e) => setPageRange(e.target.value)}
                placeholder="e.g. 1-12 or all"
                className="w-full min-h-[42px] px-3.5 py-2 text-xs bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            <div>
              <label
                htmlFor="watermark-pdf-password"
                className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
              >
                PDF Password (If Encrypted)
              </label>
              <input
                id="watermark-pdf-password"
                type="password"
                value={pdfPassword}
                onChange={(e) => setPdfPassword(e.target.value)}
                placeholder="Leave blank if unlocked"
                className="w-full min-h-[42px] px-3.5 py-2 text-xs bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#EA580C]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={running}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-2xl shadow-sm disabled:opacity-60 transition-colors cursor-pointer"
          >
            {running ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Removing Watermarks from PDF...
              </>
            ) : (
              <>
                <Eraser className="w-4 h-4" aria-hidden="true" />
                Run PDF Watermark Remover
              </>
            )}
          </button>
        </form>

        {/* Right: Active Output Preview & Processing Breakdown */}
        <div className="lg:col-span-6 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#E7E5E4] dark:border-[#352C26] pb-4">
            <div>
              <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                Cleaner Output &amp; Verification
              </p>
              <h3 className="mt-1 font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                {activeJob ? activeJob.cleanFilename : 'Ready for PDF Processing'}
              </h3>
            </div>
            {activeJob && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                Cleaned
              </span>
            )}
          </div>

          {!activeJob ? (
            <div className="py-10 px-4 text-center space-y-3 border border-dashed border-[#E7E5E4] dark:border-[#352C26] rounded-2xl bg-[#FFFBF7] dark:bg-[#120F0D]">
              <FileText
                className="w-8 h-8 mx-auto text-[#EA580C] dark:text-[#FB923C]"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0EB]">
                No processed PDF selected yet
              </p>
              <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] max-w-sm mx-auto leading-relaxed">
                Select any watermarked JEE PDF on the left or click Remove Watermark on a catalog row. You can download the clean file, update the existing material, or publish it as a new resource.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl">
                  <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3]">Original Size</p>
                  <p className="mt-1 font-mono text-sm font-bold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
                    {formatByteSize(activeJob.originalBytes)}
                  </p>
                </div>
                <div className="p-3 bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl">
                  <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3]">Clean PDF Size</p>
                  <p className="mt-1 font-mono text-sm font-bold text-[#EA580C] dark:text-[#FB923C] tabular-nums">
                    {formatByteSize(activeJob.cleanedBytes)}
                  </p>
                </div>
                <div className="p-3 bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl">
                  <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3]">Subject</p>
                  <p className="mt-1 text-sm font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                    {activeJob.analysis.subjectGuess}
                  </p>
                </div>
              </div>

              <div className="p-4 bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-2xl space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#C2410C] dark:text-[#FB923C]">
                  {activeJob.engineUsed === 'compdf'
                    ? 'ComPDF Cloud Inspection'
                    : 'Built-in Code Cleaner Report'}
                </p>
                <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB]">
                  {activeJob.analysis.recommendedTitle}
                </p>
                <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                  {activeJob.statsSummary || activeJob.analysis.detectedWatermarkSummary}
                </p>
                <ul className="space-y-1 pt-1 border-t border-[#E7E5E4] dark:border-[#352C26]">
                  {activeJob.analysis.agentPlan.map((step, idx) => (
                    <li
                      key={`${step}-${idx}`}
                      className="flex items-start gap-2 text-[11px] text-[#57534E] dark:text-[#B8ACA3]"
                    >
                      <span className="font-mono text-[#EA580C] dark:text-[#FB923C] tabular-nums">
                        0{idx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={busyJobActionId === activeJob.jobId}
                  onClick={() => void handleDownloadCleanedPdf(activeJob)}
                  className="flex-1 min-w-[160px] min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  Download Clean PDF
                </button>

                {replaceableMaterialId && (
                  <button
                    type="button"
                    disabled={busyJobActionId === activeJob.jobId}
                    onClick={() => void handleReplaceMaterialPdf(activeJob)}
                    className="flex-1 min-w-[180px] min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 rounded-xl disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                    Save Clean PDF to Material
                  </button>
                )}

                <button
                  type="button"
                  disabled={busyJobActionId === activeJob.jobId}
                  onClick={() => void handlePublishCleanPdf(activeJob)}
                  className="flex-1 min-w-[150px] min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] hover:bg-[#FFEDD5] dark:hover:bg-[#352C26] rounded-xl disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  Publish to Library
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Processed PDFs Table */}
      <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl overflow-hidden">
        <div className="px-5 py-4 bg-[#FFF7ED] dark:bg-[#261F1B] border-b border-[#FED7AA] dark:border-[#352C26] flex items-center justify-between gap-3">
          <h3 className="font-display text-base font-bold text-[#1C1917] dark:text-[#F5F0EB]">
            Recent Watermark-Removed PDFs
          </h3>
          <span className="font-mono text-xs text-[#57534E] dark:text-[#B8ACA3] tabular-nums">
            {loadingJobs ? 'Loading...' : `${recentJobs.length} files`}
          </span>
        </div>

        {recentJobs.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#57534E] dark:text-[#B8ACA3]">
            Processed watermark-free PDFs from this session will appear here for download or library publishing.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFFBF7] dark:bg-[#17120F] text-[#57534E] dark:text-[#B8ACA3] border-b border-[#FED7AA] dark:border-[#352C26]">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">Clean File</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Subject</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Size</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Processed</th>
                  <th scope="col" className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E5E4] dark:divide-[#352C26]">
                {recentJobs.map((job) => (
                  <tr
                    key={job.jobId}
                    className="hover:bg-[#FFF7ED]/50 dark:hover:bg-[#261F1B]/60 transition-colors"
                  >
                    <td className="px-5 py-3 font-semibold text-[#1C1917] dark:text-[#F5F0EB]">
                      <button
                        type="button"
                        onClick={() => setActiveJob(job)}
                        className="text-left hover:text-[#EA580C] dark:hover:text-[#FB923C] cursor-pointer"
                      >
                        <div>{job.cleanFilename}</div>
                        <div className="text-[11px] font-normal text-[#57534E] dark:text-[#B8ACA3]">
                          From: {job.originalFilename}
                        </div>
                      </button>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#C2410C] dark:text-[#FB923C] whitespace-nowrap">
                      {job.analysis.subjectGuess}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#57534E] dark:text-[#B8ACA3] tabular-nums whitespace-nowrap">
                      {formatByteSize(job.cleanedBytes)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#57534E] dark:text-[#B8ACA3] tabular-nums whitespace-nowrap">
                      {new Date(job.createdAtMs).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyJobActionId === job.jobId}
                          onClick={() => void handleDownloadCleanedPdf(job)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          Download
                        </button>
                        <button
                          type="button"
                          disabled={busyJobActionId === job.jobId}
                          onClick={() => void handlePublishCleanPdf(job)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 font-semibold text-[#1C1917] dark:text-[#F5F0EB] bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] rounded-lg cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          Publish
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
