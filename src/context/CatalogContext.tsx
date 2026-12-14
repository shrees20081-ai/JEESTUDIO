import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { JEE_MATERIALS } from '../data/jeeMaterialsData';
import { ensureSupabaseClient } from '../supabase';
import {
  ChapterTableRow,
  ExamTrack,
  MaterialType,
  StudyMaterial,
  SubjectType,
} from '../types';
import { apiUrl } from '../utils/apiUrl';

export interface UploadMaterialPayload {
  title: string;
  tag: string;
  materialType: MaterialType;
  subject: SubjectType;
  description: string;
  highlights: string[];
  chapterRows: ChapterTableRow[];
  seoTitle?: string;
  seoDescription?: string;
  dateUploaded: string;
  externalUrl?: string;
  pdfFile?: File | null;
  pageCount?: number;
  detectedSizeBytes?: number;
}

interface CatalogContextValue {
  materials: StudyMaterial[];
  adminMaterials: StudyMaterial[];
  catalogLoading: boolean;
  refreshCatalog: () => Promise<void>;
  uploadAdminMaterial: (payload: UploadMaterialPayload) => Promise<StudyMaterial>;
  updateAdminMaterial: (materialId: string, payload: UploadMaterialPayload) => Promise<StudyMaterial>;
  replaceAdminMaterialPdf: (materialId: string, watermarkJobId: string) => Promise<StudyMaterial>;
  deleteAdminMaterial: (materialId: string) => Promise<void>;
  findMaterialBySlugOrId: (slugOrId: string | null | undefined) => StudyMaterial | undefined;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB server PDF upload limit

function slugifyId(raw: string): string {
  const base = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return base || 'jee-study-material';
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function mapMaterialRecord(docId: string, data: Record<string, unknown>): StudyMaterial {
  const highlights = Array.isArray(data.highlights)
    ? data.highlights.map((h) => String(h)).filter(Boolean)
    : [];
  const rawRows = data.chapterRows ?? data.chapter_rows;
  const chapterRows: ChapterTableRow[] = Array.isArray(rawRows)
    ? rawRows
        .map((row) => {
          const r = row as Record<string, unknown>;
          return {
            volume: String(r?.volume || '').trim(),
            chapters: String(r?.chapters || '').trim(),
          };
        })
        .filter((r) => r.volume || r.chapters)
    : [];

  const topicList =
    chapterRows.length > 0
      ? chapterRows.map((row) =>
          row.volume && row.chapters ? `${row.volume}: ${row.chapters}` : row.volume || row.chapters,
        )
      : highlights.length > 0
        ? highlights
        : ['Complete JEE Concept Coverage'];

  const title = String(data.title || 'JEESTUDIO Material');
  const materialType =
    ((data.materialType ?? data.material_type) as MaterialType) || 'Notes';
  const subject = (data.subject as SubjectType) || 'Physics';
  const examTrack = ((data.examTrack ?? data.exam_track) as ExamTrack) || 'Both';
  const tag = String(data.tag || 'JEE');
  const dateUploaded = String(
    data.dateUploaded ?? data.date_uploaded ?? new Date().toISOString().slice(0, 10),
  );
  const summary = String(data.description || '');
  const rawPageCount = data.pageCount ?? data.page_count;

  return {
    id: String(data.materialId ?? data.material_id ?? docId),
    slug: String(data.slug || docId),
    title,
    authorOrSource: `JEESTUDIO Admin · ${tag}`,
    materialType,
    subject,
    examTrack,
    tag,
    editionOrYear: dateUploaded,
    pageCount:
      typeof rawPageCount === 'number'
        ? rawPageCount
        : Math.max(12, chapterRows.length * 14 || 24),
    fileSizeLabel: String(data.fileSizeLabel ?? data.file_size_label ?? 'PDF'),
    summary,
    topics: topicList.slice(0, 12),
    highlights,
    chapterRows,
    seoTitle:
      typeof (data.seoTitle ?? data.seo_title) === 'string' && (data.seoTitle ?? data.seo_title)
        ? String(data.seoTitle ?? data.seo_title)
        : undefined,
    seoDescription:
      typeof (data.seoDescription ?? data.seo_description) === 'string' &&
      (data.seoDescription ?? data.seo_description)
        ? String(data.seoDescription ?? data.seo_description)
        : undefined,
    dateUploaded,
    externalUrl:
      typeof (data.externalUrl ?? data.external_url) === 'string' &&
      (data.externalUrl ?? data.external_url)
        ? String(data.externalUrl ?? data.external_url)
        : undefined,
    hasAttachedPdf: Boolean(data.hasAttachedPdf ?? data.has_attached_pdf),
    sourceKind: 'admin',
    filename: String(data.filename || `${slugifyId(title)}.pdf`),
    previewPages: [
      {
        pageNumber: 1,
        heading: `${title} — Highlights & Chapter Scope`,
        keyPoints:
          highlights.length > 0
            ? highlights.slice(0, 5)
            : [summary || 'Uploaded study material for JEE preparation.'],
        formulas: chapterRows
          .slice(0, 4)
          .map((row) => `${row.volume}: ${row.chapters}`),
      },
    ],
  };
}

const CATALOG_CACHE_KEY = 'jeestudio_catalog_cache_v1';

interface CachedCatalogPayload {
  materials: StudyMaterial[];
  deletedIds: string[];
  savedAtMs: number;
}

function readCachedCatalog(): CachedCatalogPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CATALOG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedCatalogPayload;
    if (!Array.isArray(parsed?.materials)) return null;
    return {
      materials: parsed.materials,
      deletedIds: Array.isArray(parsed.deletedIds) ? parsed.deletedIds : [],
      savedAtMs: typeof parsed.savedAtMs === 'number' ? parsed.savedAtMs : 0,
    };
  } catch {
    return null;
  }
}

