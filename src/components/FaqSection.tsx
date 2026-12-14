import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  BookOpenCheck,
  ChevronDown,
  Download,
  HelpCircle,
  ListOrdered,
  Lock,
  Quote,
  Sparkles,
  Table2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import {
  DOWNLOAD_STEPS,
  FORMAT_COMPARISON_ROWS,
  GEO_ENTITY_STATEMENT,
  GEO_INFORMATION_GAIN,
  GEO_SOUND_BITES,
  JEE_FAQS,
} from '../data/jeeMaterialsData';
import { trackGa4Event } from '../services/ga4';
import { FaqCategory, StudyMaterial } from '../types';

interface FaqSectionProps {
  onJumpToMaterial: (material: StudyMaterial) => void;
}

const FAQ_CATEGORIES: FaqCategory[] = [
  'All',
  'PYQs & Papers',
  'Books & Notes',
  'Account & PDFs',
  'Exam Syllabus',
];

export function FaqSection({ onJumpToMaterial }: FaqSectionProps) {
  const { user, studentProfile, downloadMaterialPdf } = useAuth();
  const { materials } = useCatalog();
  const isAccountReady = Boolean(user && studentProfile?.profileCompleted);
  const [selectedCategory, setSelectedCategory] = useState<FaqCategory>('All');
  const [openIndices, setOpenIndices] = useState<number[]>([0, 1, 2, 3]);

  const filteredFaqs = useMemo(() => {
    if (selectedCategory === 'All') return JEE_FAQS;
    return JEE_FAQS.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  const toggleItem = (idx: number, question: string) => {
    const isOpening = !openIndices.includes(idx);
    setOpenIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx],
    );
    if (isOpening) {
      trackGa4Event('faq_expand', { question: question.slice(0, 80) });
    }
  };

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      itemScope
      itemType="https://schema.org/FAQPage"
      className="bg-[#FFFBF7] dark:bg-[#120F0D] border-b border-[#FED7AA] dark:border-[#352C26]"
    >
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-14 lg:py-20 space-y-12">
        {/* FAQ Header & Category Filter */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-7 border-b border-[#FED7AA] dark:border-[#352C26]">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] mb-2">
              <HelpCircle className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
              Answer Engine &amp; Student Guide · Synced with FAQPage Schema
            </p>
            <h2
              id="faq-heading"
              className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB]"
            >
              Frequently Asked Questions about JEE PDFs &amp; PYQs
            </h2>
            <p className="mt-2.5 text-sm text-[#57534E] dark:text-[#B8ACA3] max-w-2xl">
              Direct 40–60 word answers covering JEE books, 2024–2026 January &amp; April shift solved PYQs, subject-wise notes, sample papers, 2026 NTA syllabus updates, and the student sign-up flow.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter FAQ topics"
            className="flex flex-wrap items-center gap-1.5 p-1 bg-[#FFF7ED] dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-xl w-fit"
          >
            {FAQ_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSelectedCategory(category);
                    setOpenIndices([0, 1, 2, 3]);
                    trackGa4Event('filter_faq', { category });
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#EA580C] text-white shadow-xs'
                      : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* AEO Question-Based Cards with Inverted Pyramid Answers */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredFaqs.map((item, idx) => {
            const isOpen = openIndices.includes(idx);
            return (
              <article
                key={item.question}
                itemScope
                itemProp="mainEntity"
                itemType="https://schema.org/Question"
                className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-6 shadow-xs transition-colors hover:border-[#EA580C]"
              >
                <div className="flex items-center justify-between gap-3 text-xs text-[#C2410C] dark:text-[#FB923C] font-semibold mb-2">
                  <span>{item.category}</span>
                  <span className="font-mono text-[11px] text-[#57534E] dark:text-[#B8ACA3]">
                    {item.keywords[0]}
                  </span>
                </div>

                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleItem(idx, item.question)}
                  className="w-full flex items-start justify-between gap-4 text-left cursor-pointer"
                >
                  <h3
                    itemProp="name"
                    className="font-display text-base lg:text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB] leading-snug"
                  >
                    {item.question}
                  </h3>
                  <ChevronDown
                    className={`w-4 h-4 text-[#EA580C] shrink-0 mt-1 transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                <div
                  itemScope
                  itemProp="acceptedAnswer"
                  itemType="https://schema.org/Answer"
                  className={
                    isOpen
                      ? 'mt-3 pt-3 border-t border-[#FED7AA]/70 dark:border-[#352C26] space-y-2'
                      : 'sr-only'
                  }
                >
                  <p itemProp="text" className="text-sm text-[#1C1917] dark:text-[#F5F0EB] font-medium leading-relaxed">
                    {item.answer}
                  </p>
                  {item.supportingDetail && (
                    <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                      {item.supportingDetail}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Scannable AEO Block 1: Step-by-Step <ol> + Study Format Comparison <table> */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Numbered Step-by-Step <ol> */}
          <div className="lg:col-span-5 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-6 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] mb-2">
              <ListOrdered className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
              Step-by-Step Student Access
            </div>
            <h3 className="font-display text-xl font-bold text-[#1C1917] dark:text-[#F5F0EB]">
              How to Sign Up &amp; Download JEE PDFs in 4 Steps
            </h3>
            <p className="mt-1.5 text-xs text-[#57534E] dark:text-[#B8ACA3]">
              Every download returns you directly to the study pack card you selected.
            </p>

            <ol className="mt-5 space-y-3.5">
              {DOWNLOAD_STEPS.map((stepText, index) => (
                <li key={stepText} className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] text-[#C2410C] dark:text-[#FB923C] font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {index + 1}
                  </span>
                  <span className="text-sm text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">{stepText}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Format Comparison HTML <table> */}
          <div className="lg:col-span-7 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl overflow-hidden shadow-xs">
            <div className="px-6 py-4 bg-[#FFF7ED] dark:bg-[#261F1B] border-b border-[#FED7AA] dark:border-[#352C26] flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                  <Table2 className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                  Preparation Format Comparison
                </div>
                <h3 className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB] mt-0.5">
                  Which JEESTUDIO PDF Format Should You Use at Each Stage?
                </h3>
              </div>
              <span className="font-mono text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] whitespace-nowrap">
                5 Study Tracks
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FFFBF7] dark:bg-[#17120F] text-[#57534E] dark:text-[#B8ACA3] border-b border-[#FED7AA] dark:border-[#352C26]">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-semibold">Format</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Included Titles</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Exam Track</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Best For</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Ideal Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#FED7AA]/60 dark:divide-[#352C26]">
                  {FORMAT_COMPARISON_ROWS.map((row) => (
                    <tr key={row.format} className="hover:bg-[#FFF7ED]/50 dark:hover:bg-[#261F1B]/60 transition-colors">
                      <th scope="row" className="px-5 py-3 font-semibold text-[#1C1917] dark:text-[#F5F0EB] whitespace-nowrap">
                        {row.format}
                      </th>
                      <td className="px-4 py-3 text-[#57534E] dark:text-[#B8ACA3]">{row.examples}</td>
                      <td className="px-4 py-3 text-[#C2410C] dark:text-[#FB923C] font-medium whitespace-nowrap">
                        {row.examTrack}
                      </td>
                      <td className="px-4 py-3 text-[#57534E] dark:text-[#B8ACA3]">{row.bestFor}</td>
                      <td className="px-4 py-3 text-[#1C1917] dark:text-[#F5F0EB] font-medium">{row.idealStage}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Uploaded JEE Books & PYQ Quick-Reference Index Table */}
        <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl overflow-hidden shadow-xs">
          <div className="px-6 py-4 bg-[#FFF7ED] dark:bg-[#261F1B] border-b border-[#FED7AA] dark:border-[#352C26] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                Uploaded JEE Books &amp; PYQ Quick-Reference Index
              </h3>
              <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">
                Structured catalog table of all uploaded Physics, Chemistry, and Mathematics PDFs for instant jump and download
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
              {materials.length} Verified PDFs
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFFBF7] dark:bg-[#17120F] text-[#57534E] dark:text-[#B8ACA3] border-b border-[#FED7AA] dark:border-[#352C26]">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">Material / PYQ Title</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Format</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Subject</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Exam</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Pages</th>
                  <th scope="col" className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FED7AA]/60 dark:divide-[#352C26]">
                {materials.map((mat) => (
                  <tr key={mat.id} className="hover:bg-[#FFF7ED]/50 dark:hover:bg-[#261F1B]/60 transition-colors">
                    <td className="px-5 py-3 font-medium text-[#1C1917] dark:text-[#F5F0EB]">{mat.title}</td>
                    <td className="px-4 py-3 text-[#57534E] dark:text-[#B8ACA3] whitespace-nowrap">{mat.materialType}</td>
                    <td className="px-4 py-3 text-[#C2410C] dark:text-[#FB923C] font-semibold whitespace-nowrap">
                      {mat.subject}
                    </td>
                    <td className="px-4 py-3 text-[#57534E] dark:text-[#B8ACA3] whitespace-nowrap">
                      {mat.examTrack === 'Both' ? 'Main & Adv' : mat.examTrack}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#57534E] dark:text-[#B8ACA3] whitespace-nowrap">
                      {mat.pageCount} pp
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onJumpToMaterial(mat)}
                          className="inline-flex items-center gap-1 font-semibold text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB] hover:underline cursor-pointer"
                        >
                          View Card
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void downloadMaterialPdf(mat)}
                          className="inline-flex items-center gap-1 font-semibold text-[#C2410C] dark:text-[#FB923C] hover:text-[#EA580C] hover:underline cursor-pointer"
                        >
                          {isAccountReady ? (
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {isAccountReady ? 'Download PDF' : 'Sign Up & Download'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* GEO Entity Authority, Information Gain & Quotable Soundbites */}
        <div className="bg-[#FFF7ED] dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-6 lg:p-8 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-2.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                <Award className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                About JEESTUDIO · Entity Overview
              </p>
              <h3 className="font-display text-2xl font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                Trusted JEE Study Archive for Class 11th, 12th &amp; 12th+ Students
              </h3>
              <p className="text-sm text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                {GEO_ENTITY_STATEMENT}
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {GEO_INFORMATION_GAIN.map((pillar) => (
                <div
                  key={pillar.title}
                  className="bg-white dark:bg-[#17120F] border border-[#FED7AA] dark:border-[#352C26] rounded-xl p-4 space-y-1.5"
                >
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                    <Sparkles className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
                    Research Methodology
                  </p>
                  <h4 className="font-display text-sm font-bold text-[#1C1917] dark:text-[#F5F0EB] leading-snug">
                    {pillar.title}
                  </h4>
                  <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">{pillar.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-6 border-t border-[#FED7AA] dark:border-[#352C26]">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] mb-3">
              <BookOpenCheck className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
              Key Exam Insights &amp; Verifiable Benchmarks
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {GEO_SOUND_BITES.map((quote) => (
                <blockquote
                  key={quote}
                  className="bg-white dark:bg-[#17120F] border border-[#FED7AA] dark:border-[#352C26] rounded-xl p-4 flex items-start gap-2.5 text-xs text-[#1C1917] dark:text-[#E7E5E4] leading-relaxed"
                >
                  <Quote className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{quote}</span>
                </blockquote>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
