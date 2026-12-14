import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Link2, Loader2, Save, Sparkles, Upload, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { ChapterTableRow, MaterialType, StudyMaterial, SubjectType } from '../types';
import { apiUrl } from '../utils/apiUrl';

export interface AdminUploadDraft {
  title?: string;
  tag?: string;
  materialType?: MaterialType;
  subject?: SubjectType;
  description?: string;
  highlightsRaw?: string;
  chapterTableRaw?: string;
  seoTitle?: string;
  seoDescription?: string;
  pdfFile?: File | null;
}

interface AutofillResponsePayload {
  metadata?: {
    title: string;
    tag: string;
    category: MaterialType;
    subject: SubjectType;
    description: string;
    highlights: string[];
    chapterRows: ChapterTableRow[];
    seoTitle: string;
    seoDescription: string;
  };
  providerUsed?: 'gemini' | 'google-ai-studio' | 'openrouter';
  geminiKeyLabel?: string;
  geminiKeyMasked?: string;
  modelUsed?: string;
  fallbackUsed?: boolean;
  fallbackReason?: string;
  totalPages?: number;
  sentPages?: number;
  detectedSizeBytes?: number;
  error?: string;
}

interface AdminUploadModalProps {
  open: boolean;
  onClose: () => void;
  onUploaded?: (material: StudyMaterial) => void;
  onUpdated?: (material: StudyMaterial) => void;
  onOpenGeminiKeys?: () => void;
  initialDraft?: AdminUploadDraft | null;
  editingMaterial?: StudyMaterial | null;
}

const TAG_OPTIONS = ['JEE', 'JEE Main', 'JEE Advanced', 'Both'];
const CATEGORY_OPTIONS: MaterialType[] = [
  'Notes',
  'JEE Books',
  'Previous Year Papers',
  'Sample Papers',
  'Formula Cards',
];
const SUBJECT_OPTIONS: SubjectType[] = ['Physics', 'Chemistry', 'Mathematics', 'All'];

function parseChapterTable(raw: string): ChapterTableRow[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const pipeIndex = line.indexOf('|');
      if (pipeIndex === -1) {
        return { volume: 'Chapters', chapters: line };
      }
      return {
        volume: line.slice(0, pipeIndex).trim(),
        chapters: line.slice(pipeIndex + 1).trim(),
      };
    })
    .filter((row) => row.volume || row.chapters);
}

function readPdfFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read the selected PDF file.'));
    reader.readAsDataURL(file);
  });
}

