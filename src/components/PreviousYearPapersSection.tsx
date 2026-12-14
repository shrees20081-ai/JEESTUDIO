import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Download,
  FileSpreadsheet,
  Lock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { PYQ_SESSION_PAGES, PyqSessionPageConfig } from '../data/pyqSessionPages';
import { trackGa4Event } from '../services/ga4';
import { StudyMaterial, SubjectFilter } from '../types';
import { isBlogspotRuntimeHost } from '../utils/apiUrl';
import {
  extractPyqMeta,
  getAvailablePyqYears,
  sortPyqMaterials,
} from '../utils/pyqSort';
import { isStudentAccountComplete } from '../utils/studentAuth';

interface PreviousYearPapersSectionProps {
  onOpenDownloadPage: (material: StudyMaterial) => void;
  onOpenPyqSession?: (session: PyqSessionPageConfig) => void;
}

type YearFilter = 'All' | number;
type SessionFilter = 'All' | 'January' | 'April' | 'Advanced';

const SESSION_FILTERS: Array<{ value: SessionFilter; label: string }> = [
  { value: 'All', label: 'All Shifts (Jan → Apr)' },
  { value: 'January', label: 'January Session' },
  { value: 'April', label: 'April Session' },
  { value: 'Advanced', label: 'JEE Advanced' },
];

const SUBJECT_FILTERS: SubjectFilter[] = ['All', 'Physics', 'Chemistry', 'Mathematics'];

