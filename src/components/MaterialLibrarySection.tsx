import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  CheckCircle2,
  Download,
  Lock,
  Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { trackGa4Event } from '../services/ga4';
import { updateDocumentSeoContext } from '../services/seoHead';
import {
  ExamTrackFilter,
  MaterialTypeFilter,
  StudyMaterial,
  SubjectFilter,
} from '../types';
import { isStudentAccountComplete } from '../utils/studentAuth';
import {
  comparePyqMaterials,
  extractPyqMeta,
  getAvailablePyqYears,
} from '../utils/pyqSort';

interface MaterialLibrarySectionProps {
  selectedType: MaterialTypeFilter;
  onSelectType: (type: MaterialTypeFilter) => void;
  selectedSubject: SubjectFilter;
  onSelectSubject: (subject: SubjectFilter) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenGuideRoute: (route: string) => void;
  onOpenDownloadPage: (material: StudyMaterial) => void;
}

const MATERIAL_TYPES: MaterialTypeFilter[] = [
  'All',
  'JEE Books',
  'Previous Year Papers',
  'Sample Papers',
  'Notes',
  'Formula Cards',
];

const SUBJECTS: SubjectFilter[] = ['All', 'Physics', 'Chemistry', 'Mathematics'];
const EXAM_TRACKS: ExamTrackFilter[] = ['All', 'JEE Main', 'JEE Advanced'];