export function AdminUploadModal({
  open,
  onClose,
  onUploaded,
  onUpdated,
  onOpenGeminiKeys,
  initialDraft,
  editingMaterial,
}: AdminUploadModalProps) {
  const { adminToken } = useAuth();
  const { uploadAdminMaterial, updateAdminMaterial } = useCatalog();

  const isEditMode = Boolean(editingMaterial);

  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('JEE');
  const [category, setCategory] = useState<MaterialType>('Notes');
  const [subject, setSubject] = useState<SubjectType>('Physics');
  const [description, setDescription] = useState('');
  const [highlightsRaw, setHighlightsRaw] = useState('');
  const [chapterTableRaw, setChapterTableRaw] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [dateUploaded, setDateUploaded] = useState(() => new Date().toISOString().slice(0, 10));
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [externalUrl, setExternalUrl] = useState('');
  const [detectedPageCount, setDetectedPageCount] = useState<number | undefined>(undefined);
  const [detectedSizeBytes, setDetectedSizeBytes] = useState<number | undefined>(undefined);

  const [autofillLoading, setAutofillLoading] = useState(false);
  const [autofillNotice, setAutofillNotice] = useState<string | null>(null);
  const [autofillError, setAutofillError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const wasOpenRef = useRef(false);

  const resetForm = useCallback(() => {
    setTitle('');
    setTag('JEE');
    setCategory('Notes');
    setSubject('Physics');
    setDescription('');
    setHighlightsRaw('');
    setChapterTableRaw('');
    setSeoTitle('');
    setSeoDescription('');
    setDateUploaded(new Date().toISOString().slice(0, 10));
    setPdfFile(null);
    setExternalUrl('');
    setDetectedPageCount(undefined);
    setDetectedSizeBytes(undefined);
    setErrorMsg(null);
    setAutofillNotice(null);
    setAutofillError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const runAiAutofill = useCallback(
    async (source: { file?: File; url?: string; materialId?: string }) => {
      if (!adminToken) return;
      setAutofillLoading(true);
      setAutofillNotice(null);
      setAutofillError(null);
      try {
        let requestBody: Record<string, unknown>;
        if (source.file) {
          const pdfBase64 = await readPdfFileAsBase64(source.file);
          requestBody = {
            pdfBase64,
            pdfFilename: source.file.name,
          };
        } else if (source.url && source.url.trim()) {
          requestBody = {
            externalUrl: source.url.trim(),
            titleHint: title.trim() || undefined,
          };
        } else if (source.materialId) {
          requestBody = {
            materialId: source.materialId,
            titleHint: title.trim() || undefined,
          };
        } else {
          throw new Error('Attach a PDF file or enter a public PDF link first.');
        }

        const resp = await fetch(apiUrl('/api/admin/materials/autofill'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(requestBody),
        });
        const data = (await resp.json().catch(() => ({}))) as AutofillResponsePayload;
        if (!resp.ok || !data.metadata) {
          throw new Error(data.error || 'Gemini AI auto-fill could not analyze this PDF.');
        }

        const m = data.metadata;
        setTitle(m.title);
        setTag(TAG_OPTIONS.includes(m.tag) ? m.tag : 'JEE');
        setCategory(m.category);
        setSubject(m.subject);
        setDescription(m.description);
        setHighlightsRaw((m.highlights || []).join('\n'));
        setChapterTableRaw(
          (m.chapterRows || [])
            .filter((row) => row.volume && row.chapters)
            .map((row) => `${row.volume.replace(/\|/g, '·')} | ${row.chapters.replace(/\|/g, ',')}`)
            .join('\n'),
        );
        setSeoTitle(m.seoTitle || '');
        setSeoDescription(m.seoDescription || '');
        if (typeof data.totalPages === 'number' && data.totalPages > 0) {
          setDetectedPageCount(data.totalPages);
        }
        if (typeof data.detectedSizeBytes === 'number' && data.detectedSizeBytes > 0) {
          setDetectedSizeBytes(data.detectedSizeBytes);
        }

        const providerLabel =
          data.providerUsed === 'gemini' || data.providerUsed === 'google-ai-studio'
            ? `Gemini AI Agent (${data.geminiKeyLabel || 'Primary'}${data.fallbackUsed ? ' · auto-fallback' : ''})`
            : 'OpenRouter AI (secondary fallback)';
        const pageDetail = data.totalPages
          ? data.sentPages && data.sentPages < data.totalPages
            ? ` (inspected first ${data.sentPages} of ${data.totalPages} pages)`
            : ` (${data.totalPages} pages inspected)`
          : '';
        setAutofillNotice(
          `Auto-filled Title, Tag, Category, Subject${
            m.subject === 'All' ? ' (marked All for question paper)' : ''
          }, Description & SEO${pageDetail} via ${providerLabel}.`,
        );
      } catch (err) {
        setAutofillError(
          err instanceof Error
            ? err.message
            : 'Unable to auto-fill material details with Gemini AI.',
        );
      } finally {
        setAutofillLoading(false);
      }
    },
    [adminToken, title],
  );

  useEffect(() => {
    const justOpened = open && !wasOpenRef.current;
    wasOpenRef.current = open;
    if (!open) return;

    if (editingMaterial) {
      resetForm();
      setTitle(editingMaterial.title || '');
      setTag(
        editingMaterial.tag && TAG_OPTIONS.includes(editingMaterial.tag)
          ? editingMaterial.tag
          : TAG_OPTIONS.includes(editingMaterial.examTrack)
            ? editingMaterial.examTrack
            : 'JEE',
      );
      setCategory(editingMaterial.materialType || 'Notes');
      setSubject(editingMaterial.subject || 'Physics');
      setDescription(editingMaterial.summary || '');
      const highlightsList =
        editingMaterial.highlights && editingMaterial.highlights.length > 0
          ? editingMaterial.highlights
          : editingMaterial.topics || [];
      setHighlightsRaw(highlightsList.join('\n'));
      setChapterTableRaw(
        (editingMaterial.chapterRows || [])
          .filter((row) => row.volume || row.chapters)
          .map((row) => `${row.volume.replace(/\|/g, '·')} | ${row.chapters.replace(/\|/g, ',')}`)
          .join('\n'),
      );
      setSeoTitle(editingMaterial.seoTitle || '');
      setSeoDescription(editingMaterial.seoDescription || '');
      setDateUploaded(
        editingMaterial.dateUploaded && /^\d{4}-\d{2}-\d{2}$/.test(editingMaterial.dateUploaded)
          ? editingMaterial.dateUploaded
          : new Date().toISOString().slice(0, 10),
      );
      setExternalUrl(editingMaterial.externalUrl || '');
      setDetectedPageCount(editingMaterial.pageCount);
      return;
    }

    if (justOpened && !initialDraft) {
      resetForm();
      return;
    }

    if (initialDraft) {
      resetForm();
      if (initialDraft.title) setTitle(initialDraft.title);
      if (initialDraft.tag && TAG_OPTIONS.includes(initialDraft.tag)) setTag(initialDraft.tag);
      if (initialDraft.materialType) setCategory(initialDraft.materialType);
      if (initialDraft.subject) setSubject(initialDraft.subject);
      if (initialDraft.description) setDescription(initialDraft.description);
      if (initialDraft.highlightsRaw) setHighlightsRaw(initialDraft.highlightsRaw);
      if (initialDraft.chapterTableRaw) setChapterTableRaw(initialDraft.chapterTableRaw);
      if (initialDraft.seoTitle) setSeoTitle(initialDraft.seoTitle);
      if (initialDraft.seoDescription) setSeoDescription(initialDraft.seoDescription);
      if (initialDraft.pdfFile !== undefined) setPdfFile(initialDraft.pdfFile);
    }
  }, [editingMaterial, initialDraft, open, resetForm]);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setErrorMsg(null);
    setAutofillNotice(null);
    setAutofillError(null);
    if (!file) {
      setPdfFile(null);
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg(
        'Selected PDF exceeds the 10 MB limit. Leave PDF File empty and use External Download Link for larger files.',
      );
      setPdfFile(null);
      e.target.value = '';
      return;
    }
    setPdfFile(file);
    void runAiAutofill({ file });
  };

  const handleRefillClick = () => {
    if (pdfFile) {
      void runAiAutofill({ file: pdfFile });
    } else if (externalUrl.trim()) {
      void runAiAutofill({ url: externalUrl.trim() });
    } else if (editingMaterial) {
      void runAiAutofill({ materialId: editingMaterial.id });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const highlights = highlightsRaw
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      const chapterRows = parseChapterTable(chapterTableRaw);

      const payload = {
        title,
        tag,
        materialType: category,
        subject,
        description,
        highlights,
        chapterRows,
        seoTitle: seoTitle.trim() || undefined,
        seoDescription: seoDescription.trim() || undefined,
        dateUploaded,
        externalUrl: externalUrl.trim() || undefined,
        pdfFile,
        pageCount: detectedPageCount,
        detectedSizeBytes,
      };

      if (editingMaterial) {
        const updated = await updateAdminMaterial(editingMaterial.id, payload);
        resetForm();
        onUpdated?.(updated);
        onClose();
      } else {
        const created = await uploadAdminMaterial(payload);
        resetForm();
        onUploaded?.(created);
        onClose();
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : editingMaterial
            ? 'Unable to save material updates.'
            : 'Unable to upload material.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const showRefillButton = Boolean(editingMaterial || pdfFile || externalUrl.trim());

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-material-heading"
      className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[94vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 sm:px-8 py-5 border-b border-[#FED7AA]/80 dark:border-[#352C26] bg-[#FFFBF7] dark:bg-[#261F1B] flex items-start justify-between gap-4">
          <div>
            <h2
              id="upload-material-heading"
              className="font-display text-xl sm:text-2xl font-bold text-[#1C1917] dark:text-[#F5F0EB]"
            >
              {isEditMode ? 'Edit Study Material' : 'Upload Study Material'}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#57534E] dark:text-[#B8ACA3]">
              {isEditMode
                ? 'Edit material fields or click Re-fill with AI to refresh title, tag, category, subject, description, highlights, and SEO via Gemini AI Agent.'
                : 'Attach any JEE PDF to auto-fill title, tag, category, subject, description, highlights, and SEO via Gemini AI Agent (with automatic multi-key fallback).'}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              aria-label={isEditMode ? 'Close edit form' : 'Close upload form'}
              onClick={onClose}
              className="p-2 text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB] bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 overflow-y-auto space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 text-xs font-medium text-red-800 dark:text-red-200 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl break-words [overflow-wrap:anywhere]"
            >
              {errorMsg}
            </div>
          )}

          {/* PDF Attachment + AI Auto-Fill Strip at the top for instant workflow */}
          <div className="p-4 bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] rounded-2xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label
                  htmlFor="admin-mat-pdf"
                  className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB]"
                >
                  {isEditMode
                    ? 'Replace PDF File (Optional · Auto-Fills Form with Gemini AI)'
                    : 'Attach PDF File (Auto-Fills Form with AI)'}
                </label>
                <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3] mt-0.5">
                  Reads first 20 pages natively via Gemini AI. Question papers automatically set Subject to All. Max 10 MB attachment.
                </p>
              </div>
              {showRefillButton && (
                <button
                  type="button"
                  disabled={autofillLoading}
                  onClick={handleRefillClick}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {autofillLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {autofillLoading ? 'Re-filling...' : 'Re-fill with AI'}
                </button>
              )}
            </div>

            <div className="min-h-[44px] px-3 py-2 bg-white dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl flex items-center justify-between gap-2">
              <input
                ref={fileInputRef}
                id="admin-mat-pdf"
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleFileChange}
                className="text-xs text-[#57534E] dark:text-[#B8ACA3] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[#FED7AA] dark:file:border-[#4A3325] file:text-xs file:font-semibold file:bg-[#FFF7ED] dark:file:bg-[#261F1B] file:text-[#C2410C] dark:file:text-[#FB923C] hover:file:bg-[#FFEDD5] cursor-pointer w-full"
              />
            </div>

            {isEditMode && !pdfFile && (
              <p className="font-mono text-[11px] text-[#57534E] dark:text-[#B8ACA3]">
                Current file: {editingMaterial?.filename || 'Catalog PDF'}{' '}
                {editingMaterial?.hasAttachedPdf
                  ? '(stored on server — click "Re-fill with AI" anytime)'
                  : editingMaterial?.externalUrl
                    ? '(external link)'
                    : '(built-in catalog item)'}
              </p>
            )}

            {autofillLoading && (
              <div className="flex items-center gap-2 text-xs font-medium text-[#C2410C] dark:text-[#FB923C]">
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                <span>
                  Analyzing PDF natively via Gemini AI Agent (gemini-3.5-flash-lite · multi-key fallback ready) to fill Title, Tag, Category, Subject &amp; SEO...
                </span>
              </div>
            )}

            {autofillNotice && (
              <div className="flex items-start gap-2 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{autofillNotice}</span>
              </div>
            )}

            {autofillError && (
              <div
                role="alert"
                className="p-3 text-xs font-medium text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl break-words [overflow-wrap:anywhere] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <span>{autofillError}</span>
                {onOpenGeminiKeys && /gemini|not configured/i.test(autofillError) && (
                  <button
                    type="button"
                    onClick={onOpenGeminiKeys}
                    className="inline-flex items-center justify-center min-h-[34px] px-3 py-1 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open Gemini AI Keys
                  </button>
                )}
              </div>
            )}

            {pdfFile && (
              <p className="font-mono text-[11px] text-[#57534E] dark:text-[#B8ACA3] tabular-nums">
                Attached: {pdfFile.name} (
                {pdfFile.size >= 1024 * 1024
                  ? `${(pdfFile.size / (1024 * 1024)).toFixed(1)} MB`
                  : `${Math.max(1, Math.round(pdfFile.size / 1024))} KB`}
                )
              </p>
            )}
          </div>

          {/* Row 1: TITLE | TAG */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="admin-mat-title"
                className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
              >
                Title
              </label>
              <input
                id="admin-mat-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. DC Pandey Mechanics Volume 1"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-mat-tag"
                className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
              >
                Tag
              </label>
              <select
                id="admin-mat-tag"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
              >
                {TAG_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: CATEGORY | SUBJECT */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="admin-mat-category"
                className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
              >
                Category
              </label>
              <select
                id="admin-mat-category"
                value={category}
                onChange={(e) => {
                  const nextCat = e.target.value as MaterialType;
                  setCategory(nextCat);
                  if (nextCat === 'Previous Year Papers' || nextCat === 'Sample Papers') {
                    setSubject('All');
                  }
                }}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="admin-mat-subject"
                className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
              >
                Subject
              </label>
              <select
                id="admin-mat-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value as SubjectType)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
              >
                {SUBJECT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === 'All' ? 'All (Question Papers / Full PCM)' : opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 3: DESCRIPTION | CONTENT REVIEW / HIGHLIGHTS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="admin-mat-desc"
                className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
              >
                Description
              </label>
              <textarea
                id="admin-mat-desc"
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short description for cards and SEO..."
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-mat-highlights"
                className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
              >
                Content Review / Highlights
              </label>
              <textarea
                id="admin-mat-highlights"
                rows={4}
                value={highlightsRaw}
                onChange={(e) => setHighlightsRaw(e.target.value)}
                placeholder={
                  'One highlight per line. Example:\nCovers core mechanics concepts.\nIncludes JEE Main and Advanced practice.\nUseful for quick revision.'
                }
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#EA580C]"
              />
            </div>
          </div>

          {/* Row 4: CHAPTER TABLE | SEO TITLE */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div>
              <label
                htmlFor="admin-mat-chapters"
                className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
              >
                Chapter Table
              </label>
              <textarea
                id="admin-mat-chapters"
                rows={4}
                value={chapterTableRaw}
                onChange={(e) => setChapterTableRaw(e.target.value)}
                placeholder={
                  'One row per line: Volume | List of Chapters\nMechanics-1 | Basic Mathematics, Vectors, Kinematics...\nMechanics-2 | Centre of Mass, Collision, Rotation...'
                }
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="admin-mat-seo-title"
                  className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
                >
                  SEO Title
                </label>
                <input
                  id="admin-mat-seo-title"
                  type="text"
                  maxLength={120}
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  placeholder="Optional page title for Google"
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="admin-mat-seo-desc"
                    className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB]"
                  >
                    SEO Description
                  </label>
                  <span className="font-mono text-[11px] text-[#57534E] dark:text-[#B8ACA3] tabular-nums">
                    {seoDescription.length}/160
                  </span>
                </div>
                <input
                  id="admin-mat-seo-desc"
                  type="text"
                  maxLength={160}
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  placeholder="Optional meta description, max 160 characters"
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#EA580C]"
                />
              </div>
            </div>
          </div>

          {/* Row 5: DATE UPLOADED | EXTERNAL DOWNLOAD LINK */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="admin-mat-date"
                className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
              >
                Date Uploaded
              </label>
              <input
                id="admin-mat-date"
                type="date"
                required
                value={dateUploaded}
                onChange={(e) => setDateUploaded(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-mat-external"
                className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
              >
                External Download Link (Public PDF URL)
              </label>
              <div className="flex items-stretch gap-2">
                <input
                  id="admin-mat-external"
                  type="url"
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/... or direct .pdf link"
                  className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2.5 text-sm bg-white dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#EA580C]"
                />
                <button
                  type="button"
                  disabled={autofillLoading || !externalUrl.trim()}
                  onClick={() => void runAiAutofill({ url: externalUrl })}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] hover:bg-[#FFEDD5] dark:hover:bg-[#352C26] rounded-xl disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {autofillLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  AI Fill from Link
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-[#57534E] dark:text-[#B8ACA3]">
                Inspects public Google Drive, Dropbox, GitHub, or direct PDF URLs natively via Gemini AI. Also ideal for large files (&gt;10 MB).
              </p>
            </div>
          </div>

          {/* Submit CTA */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-bold tracking-wide text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-2xl shadow-sm disabled:opacity-60 transition-colors cursor-pointer uppercase"
            >
              {isEditMode ? (
                <>
                  <Save className="w-4 h-4" aria-hidden="true" />
                  {submitting ? 'Saving Changes...' : 'Save Changes'}
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  {submitting ? 'Uploading Material...' : 'Upload Material'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