function writeCachedCatalog(payload: CachedCatalogPayload): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const { adminToken } = useAuth();
  const initialCache = useMemo(() => readCachedCatalog(), []);
  const [adminMaterials, setAdminMaterials] = useState<StudyMaterial[]>(
    () => initialCache?.materials || [],
  );
  const [deletedIds, setDeletedIds] = useState<string[]>(() => initialCache?.deletedIds || []);
  const [catalogLoading, setCatalogLoading] = useState(() => !initialCache);

  const refreshCatalog = useCallback(async () => {
    const hadCache = Boolean(readCachedCatalog());
    if (!hadCache) {
      setCatalogLoading(true);
    }

    const merged: StudyMaterial[] = [];
    const seenIds = new Set<string>();
    let serverDeletedIds: string[] = [];

    try {
      const win =
        typeof window !== 'undefined'
          ? (window as Window & {
              __JEESTUDIO_PREFETCH_MATERIALS__?: Promise<{
                materials?: Record<string, unknown>[];
                deletedIds?: unknown[];
              } | null>;
            })
          : undefined;

      let data: {
        materials?: Record<string, unknown>[];
        deletedIds?: unknown[];
      } | null = null;

      if (win?.__JEESTUDIO_PREFETCH_MATERIALS__) {
        const prefetched = await win.__JEESTUDIO_PREFETCH_MATERIALS__.catch(() => null);
        win.__JEESTUDIO_PREFETCH_MATERIALS__ = undefined;
        if (prefetched && Array.isArray(prefetched.materials)) {
          data = prefetched;
        }
      }

      if (!data) {
        const resp = await fetch(apiUrl('/api/materials'));
        if (resp.ok) {
          data = (await resp.json()) as {
            materials?: Record<string, unknown>[];
            deletedIds?: unknown[];
          };
        }
      }

      if (data) {
        if (Array.isArray(data.deletedIds)) {
          serverDeletedIds = data.deletedIds.map((id) => String(id));
        }
        const deletedSet = new Set(serverDeletedIds);
        if (Array.isArray(data.materials)) {
          for (const item of data.materials) {
            const mapped = mapMaterialRecord(String(item.materialId || ''), item);
            if (!deletedSet.has(mapped.id) && !seenIds.has(mapped.id)) {
              seenIds.add(mapped.id);
              merged.push(mapped);
            }
          }
        }
        setDeletedIds(serverDeletedIds);
        setAdminMaterials(merged);
        writeCachedCatalog({
          materials: merged,
          deletedIds: serverDeletedIds,
          savedAtMs: Date.now(),
        });
      }
    } catch (err) {
      console.error('Failed to load server catalog materials:', err);
    } finally {
      setCatalogLoading(false);
    }

    // Merge direct public Supabase materials in background if client Supabase is configured
    const deletedSet = new Set(serverDeletedIds);
    void (async () => {
      try {
        const supabase = await ensureSupabaseClient();
        if (!supabase) return;
        const [matsRes, delRes] = await Promise.all([
          supabase.from('materials').select('*').order('created_at_ms', { ascending: false }).limit(100),
          supabase.from('deleted_materials').select('material_id'),
        ]);
        if (matsRes.error || !Array.isArray(matsRes.data)) return;

        if (Array.isArray(delRes.data)) {
          for (const d of delRes.data) {
            deletedSet.add(String(d.material_id));
          }
        }

        const extraFromSupabase: StudyMaterial[] = [];
        for (const row of matsRes.data) {
          const mapped = mapMaterialRecord(
            String(row.material_id || ''),
            row as Record<string, unknown>,
          );
          if (!deletedSet.has(mapped.id) && !seenIds.has(mapped.id)) {
            seenIds.add(mapped.id);
            extraFromSupabase.push(mapped);
          }
        }

        if (extraFromSupabase.length > 0) {
          const nextDeleted = Array.from(deletedSet);
          setDeletedIds(nextDeleted);
          setAdminMaterials((prev) => {
            const nextIds = new Set(prev.map((p) => p.id));
            const additions = extraFromSupabase.filter(
              (item) => !nextIds.has(item.id) && !deletedSet.has(item.id),
            );
            if (additions.length === 0) return prev;
            const nextList = [...prev, ...additions];
            writeCachedCatalog({
              materials: nextList,
              deletedIds: nextDeleted,
              savedAtMs: Date.now(),
            });
            return nextList;
          });
        }
      } catch {
        // Non-blocking background Supabase sync
      }
    })();
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  const uploadAdminMaterial = useCallback(
    async (payload: UploadMaterialPayload): Promise<StudyMaterial> => {
      if (!adminToken) {
        throw new Error('Admin sign-in is required before uploading materials.');
      }

      const cleanTitle = payload.title.trim().slice(0, 160);
      if (cleanTitle.length < 2) {
        throw new Error('Please enter a material title (at least 2 characters).');
      }

      const cleanDesc = payload.description.trim().slice(0, 600);
      if (cleanDesc.length < 5) {
        throw new Error('Please write a short description (at least 5 characters).');
      }

      const cleanExternalUrl = (payload.externalUrl || '').trim().slice(0, 512);
      if (cleanExternalUrl && !/^https?:\/\/[^\s]+$/i.test(cleanExternalUrl)) {
        throw new Error('External download link must start with https:// or http://.');
      }

      let pdfBase64 = '';
      let pdfFilename = `${slugifyId(cleanTitle)}.pdf`;

      if (payload.pdfFile) {
        if (
          payload.pdfFile.type &&
          payload.pdfFile.type !== 'application/pdf' &&
          !payload.pdfFile.name.toLowerCase().endsWith('.pdf')
        ) {
          throw new Error('Please select a valid PDF file (.pdf).');
        }
        if (payload.pdfFile.size > MAX_PDF_BYTES) {
          throw new Error(
            'Attached PDF exceeds 10 MB limit. For larger files, paste an External Download Link instead.',
          );
        }
        const buffer = await payload.pdfFile.arrayBuffer();
        pdfBase64 = arrayBufferToBase64(buffer);
        pdfFilename =
          payload.pdfFile.name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 160) || pdfFilename;
      }

      const resp = await fetch(apiUrl('/api/admin/materials'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: cleanTitle,
          tag: payload.tag.trim().slice(0, 40) || 'JEE',
          materialType: payload.materialType,
          subject: payload.subject,
          description: cleanDesc,
          highlights: payload.highlights,
          chapterRows: payload.chapterRows,
          seoTitle: payload.seoTitle?.trim() || undefined,
          seoDescription: payload.seoDescription?.trim() || undefined,
          dateUploaded: payload.dateUploaded || new Date().toISOString().slice(0, 10),
          externalUrl: cleanExternalUrl || undefined,
          pdfBase64: pdfBase64 || undefined,
          pdfFilename,
          ...(typeof payload.pageCount === 'number' && payload.pageCount > 0
            ? { pageCount: payload.pageCount }
            : {}),
          ...(typeof payload.detectedSizeBytes === 'number' && payload.detectedSizeBytes > 0
            ? { detectedSizeBytes: payload.detectedSizeBytes }
            : {}),
        }),
      });

      const data = (await resp.json().catch(() => ({}))) as {
        material?: Record<string, unknown>;
        error?: string;
      };
      if (!resp.ok || !data.material) {
        throw new Error(data.error || 'Unable to upload material.');
      }

      const mapped = mapMaterialRecord(
        String(data.material.materialId || ''),
        data.material,
      );
      setAdminMaterials((prev) => [mapped, ...prev.filter((item) => item.id !== mapped.id)]);
      return mapped;
    },
    [adminToken],
  );

  const updateAdminMaterial = useCallback(
    async (materialId: string, payload: UploadMaterialPayload): Promise<StudyMaterial> => {
      if (!adminToken) {
        throw new Error('Admin sign-in is required before editing materials.');
      }

      const cleanTitle = payload.title.trim().slice(0, 160);
      if (cleanTitle.length < 2) {
        throw new Error('Please enter a material title (at least 2 characters).');
      }

      const cleanDesc = payload.description.trim().slice(0, 600);
      if (cleanDesc.length < 5) {
        throw new Error('Please write a short description (at least 5 characters).');
      }

      const cleanExternalUrl = (payload.externalUrl || '').trim().slice(0, 512);
      if (cleanExternalUrl && !/^https?:\/\/[^\s]+$/i.test(cleanExternalUrl)) {
        throw new Error('External download link must start with https:// or http://.');
      }

      let pdfBase64 = '';
      let pdfFilename = `${slugifyId(cleanTitle)}.pdf`;

      if (payload.pdfFile) {
        if (
          payload.pdfFile.type &&
          payload.pdfFile.type !== 'application/pdf' &&
          !payload.pdfFile.name.toLowerCase().endsWith('.pdf')
        ) {
          throw new Error('Please select a valid PDF file (.pdf).');
        }
        if (payload.pdfFile.size > MAX_PDF_BYTES) {
          throw new Error(
            'Attached PDF exceeds 10 MB limit. For larger files, paste an External Download Link instead.',
          );
        }
        const buffer = await payload.pdfFile.arrayBuffer();
        pdfBase64 = arrayBufferToBase64(buffer);
        pdfFilename =
          payload.pdfFile.name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 160) || pdfFilename;
      }

      const resp = await fetch(apiUrl(`/api/admin/materials/${encodeURIComponent(materialId)}`), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: cleanTitle,
          tag: payload.tag.trim().slice(0, 40) || 'JEE',
          materialType: payload.materialType,
          subject: payload.subject,
          description: cleanDesc,
          highlights: payload.highlights,
          chapterRows: payload.chapterRows,
          seoTitle: payload.seoTitle?.trim() || undefined,
          seoDescription: payload.seoDescription?.trim() || undefined,
          dateUploaded: payload.dateUploaded || new Date().toISOString().slice(0, 10),
          externalUrl: cleanExternalUrl || undefined,
          ...(pdfBase64 ? { pdfBase64, pdfFilename } : {}),
          ...(typeof payload.pageCount === 'number' && payload.pageCount > 0
            ? { pageCount: payload.pageCount }
            : {}),
          ...(typeof payload.detectedSizeBytes === 'number' && payload.detectedSizeBytes > 0
            ? { detectedSizeBytes: payload.detectedSizeBytes }
            : {}),
        }),
      });

      const data = (await resp.json().catch(() => ({}))) as {
        material?: Record<string, unknown>;
        error?: string;
      };
      if (!resp.ok || !data.material) {
        throw new Error(data.error || 'Unable to update material.');
      }

      const mapped = mapMaterialRecord(
        String(data.material.materialId || materialId),
        data.material,
      );
      setAdminMaterials((prev) => {
        const nextList = [mapped, ...prev.filter((item) => item.id !== mapped.id)];
        writeCachedCatalog({
          materials: nextList,
          deletedIds,
          savedAtMs: Date.now(),
        });
        return nextList;
      });
      return mapped;
    },
    [adminToken, deletedIds],
  );

  const replaceAdminMaterialPdf = useCallback(
    async (materialId: string, watermarkJobId: string): Promise<StudyMaterial> => {
      if (!adminToken) {
        throw new Error('Admin sign-in is required to update material PDFs.');
      }
      const resp = await fetch(
        apiUrl(`/api/admin/materials/${encodeURIComponent(materialId)}/replace-pdf`),
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ watermarkJobId }),
        },
      );
      const data = (await resp.json().catch(() => ({}))) as {
        material?: Record<string, unknown>;
        error?: string;
      };
      if (!resp.ok || !data.material) {
        throw new Error(data.error || 'Unable to update attached catalog PDF.');
      }
      const mapped = mapMaterialRecord(
        String(data.material.materialId || materialId),
        data.material,
      );
      setAdminMaterials((prev) => [mapped, ...prev.filter((item) => item.id !== mapped.id)]);
      return mapped;
    },
    [adminToken],
  );

  const deleteAdminMaterial = useCallback(
    async (materialId: string) => {
      if (!adminToken) {
        throw new Error('Admin sign-in is required to delete materials.');
      }

      const resp = await fetch(apiUrl(`/api/admin/materials/${encodeURIComponent(materialId)}`), {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });
      const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!resp.ok) {
        throw new Error(data.error || 'Unable to delete material.');
      }
      setAdminMaterials((prev) => prev.filter((item) => item.id !== materialId));
      setDeletedIds((prev) => (prev.includes(materialId) ? prev : [...prev, materialId]));
    },
    [adminToken],
  );

  const materials = useMemo(() => {
    const deletedSet = new Set(deletedIds);
    const seen = new Set<string>();
    const combined: StudyMaterial[] = [];
    for (const item of [...adminMaterials, ...JEE_MATERIALS]) {
      if (deletedSet.has(item.id) || seen.has(item.id)) continue;
      seen.add(item.id);
      combined.push(item);
    }
    return combined;
  }, [adminMaterials, deletedIds]);

  const findMaterialBySlugOrId = useCallback(
    (slugOrId: string | null | undefined): StudyMaterial | undefined => {
      if (!slugOrId) return undefined;
      return materials.find((m) => m.slug === slugOrId || m.id === slugOrId);
    },
    [materials],
  );

  return (
    <CatalogContext.Provider
      value={{
        materials,
        adminMaterials,
        catalogLoading,
        refreshCatalog,
        uploadAdminMaterial,
        updateAdminMaterial,
        replaceAdminMaterialPdf,
        deleteAdminMaterial,
        findMaterialBySlugOrId,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) {
    throw new Error('useCatalog must be used inside CatalogProvider');
  }
  return ctx;
}
