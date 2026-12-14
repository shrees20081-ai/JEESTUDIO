import React, { useState } from 'react';
import {
  ArrowRight,
  Atom,
  BookOpen,
  Calculator,
  FileCheck2,
  FlaskConical,
  Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { HERO_STUDY_IMAGE } from '../data/jeeMaterialsData';
import { trackGa4Event } from '../services/ga4';
import { MaterialTypeFilter, SubjectFilter } from '../types';
import { assetUrl } from '../utils/apiUrl';

interface HeroSectionProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onQuickSelectType: (type: MaterialTypeFilter) => void;
  onQuickSelectSubject: (subject: SubjectFilter) => void;
  onOpenElectrostaticsGuide: () => void;
}

const SUBJECT_CARDS: Array<{
  subject: Exclude<SubjectFilter, 'All'>;
  chapters: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    subject: 'Physics',
    chapters: 'Mechanics · Electrostatics · Optics · Modern Physics',
    Icon: Atom,
  },
  {
    subject: 'Chemistry',
    chapters: 'Organic Mechanisms · Physical Chem · Coordination',
    Icon: FlaskConical,
  },
  {
    subject: 'Mathematics',
    chapters: 'Calculus · Conic Sections · Vectors & 3D · Algebra',
    Icon: Calculator,
  },
];

const QUICK_FORMATS: MaterialTypeFilter[] = [
  'JEE Books',
  'Previous Year Papers',
  'Sample Papers',
  'Notes',
  'Formula Cards',
];