export function PreviousYearPapersSection({
  onOpenDownloadPage,
  onOpenPyqSession,
}: PreviousYearPapersSectionProps) {
  const isBlogspot = isBlogspotRuntimeHost();
  const { user, studentProfile } = useAuth();
  const { materials } = useCatalog();
  const isAccountReady = isStudentAccountComplete(Boolean(user), studentProfile);

  const [selectedYear, setSelectedYear] = useState<YearFilter>('All');
  const [selectedSession, setSelectedSession] = useState<SessionFilter>('All');
  const [selectedSubject, setSelectedSubject] = useState<SubjectFilter>('All');

  const allPyqs = useMemo(() => {
    return sortPyqMaterials(
      materials.filter((m) => m.materialType === 'Previous Year Papers'),
    );
  }, [materials]);

  const availableYears = useMemo(() => {
    const detected = getAvailablePyqYears(allPyqs);
    return detected.length > 0 ? detected : [2026, 2025, 2024];
  }, [allPyqs]);

  const filteredPyqs = useMemo(() => {
    return allPyqs.filter((item) => {
      const meta = extractPyqMeta(item);
      if (selectedYear !== 'All' && meta.year !== selectedYear) return false;
      if (selectedSession !== 'All' && meta.session !== selectedSession) return false;
      if (
        selectedSubject !== 'All' &&
        item.subject !== 'All' &&
        item.subject !== selectedSubject
      ) {
        return false;
      }
      return true;
    });
  }, [allPyqs, selectedSession, selectedSubject, selectedYear]);

  const groupedByYear = useMemo(() => {
    const groups = new Map<number, StudyMaterial[]>();
    filteredPyqs.forEach((item) => {
      const year = extractPyqMeta(item).year || 2026;
      const list = groups.get(year) || [];
      list.push(item);
      groups.set(year, list);
    });
    return Array.from(groups.entries()).sort((a, b) => b[0] - a[0]);
  }, [filteredPyqs]);

  const handleResetFilters = () => {
    setSelectedYear('All');
    setSelectedSession('All');
    setSelectedSubject('All');
  };

  return (
    <section
      id="pyq-archive"
      aria-labelledby="pyq-archive-heading"
      className="bg-[#FFFBF7] dark:bg-[#120F0D] border-b border-[#E7E5E4] dark:border-[#352C26]"
    >
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-14 lg:py-20">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-7 border-b border-[#E7E5E4] dark:border-[#352C26]">
          <div>
            <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] mb-2">
              Year-Wise &amp; Shift-Wise Archive · 2026–2024
            </p>
            <h2
              id="pyq-archive-heading"
              className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB]"
            >
              JEE Previous Year Papers (January → April Shifts)
            </h2>
            <p className="mt-2.5 text-sm text-[#57534E] dark:text-[#B8ACA3] max-w-2xl">
              Sorted chronologically from 2026 down to 2024 with January session shifts first, followed by April session shifts and JEE Advanced papers.
            </p>
          </div>

          <div className="text-xs text-[#57534E] dark:text-[#B8ACA3] tabular-nums shrink-0">
            Showing <strong className="text-[#1C1917] dark:text-[#F5F0EB]">{filteredPyqs.length}</strong> of{' '}
            {allPyqs.length} solved papers
          </div>
        </div>

        {/* Dedicated Indexable Session Pages Strip */}
        <div className="mt-5 p-3.5 rounded-2xl bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold tracking-wider uppercase text-[#C2410C] dark:text-[#FB923C] mr-1">
            Direct Session Pages:
          </span>
          {PYQ_SESSION_PAGES.map((cfg) => (
            <a
              key={cfg.id}
              href={isBlogspot ? `/?view=${cfg.blogspotView}` : cfg.routePath}
              onClick={(e) => {
                if (onOpenPyqSession) {
                  e.preventDefault();
                  trackGa4Event('navigation_click', {
                    link_label: cfg.shortLabel,
                    target_anchor: cfg.routePath,
                  });
                  onOpenPyqSession(cfg);
                }
              }}
              className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-[#FFF7ED] dark:bg-[#261F1B] text-[#C2410C] dark:text-[#FB923C] border border-[#FED7AA] dark:border-[#4A3325] hover:bg-[#EA580C] hover:text-white hover:border-[#EA580C] transition-colors whitespace-nowrap"
            >
              {cfg.shortLabel}
            </a>
          ))}
        </div>

        {/* Year, Session (Jan -> Apr), and Subject Filter Controls */}
        <div className="mt-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label="Filter previous year papers by year"
              className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#FFF7ED] dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl w-fit"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedYear === 'All'}
                onClick={() => {
                  setSelectedYear('All');
                  trackGa4Event('filter_materials', { filter_group: 'pyq_year', value: 'All' });
                }}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedYear === 'All'
                    ? 'bg-[#EA580C] text-white shadow-xs'
                    : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#C2410C] dark:hover:text-[#FB923C]'
                }`}
              >
                All Years (2026–2024)
              </button>
              {availableYears.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  role="tab"
                  aria-selected={selectedYear === yr}
                  onClick={() => {
                    setSelectedYear(yr);
                    trackGa4Event('filter_materials', { filter_group: 'pyq_year', value: String(yr) });
                  }}
                  className={`px-3.5 py-1.5 text-xs font-semibold font-mono tabular-nums rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedYear === yr
                      ? 'bg-[#EA580C] text-white shadow-xs'
                      : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#C2410C] dark:hover:text-[#FB923C]'
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>

            <div
              role="tablist"
              aria-label="Filter previous year papers by session"
              className="flex flex-wrap items-center gap-1 p-1 bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl w-fit"
            >
              {SESSION_FILTERS.map((sess) => {
                const active = selectedSession === sess.value;
                return (
                  <button
                    key={sess.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setSelectedSession(sess.value);
                      trackGa4Event('filter_materials', {
                        filter_group: 'pyq_session',
                        value: sess.value,
                      });
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#FFF7ED] dark:bg-[#261F1B] text-[#C2410C] dark:text-[#FB923C] font-semibold'
                        : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                    }`}
                  >
                    {sess.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl">
              {SUBJECT_FILTERS.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSelectedSubject(subj)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedSubject === subj
                      ? 'bg-[#FFF7ED] dark:bg-[#261F1B] text-[#C2410C] dark:text-[#FB923C] font-semibold'
                      : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                  }`}
                >
                  {subj === 'All' ? 'All PCM' : subj}
                </button>
              ))}
            </div>

            {(selectedYear !== 'All' || selectedSession !== 'All' || selectedSubject !== 'All') && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline cursor-pointer"
              >
                Reset PYQ Filters
              </button>
            )}
          </div>
        </div>

        {groupedByYear.length === 0 ? (
          <div className="mt-8 p-10 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl text-center space-y-3">
            <p className="text-sm text-[#57534E] dark:text-[#B8ACA3]">
              No previous year papers matched your selected year or session filter.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl cursor-pointer"
            >
              Show All 2026–2024 Papers
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-10">
            {groupedByYear.map(([year, items]) => (
              <div key={year} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#FED7AA]/70 dark:border-[#352C26]">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] flex items-center justify-center">
                      <Calendar
                        className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C]"
                        aria-hidden="true"
                      />
                    </span>
                    <h3 className="font-display text-xl font-bold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
                      JEE {year} Solved Papers
                    </h3>
                  </div>
                  <span className="text-xs font-mono text-[#57534E] dark:text-[#B8ACA3] tabular-nums">
                    {items.length} Papers · Ordered Jan → Apr
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {items.map((paper) => {
                    const meta = extractPyqMeta(paper);
                    const sessionLabel =
                      meta.session === 'January'
                        ? 'January Session'
                        : meta.session === 'April'
                          ? 'April Session'
                          : meta.session === 'Advanced'
                            ? 'JEE Advanced'
                            : paper.examTrack;

                    return (
                      <article
                        key={paper.id}
                        role="link"
                        tabIndex={0}
                        onClick={() => onOpenDownloadPage(paper)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onOpenDownloadPage(paper);
                          }
                        }}
                        aria-label={`Open ${paper.title}`}
                        className="group bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] hover:border-[#EA580C] rounded-2xl p-5 shadow-xs hover:shadow-md transition-all duration-150 hover:-translate-y-0.5 flex flex-col justify-between gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
                      >
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex flex-wrap items-center gap-1.5 text-[#57534E] dark:text-[#B8ACA3]">
                              <span className="font-mono font-bold text-[#C2410C] dark:text-[#FB923C] tabular-nums">
                                {meta.year || paper.editionOrYear}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#1C1917] dark:text-[#F5F0EB]">
                                {sessionLabel}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{paper.subject === 'All' ? 'PCM Full' : paper.subject}</span>
                            </div>

                            <span className="font-mono text-xs text-[#57534E] dark:text-[#B8ACA3] tabular-nums">
                              {paper.pageCount} pp · {paper.fileSizeLabel}
                            </span>
                          </div>

                          <h4 className="font-display text-base font-bold text-[#1C1917] dark:text-[#F5F0EB] group-hover:text-[#EA580C] dark:group-hover:text-[#FB923C] transition-colors leading-snug">
                            {paper.title}
                          </h4>

                          <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] line-clamp-2 leading-relaxed">
                            {paper.summary}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-[#E7E5E4] dark:border-[#352C26] flex items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#57534E] dark:text-[#B8ACA3] truncate">
                            <FileSpreadsheet className="w-3.5 h-3.5 text-[#EA580C] shrink-0" aria-hidden="true" />
                            {paper.editionOrYear}
                          </span>

                          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#EA580C] group-hover:bg-[#C2410C] rounded-xl transition-colors whitespace-nowrap shrink-0">
                            {isAccountReady ? (
                              <>
                                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                Open Paper PDF
                              </>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                                View &amp; Sign Up
                                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                              </>
                            )}
                          </span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