export function MaterialLibrarySection({
  selectedType,
  onSelectType,
  selectedSubject,
  onSelectSubject,
  searchQuery,
  onSearchChange,
  onOpenGuideRoute,
  onOpenDownloadPage,
}: MaterialLibrarySectionProps) {
  const {
    user,
    studentProfile,
    downloadMaterialPdf,
    toggleBookmark,
    isBookmarked,
    recentRedirectMaterialId,
    clearRedirectNotice,
  } = useAuth();
  const { materials } = useCatalog();

  const isAccountReady = isStudentAccountComplete(Boolean(user), studentProfile);
  const [examTrack, setExamTrack] = useState<ExamTrackFilter>('All');
  const [pyqYearFilter, setPyqYearFilter] = useState<'All' | number>('All');
  const [pyqSessionFilter, setPyqSessionFilter] = useState<'All' | 'January' | 'April' | 'Advanced'>('All');
  const [downloadedFeedbackId, setDownloadedFeedbackId] = useState<string | null>(null);

  const availablePyqYears = useMemo(() => {
    const pyqs = materials.filter((m) => m.materialType === 'Previous Year Papers');
    const years = getAvailablePyqYears(pyqs);
    return years.length > 0 ? years : [2026, 2025, 2024];
  }, [materials]);

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = materials.filter((item) => {
      if (selectedType !== 'All' && item.materialType !== selectedType) return false;
      if (selectedSubject !== 'All' && item.subject !== 'All' && item.subject !== selectedSubject) {
        return false;
      }
      if (examTrack !== 'All' && item.examTrack !== 'Both' && item.examTrack !== examTrack) {
        return false;
      }
      if (selectedType === 'Previous Year Papers') {
        const meta = extractPyqMeta(item);
        if (pyqYearFilter !== 'All' && meta.year !== pyqYearFilter) return false;
        if (pyqSessionFilter !== 'All' && meta.session !== pyqSessionFilter) return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.authorOrSource.toLowerCase().includes(q) ||
        item.editionOrYear.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.topics.some((t) => t.toLowerCase().includes(q))
      );
    });

    if (selectedType === 'Previous Year Papers') {
      return [...matched].sort(comparePyqMaterials);
    }

    return [...matched].sort((a, b) => {
      if (a.materialType === 'Previous Year Papers' && b.materialType === 'Previous Year Papers') {
        return comparePyqMaterials(a, b);
      }
      return 0;
    });
  }, [examTrack, materials, pyqSessionFilter, pyqYearFilter, searchQuery, selectedSubject, selectedType]);

  const handleTypeChange = (type: MaterialTypeFilter) => {
    onSelectType(type);
    if (type !== 'Previous Year Papers') {
      setPyqYearFilter('All');
      setPyqSessionFilter('All');
    }
    trackGa4Event('filter_materials', {
      filter_group: 'material_type',
      value: type,
    });
  };

  const handleSubjectChange = (nextSubject: SubjectFilter) => {
    onSelectSubject(nextSubject);
    trackGa4Event('filter_materials', {
      filter_group: 'subject',
      value: nextSubject,
    });
  };

  const handleExamChange = (nextExam: ExamTrackFilter) => {
    setExamTrack(nextExam);
    trackGa4Event('filter_materials', {
      filter_group: 'exam_track',
      value: nextExam,
    });
  };

  const handleSelectMaterialCard = (material: StudyMaterial) => {
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set('material', material.slug);
    window.history.replaceState({}, '', `${nextUrl.pathname}${nextUrl.search}#material-card-${material.id}`);
    updateDocumentSeoContext({
      title: `${material.title} — JEESTUDIO PDF`,
      description: material.summary,
      learningResourceName: material.title,
      materialSlug: material.slug,
      materialType: material.materialType,
      authorOrSource: material.authorOrSource,
      examTrack: material.examTrack,
      pageCount: material.pageCount,
      subject: material.subject,
    });
  };

  const handleOpenCard = (material: StudyMaterial) => {
    onOpenDownloadPage(material);
  };

  const handleDownload = async (material: StudyMaterial) => {
    if (!isAccountReady) {
      onOpenDownloadPage(material);
      return;
    }
    handleSelectMaterialCard(material);
    const completed = await downloadMaterialPdf(material);
    if (completed) {
      setDownloadedFeedbackId(material.id);
      window.setTimeout(() => {
        setDownloadedFeedbackId((prev) => (prev === material.id ? null : prev));
      }, 3000);
    }
  };

  const resetFilters = () => {
    onSelectType('All');
    onSelectSubject('All');
    setExamTrack('All');
    setPyqYearFilter('All');
    setPyqSessionFilter('All');
    onSearchChange('');
  };

  return (
    <section
      id="library"
      aria-labelledby="library-heading"
      className="bg-[#FFFBF7] dark:bg-[#120F0D] border-b border-[#E7E5E4] dark:border-[#352C26]"
    >
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-14 lg:py-20">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-7 border-b border-[#E7E5E4] dark:border-[#352C26]">
          <div>
            <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] mb-2">
              All JEE Books, PYQs, Mocks, Notes &amp; Formula Cards
            </p>
            <h2
              id="library-heading"
              className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB]"
            >
              Browse &amp; download JEE study PDFs
            </h2>
          </div>

          <div className="w-full lg:w-80 relative">
            <label htmlFor="material-search" className="sr-only">
              Search JEE books, PYQs, notes, or chapters
            </label>
            <Search
              className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="material-search"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (e.target.value.trim().length >= 3) {
                  trackGa4Event('search_materials', { search_term: e.target.value.trim() });
                }
              }}
              placeholder="Search chapter, book, or year..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#EA580C]"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filter by material format"
            className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#FFF7ED] dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl w-fit"
          >
            {MATERIAL_TYPES.map((type) => {
              const active = selectedType === type;
              return (
                <button
                  key={type}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleTypeChange(type)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#EA580C] text-white shadow-xs'
                      : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#C2410C] dark:hover:text-[#FB923C]'
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl">
              {SUBJECTS.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => handleSubjectChange(subj)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedSubject === subj
                      ? 'bg-[#FFF7ED] dark:bg-[#261F1B] text-[#C2410C] dark:text-[#FB923C] font-semibold'
                      : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl">
              {EXAM_TRACKS.map((track) => (
                <button
                  key={track}
                  type="button"
                  onClick={() => handleExamChange(track)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    examTrack === track
                      ? 'bg-[#FFF7ED] dark:bg-[#261F1B] text-[#C2410C] dark:text-[#FB923C] font-semibold'
                      : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                  }`}
                >
                  {track}
                </button>
              ))}
            </div>
          </div>
        </div>

        {selectedType === 'Previous Year Papers' && (
          <div className="mt-3 flex flex-wrap items-center gap-3 p-3 bg-[#FFF7ED] dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl">
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[11px] font-semibold text-[#C2410C] dark:text-[#FB923C] mr-1">
                Year:
              </span>
              {(['All', ...availablePyqYears] as Array<'All' | number>).map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setPyqYearFilter(yr)}
                  className={`px-2.5 py-1 text-xs font-mono font-semibold rounded-lg transition-colors cursor-pointer ${
                    pyqYearFilter === yr
                      ? 'bg-[#EA580C] text-white'
                      : 'bg-white dark:bg-[#241E1A] text-[#57534E] dark:text-[#B8ACA3] border border-[#E7E5E4] dark:border-[#352C26]'
                  }`}
                >
                  {yr === 'All' ? 'All (2026–2024)' : yr}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[11px] font-semibold text-[#C2410C] dark:text-[#FB923C] mr-1">
                Session:
              </span>
              {(['All', 'January', 'April', 'Advanced'] as const).map((sess) => (
                <button
                  key={sess}
                  type="button"
                  onClick={() => setPyqSessionFilter(sess)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    pyqSessionFilter === sess
                      ? 'bg-[#EA580C] text-white'
                      : 'bg-white dark:bg-[#241E1A] text-[#57534E] dark:text-[#B8ACA3] border border-[#E7E5E4] dark:border-[#352C26]'
                  }`}
                >
                  {sess === 'All' ? 'All (Jan → Apr)' : sess === 'Advanced' ? 'JEE Adv' : `${sess} Shift`}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between text-xs text-[#57534E] dark:text-[#B8ACA3]">
          <span className="tabular-nums">
            Showing <strong className="text-[#1C1917] dark:text-[#F5F0EB]">{filteredMaterials.length}</strong> of{' '}
            {materials.length} study packs
          </span>
          {(selectedType !== 'All' ||
            selectedSubject !== 'All' ||
            examTrack !== 'All' ||
            pyqYearFilter !== 'All' ||
            pyqSessionFilter !== 'All' ||
            searchQuery.trim() !== '') && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline cursor-pointer"
            >
              Show Everything
            </button>
          )}
        </div>

        {filteredMaterials.length === 0 ? (
          <div className="mt-8 p-12 border border-[#FED7AA] dark:border-[#352C26] rounded-3xl bg-white dark:bg-[#1C1714] text-center">
            <p className="text-sm text-[#57534E] dark:text-[#B8ACA3]">
              No PDFs matched your filters. Try clearing your search or switching subjects.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 px-5 py-2.5 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-6 flex flex-col gap-3">
            {filteredMaterials.map((item) => {
              const bookmarked = isBookmarked(item.id);
              const justDownloaded = downloadedFeedbackId === item.id;
              const isReturnedTarget = recentRedirectMaterialId === item.id;

              return (
                <article
                  key={item.id}
                  id={`material-card-${item.id}`}
                  role="link"
                  tabIndex={0}
                  aria-label={`Open ${item.title} (${item.subject === 'All' ? 'All Subjects' : item.subject} ${item.materialType})`}
                  onClick={() => handleOpenCard(item)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOpenCard(item);
                    }
                  }}
                  className={`group bg-white dark:bg-[#1C1714] rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:-translate-y-0.5 active:scale-[0.998] transition-all duration-150 scroll-mt-24 border cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] ${
                    isReturnedTarget
                      ? 'border-[#EA580C] ring-2 ring-[#FDBA74] dark:ring-[#C2410C]'
                      : 'border-[#E7E5E4] dark:border-[#352C26] hover:border-[#FDBA74] dark:hover:border-[#EA580C]'
                  }`}
                >
                  {isReturnedTarget && (
                    <div className="px-4 sm:px-5 py-2 bg-[#FFEDD5] dark:bg-[#2E2118] border-b border-[#FED7AA] dark:border-[#6B3E21] flex items-center justify-between gap-3 text-xs text-[#9A3412] dark:text-[#FDBA74]">
                      <span className="inline-flex items-center gap-2 font-semibold">
                        <CheckCircle2 className="w-4 h-4 text-[#EA580C] shrink-0" aria-hidden="true" />
                        Account ready! Returned to this material &amp; unlocked PDF access.
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          clearRedirectNotice();
                        }}
                        className="text-[11px] font-semibold underline cursor-pointer shrink-0"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}

                  <div className="px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col md:flex-row md:items-center justify-between gap-3.5 md:gap-6">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57534E] dark:text-[#B8ACA3]">
                        <span className="font-semibold text-[#C2410C] dark:text-[#FB923C]">
                          {item.subject === 'All' ? 'All Subjects' : item.subject}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#1C1917] dark:text-[#F5F0EB]">
                          {item.materialType}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.examTrack === 'Both' ? 'Main & Adv' : item.examTrack}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {item.pageCount}p ({item.fileSizeLabel})
                        </span>
                      </div>

                      <h3 className="mt-1 font-display text-base sm:text-lg font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB] group-hover:text-[#EA580C] dark:group-hover:text-[#FB923C] transition-colors truncate">
                        {item.title}
                      </h3>

                      <p className="mt-0.5 text-xs sm:text-sm text-[#57534E] dark:text-[#B8ACA3] line-clamp-1">
                        {item.authorOrSource} ({item.editionOrYear}) — {item.summary}
                      </p>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        {item.guideRoute && (
                          <a
                            href={item.guideRoute}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              onOpenGuideRoute(item.guideRoute!);
                            }}
                            className="inline-flex items-center gap-1 font-semibold text-[#C2410C] dark:text-[#FB923C] hover:text-[#EA580C] hover:underline"
                          >
                            Read Full Chapter Guide
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        )}
                        {item.topics.slice(0, 3).map((topic) => (
                          <span
                            key={topic}
                            className="text-[#57534E] dark:text-[#B8ACA3] truncate max-w-[220px]"
                          >
                            • {topic}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        aria-label={
                          bookmarked
                            ? `Remove bookmark for ${item.title}`
                            : `Bookmark ${item.title}`
                        }
                        aria-pressed={bookmarked}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectMaterialCard(item);
                          void toggleBookmark(item);
                        }}
                        className={`min-w-[40px] min-h-[40px] flex items-center justify-center p-2 rounded-xl border transition-colors shrink-0 cursor-pointer ${
                          bookmarked
                            ? 'bg-[#EA580C] border-[#EA580C] text-white'
                            : 'bg-[#FFFBF7] dark:bg-[#261F1B] border-[#FED7AA] dark:border-[#4A3325] text-[#C2410C] dark:text-[#FB923C] hover:bg-[#FFEDD5] dark:hover:bg-[#352C26]'
                        }`}
                      >
                        <Bookmark className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDownload(item);
                        }}
                        className="min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {justDownloaded ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-white" aria-hidden="true" />
                            PDF Saved
                          </>
                        ) : isAccountReady ? (
                          <>
                            <Download className="w-4 h-4" aria-hidden="true" />
                            Download PDF
                          </>
                        ) : (
                          <>
                            <Lock className="w-4 h-4" aria-hidden="true" />
                            {user ? 'Finish Setup & Download' : 'Sign Up & Download'}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