export function HeroSection({
  searchQuery,
  onSearchChange,
  onQuickSelectType,
  onQuickSelectSubject,
  onOpenElectrostaticsGuide,
}: HeroSectionProps) {
  const { user, openSignInModal } = useAuth();
  const { materials } = useCatalog();
  const [imageError, setImageError] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    trackGa4Event('search_materials', {
      search_term: searchQuery.trim() || 'all',
      origin: 'hero_search',
    });
    document.getElementById('library')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handlePickSubject = (subject: Exclude<SubjectFilter, 'All'>) => {
    onQuickSelectSubject(subject);
    onQuickSelectType('All');
    trackGa4Event('select_content', {
      content_type: 'hero_subject_card',
      item_id: subject,
    });
    document.getElementById('library')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handlePickFormat = (type: MaterialTypeFilter) => {
    onQuickSelectType(type);
    onQuickSelectSubject('All');
    trackGa4Event('select_content', {
      content_type: 'hero_format_jump',
      item_id: type,
    });
    const targetSection =
      type === 'Notes'
        ? 'notes-section'
        : type === 'Previous Year Papers'
          ? 'pyq-archive'
          : 'library';
    document.getElementById(targetSection)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="top"
      aria-labelledby="hero-heading"
      className="bg-gradient-to-b from-[#FFF7ED] via-[#FFFBF7] to-[#FFFBF7] dark:from-[#1C1511] dark:via-[#120F0D] dark:to-[#120F0D] border-b border-[#FED7AA]/70 dark:border-[#352C26]"
    >
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] mb-3">
              Free JEE Study Library · Main &amp; Advanced (PCM)
            </p>

            <h1
              id="hero-heading"
              className="font-display text-[clamp(2.15rem,3.9vw,3.35rem)] font-bold tracking-tight leading-[1.08] text-[#1C1917] dark:text-[#F5F0EB] max-w-xl"
            >
              JEE Main &amp; Advanced Books, PYQs, Notes &amp; Formula Cards PDF
            </h1>

            <p className="mt-4 text-base text-[#57534E] dark:text-[#B8ACA3] leading-relaxed max-w-[54ch]">
              Download verified JEE Main and JEE Advanced study PDFs across Physics, Chemistry, and Mathematics: H.C. Verma, I.E. Irodov, year-wise 2024–2026 January &amp; April shift PYQs, NTA mock sample papers, subject-wise notes, and formula cards. Sign up once free to unlock instant downloads.
            </p>

            <form
              onSubmit={handleSearchSubmit}
              className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 max-w-xl"
            >
              <div className="relative flex-1">
                <label htmlFor="hero-search" className="sr-only">
                  Search JEE books, PYQs, notes, or formula cards
                </label>
                <Search
                  className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="hero-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search H.C. Verma, 2026 PYQs, Formula Cards..."
                  className="w-full pl-11 pr-4 py-3.5 text-sm bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#A8A29E] shadow-xs focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-2xl shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore PDFs
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              {QUICK_FORMATS.map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => handlePickFormat(fmt)}
                  className="px-3.5 py-1.5 text-xs font-medium text-[#57534E] dark:text-[#B8ACA3] bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] hover:border-[#EA580C] hover:text-[#C2410C] dark:hover:text-[#FB923C] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {fmt}
                </button>
              ))}
            </div>

            {!user && (
              <div className="mt-6 flex items-center gap-3 text-xs text-[#57534E] dark:text-[#B8ACA3]">
                <FileCheck2 className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C] shrink-0" aria-hidden="true" />
                <span>
                  Unlock instant PDF downloads &amp; My Account bookmarks:{' '}
                  <button
                    type="button"
                    onClick={() => openSignInModal()}
                    className="font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline cursor-pointer"
                  >
                    Create free student account
                  </button>
                </span>
              </div>
            )}

            <div className="mt-4 pt-4 border-t border-[#FED7AA]/70 dark:border-[#352C26] flex flex-wrap items-center gap-2 text-xs text-[#57534E] dark:text-[#B8ACA3]">
              <span className="font-semibold text-[#1C1917] dark:text-[#F5F0EB]">Featured Chapter Guide:</span>
              <a
                href="/physics/electrostatics-jee-notes"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenElectrostaticsGuide();
                }}
                className="inline-flex items-center gap-1 font-semibold text-[#C2410C] dark:text-[#FB923C] hover:text-[#EA580C] hover:underline"
              >
                Electrostatics Class 12 JEE Notes, Formulas &amp; Weightage
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[16/10] bg-[#FFF7ED] dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl overflow-hidden shadow-md">
              {!imageError ? (
                <img
                  src={assetUrl(HERO_STUDY_IMAGE)}
                  alt="JEESTUDIO sunlit orange study desk with JEE Physics textbook, solved PYQ notebook, and geometry compass"
                  fetchPriority="high"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImageError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col justify-between p-8 bg-gradient-to-br from-[#FFF7ED] via-white to-[#FFEDD5] dark:from-[#261F1B] dark:via-[#1C1714] dark:to-[#120F0D]">
                  <span className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">JEESTUDIO</span>
                  <p className="font-display text-2xl font-bold text-[#1C1917] dark:text-[#F5F0EB] max-w-sm">
                    Warm, focused JEE Main &amp; Advanced PDF workspace.
                  </p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-stone-950/80 via-stone-950/35 to-transparent p-6 flex items-end justify-between gap-4">
                <div className="flex items-center gap-2 text-xs font-medium text-white">
                  <BookOpen className="w-4 h-4 text-[#FB923C]" aria-hidden="true" />
                  <span>Verified PCM PDFs · Sign up free to download</span>
                </div>
                <span className="font-mono text-xs text-[#FDBA74] tabular-nums shrink-0">
                  {materials.length} PDF Packs
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12">
          <p className="text-xs font-semibold text-[#57534E] dark:text-[#B8ACA3] mb-3.5">
            What are you studying today? Pick a subject to jump straight in:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {SUBJECT_CARDS.map(({ subject, chapters, Icon }) => {
              const count = materials.filter(
                (m) => m.subject === subject || m.subject === 'All',
              ).length;
              return (
                <button
                  key={subject}
                  type="button"
                  onClick={() => handlePickSubject(subject)}
                  className="group text-left bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] hover:border-[#EA580C] rounded-2xl p-5 shadow-xs hover:shadow-md transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.99] cursor-pointer flex items-center gap-4"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] flex items-center justify-center shrink-0 group-hover:bg-[#EA580C] transition-colors">
                    <Icon
                      className="w-5 h-5 text-[#EA580C] dark:text-[#FB923C] group-hover:text-white transition-colors"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold text-[#1C1917] dark:text-[#F5F0EB] group-hover:text-[#C2410C] dark:group-hover:text-[#FB923C] transition-colors">
                        {subject}
                      </span>
                      <span className="font-mono text-xs text-[#C2410C] dark:text-[#FB923C] tabular-nums">
                        {count} PDFs
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#57534E] dark:text-[#B8ACA3] truncate">{chapters}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
