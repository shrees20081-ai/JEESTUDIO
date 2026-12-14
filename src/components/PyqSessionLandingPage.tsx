import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Lock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import {
  filterMaterialsForPyqSession,
  PYQ_SESSION_PAGES,
  PyqSessionPageConfig,
} from '../data/pyqSessionPages';
import { StudyMaterial, SubjectFilter } from '../types';
import { isBlogspotRuntimeHost } from '../utils/apiUrl';
import { isStudentAccountComplete } from '../utils/studentAuth';

interface PyqSessionLandingPageProps {
  session: PyqSessionPageConfig;
  onNavigateHome: (sectionId?: string) => void;
  onOpenDownloadPage: (material: StudyMaterial) => void;
  onOpenSessionPage: (session: PyqSessionPageConfig) => void;
}

const SUBJECT_TABS: SubjectFilter[] = ['All', 'Physics', 'Chemistry', 'Mathematics'];

export function PyqSessionLandingPage({
  session,
  onNavigateHome,
  onOpenDownloadPage,
  onOpenSessionPage,
}: PyqSessionLandingPageProps) {
  const { user, studentProfile } = useAuth();
  const { materials } = useCatalog();
  const isAccountReady = isStudentAccountComplete(Boolean(user), studentProfile);
  const [selectedSubject, setSelectedSubject] = useState<SubjectFilter>('All');

  const sessionPapers = useMemo(() => {
    const matched = filterMaterialsForPyqSession(materials, session);
    if (selectedSubject === 'All') return matched;
    return matched.filter(
      (item) => item.subject === 'All' || item.subject === selectedSubject,
    );
  }, [materials, selectedSubject, session]);

  const isBlogspot = isBlogspotRuntimeHost();
  const resolveSessionHref = (cfg: PyqSessionPageConfig) =>
    isBlogspot ? `/?view=${cfg.blogspotView}` : cfg.routePath;

  return (
    <article className="bg-[#FFFBF7] dark:bg-[#120F0D] min-h-[calc(100vh-8rem)]">
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-10 lg:py-14 space-y-10">
        {/* Breadcrumb + Back */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] dark:text-[#B8ACA3]">
            <a
              href={isBlogspot ? '/?view=home' : '/'}
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline"
            >
              JEESTUDIO
            </a>
            <span aria-hidden="true">/</span>
            <a
              href={isBlogspot ? '/#pyq-archive' : '/#pyq-archive'}
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome('pyq-archive');
              }}
              className="hover:text-[#1C1917] dark:hover:text-[#F5F0EB]"
            >
              Previous Year Papers
            </a>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#1C1917] dark:text-[#F5F0EB]">
              {session.shortLabel}
            </span>
          </nav>

          <button
            type="button"
            onClick={() => onNavigateHome('pyq-archive')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            All 2024–2026 PYQ Shifts
          </button>
        </div>

        {/* Hero Summary */}
        <header className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
            <Calendar className="w-4 h-4" aria-hidden="true" />
            <span>
              {session.year === 'All' ? '2025 & 2024 Archive' : `Exam Year ${session.year}`} ·{' '}
              {session.session === 'Advanced' ? 'JEE Advanced' : `${session.session} Session`}
            </span>
          </div>

          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB] leading-tight">
            {session.heading}
          </h1>

          <p className="text-sm sm:text-base text-[#57534E] dark:text-[#B8ACA3] max-w-3xl leading-relaxed">
            {session.intro}
          </p>

          <ul className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            {session.highlights.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed"
              >
                <CheckCircle2 className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </header>

        {/* Session Papers List */}
        <section aria-labelledby="session-papers-heading" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2
                id="session-papers-heading"
                className="font-display text-xl sm:text-2xl font-bold text-[#1C1917] dark:text-[#F5F0EB]"
              >
                Solved {session.shortLabel} PDFs ({sessionPapers.length})
              </h2>
              <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] mt-1">
                Select any shift or paper below to view syllabus topics and download the verified PDF.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl w-fit">
              {SUBJECT_TABS.map((subj) => (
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
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sessionPapers.map((paper) => (
              <article
                key={paper.id}
                className="group bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] hover:border-[#EA580C] rounded-2xl p-5 shadow-xs transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E] dark:text-[#B8ACA3]">
                    <span className="font-mono font-bold text-[#C2410C] dark:text-[#FB923C]">
                      {paper.editionOrYear} · {paper.subject === 'All' ? 'PCM Full' : paper.subject}
                    </span>
                    <span className="font-mono tabular-nums">
                      {paper.pageCount} pp · {paper.fileSizeLabel}
                    </span>
                  </div>

                  <h3 className="font-display text-base sm:text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB] leading-snug">
                    <a
                      href={
                        isBlogspot
                          ? `/?view=download&material=${encodeURIComponent(paper.slug)}`
                          : `/materials/${encodeURIComponent(paper.slug)}`
                      }
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenDownloadPage(paper);
                      }}
                      className="hover:text-[#EA580C] dark:hover:text-[#FB923C] transition-colors"
                    >
                      {paper.title}
                    </a>
                  </h3>

                  <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                    {paper.summary}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E7E5E4] dark:border-[#352C26] flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#57534E] dark:text-[#B8ACA3]">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
                    {paper.examTrack}
                  </span>

                  <a
                    href={
                      isBlogspot
                        ? `/?view=download&material=${encodeURIComponent(paper.slug)}`
                        : `/materials/${encodeURIComponent(paper.slug)}`
                    }
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenDownloadPage(paper);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl transition-colors whitespace-nowrap shrink-0"
                  >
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
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Cross-Links to All Other Dedicated PYQ Session Pages */}
        <section
          aria-labelledby="other-sessions-heading"
          className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-6 space-y-4"
        >
          <h2
            id="other-sessions-heading"
            className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]"
          >
            Browse Other JEE Main &amp; Advanced Session Archives
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {PYQ_SESSION_PAGES.map((cfg) => {
              const active = cfg.id === session.id;
              return (
                <a
                  key={cfg.id}
                  href={resolveSessionHref(cfg)}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenSessionPage(cfg);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors ${
                    active
                      ? 'bg-[#EA580C] text-white border-[#EA580C]'
                      : 'bg-[#FFFBF7] dark:bg-[#120F0D] text-[#1C1917] dark:text-[#F5F0EB] border-[#FED7AA] dark:border-[#352C26] hover:border-[#EA580C] hover:text-[#C2410C] dark:hover:text-[#FB923C]'
                  }`}
                >
                  {cfg.shortLabel}
                </a>
              );
            })}
          </div>
        </section>

        {/* FAQs */}
        {session.faqs.length > 0 && (
          <section aria-labelledby="session-faq-heading" className="space-y-3">
            <h2
              id="session-faq-heading"
              className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]"
            >
              Frequently Asked Questions — {session.shortLabel}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {session.faqs.map((faq) => (
                <div
                  key={faq.question}
                  className="p-5 bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-2xl space-y-2"
                >
                  <h3 className="text-sm font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                    {faq.question}
                  </h3>
                  <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
