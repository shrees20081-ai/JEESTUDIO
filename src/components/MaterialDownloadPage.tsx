import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  HelpCircle,
  Lightbulb,
  ShieldCheck,
  Table2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { StudyMaterial } from '../types';
import { buildMaterialFaqs } from '../utils/materialSeo';
import { isStudentAccountComplete } from '../utils/studentAuth';
import { StudentAuthCard } from './StudentAuthCard';

interface MaterialDownloadPageProps {
  material: StudyMaterial;
  justSignedUp: boolean;
  onNavigateHome: (sectionId?: string) => void;
  onOpenDownloadPage: (material: StudyMaterial) => void;
  onOpenGuideRoute: (route: string) => void;
  onOpenAccount: () => void;
}

export function MaterialDownloadPage({
  material,
  justSignedUp,
  onNavigateHome,
  onOpenDownloadPage,
  onOpenGuideRoute,
  onOpenAccount,
}: MaterialDownloadPageProps) {
  const {
    user,
    studentProfile,
    downloadMaterialPdf,
    toggleBookmark,
    isBookmarked,
  } = useAuth();
  const { materials } = useCatalog();

  const isAccountReady = isStudentAccountComplete(Boolean(user), studentProfile);
  const bookmarked = isBookmarked(material.id);
  const [downloadedCount, setDownloadedCount] = useState(0);

  const relatedMaterials = useMemo(() => {
    return materials
      .filter(
        (item) =>
          item.id !== material.id &&
          (item.subject === material.subject ||
            item.subject === 'All' ||
            material.subject === 'All' ||
            item.materialType === material.materialType),
      )
      .slice(0, 3);
  }, [material.id, material.materialType, material.subject, materials]);

  const materialFaqs = useMemo(() => buildMaterialFaqs(material), [material]);

  const handleDownloadClick = async () => {
    if (!isAccountReady) {
      document.getElementById('material-auth-panel')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    const ok = await downloadMaterialPdf(material);
    if (ok) {
      setDownloadedCount((c) => c + 1);
    }
  };

  const highlightList =
    material.highlights && material.highlights.length > 0
      ? material.highlights
      : material.previewPages[0]?.keyPoints || [];

  const firstPreview = material.previewPages[0];
  const sectionReturnTarget =
    material.materialType === 'Notes'
      ? 'notes-section'
      : material.materialType === 'Previous Year Papers'
        ? 'pyq-archive'
        : 'library';

  return (
    <section
      aria-labelledby="download-page-heading"
      className="min-h-[calc(100vh-8rem)] bg-gradient-to-b from-[#FFF7ED] via-[#FFFBF7] to-[#FFFBF7] dark:from-[#1C1511] dark:via-[#120F0D] dark:to-[#120F0D] pb-24 md:pb-16"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-10 space-y-6">
        {/* Top Breadcrumb + Back Link */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#57534E] dark:text-[#B8ACA3]">
            <button
              type="button"
              onClick={() => onNavigateHome(sectionReturnTarget)}
              className="inline-flex items-center gap-1.5 min-h-[40px] pr-2 font-semibold text-[#C2410C] dark:text-[#FB923C] hover:text-[#EA580C] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back to{' '}
              {material.materialType === 'Notes'
                ? 'Notes'
                : material.materialType === 'Previous Year Papers'
                  ? 'PYQ Archive'
                  : 'Study Library'}
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-[#A8A29E]" aria-hidden="true" />
            <span>{material.materialType}</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#A8A29E]" aria-hidden="true" />
            <span className="text-[#1C1917] dark:text-[#F5F0EB] font-medium truncate max-w-[240px] sm:max-w-md">
              {material.title}
            </span>
          </nav>

          {isAccountReady && (
            <button
              type="button"
              onClick={onOpenAccount}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] hover:bg-[#FFF7ED] dark:hover:bg-[#261F1B] rounded-xl cursor-pointer"
            >
              <FolderOpen className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C]" aria-hidden="true" />
              Open My Account
            </button>
          )}
        </div>

        {/* Success Banner after Signup / Download */}
        {(justSignedUp || downloadedCount > 0) && isAccountReady && (
          <div className="p-4 sm:p-5 bg-[#FFEDD5] dark:bg-[#2E2118] border border-[#FDBA74] dark:border-[#6B3E21] rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#9A3412] dark:text-[#FDBA74]">
            <div className="flex items-start sm:items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
              <div>
                <p className="font-bold text-sm text-[#1C1917] dark:text-[#F5F0EB]">
                  {downloadedCount > 0
                    ? material.externalUrl && !material.hasAttachedPdf
                      ? 'Opening verified external material link!'
                      : 'Your PDF is downloading now!'
                    : 'Account verified & PDF unlocked!'}
                </p>
                <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] mt-0.5">
                  Signed in as {studentProfile?.displayName} ({studentProfile?.mobileNumber}
                  {studentProfile?.studentClass ? ` · Class ${studentProfile.studentClass}` : ''}).
                  Saved automatically in My Account.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Split Layout: Left = Focusing Material Details & SEO/AEO/GEO; Right = Sign-Up / Download Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* LEFT COLUMN (7/12): Focusing Material Details */}
          <div className="lg:col-span-7 space-y-6">
            <article className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl overflow-hidden shadow-sm">
              <div className="px-5 sm:px-7 py-4 bg-[#FFF7ED] dark:bg-[#261F1B] border-b border-[#FED7AA] dark:border-[#352C26] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] dark:text-[#B8ACA3]">
                  <span className="font-semibold text-[#C2410C] dark:text-[#FB923C]">
                    {material.subject === 'All' ? 'All Subjects (PCM)' : material.subject}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#1C1917] dark:text-[#F5F0EB]">
                    {material.materialType}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {material.tag || (material.examTrack === 'Both' ? 'JEE Main & Adv' : material.examTrack)}
                  </span>
                </div>

                <span className="font-mono text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] tabular-nums">
                  {material.pageCount} Pages · {material.fileSizeLabel}
                </span>
              </div>

              <div className="p-5 sm:p-7 space-y-6">
                <div className="space-y-3">
                  <h1
                    id="download-page-heading"
                    className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB] leading-tight"
                  >
                    {material.title}
                  </h1>
                  <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">
                    {material.authorOrSource} · {material.dateUploaded || material.editionOrYear} ·{' '}
                    <span className="font-mono">{material.filename}</span>
                  </p>
                  <p className="text-sm text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                    {material.summary}
                  </p>
                </div>

                {material.guideRoute && (
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenGuideRoute(material.guideRoute!)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] hover:border-[#EA580C] rounded-xl transition-colors cursor-pointer"
                    >
                      Open Interactive Study Guide
                      <ArrowUpRight className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {/* Chapters & Highlights */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#FED7AA]/70 dark:border-[#352C26]">
                  <div className="bg-[#FFFBF7] dark:bg-[#17120F] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-4 sm:p-5 space-y-3">
                    <h2 className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                      Chapters &amp; Topics Included
                    </h2>
                    <ul className="space-y-2 text-xs text-[#1C1917] dark:text-[#E7E5E4]">
                      {material.topics.map((topic) => (
                        <li key={topic} className="flex items-start gap-2">
                          <span className="text-[#EA580C] font-bold" aria-hidden="true">
                            •
                          </span>
                          <span>{topic}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-4 sm:p-5 space-y-3">
                    <h2 className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                      Key Exam Takeaways
                    </h2>
                    <ul className="space-y-2 text-xs text-[#57534E] dark:text-[#B8ACA3]">
                      {highlightList.slice(0, 5).map((pt) => (
                        <li key={pt} className="leading-relaxed">
                          • {pt}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Formula & Sample Solved Preview (AEO/GEO rich preview) */}
                {firstPreview && (
                  <div className="bg-[#FFFBF7] dark:bg-[#17120F] border border-[#E7E5E4] dark:border-[#352C26] rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="font-display text-base font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                        Preview: {firstPreview.heading}
                      </h2>
                      <span className="font-mono text-[11px] text-[#57534E] dark:text-[#B8ACA3]">
                        Page {firstPreview.pageNumber}
                      </span>
                    </div>

                    {firstPreview.formulas.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-[11px] font-semibold text-[#C2410C] dark:text-[#FB923C]">
                          Core Formulas Inside This PDF
                        </p>
                        <div className="grid grid-cols-1 gap-2">
                          {firstPreview.formulas.map((formula) => (
                            <div
                              key={formula}
                              className="px-3.5 py-2.5 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-xl font-mono text-xs text-[#1C1917] dark:text-[#F5F0EB]"
                            >
                              {formula}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {firstPreview.sampleProblem && (
                      <div className="p-4 bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl space-y-2">
                        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                          <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                          Sample Solved Problem
                        </p>
                        <p className="text-xs font-medium text-[#1C1917] dark:text-[#F5F0EB] leading-relaxed">
                          {firstPreview.sampleProblem.prompt}
                        </p>
                        <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed pt-1 border-t border-[#E7E5E4] dark:border-[#352C26]">
                          <strong className="text-[#1C1917] dark:text-[#F5F0EB]">Solution: </strong>
                          {firstPreview.sampleProblem.solution}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Optional Chapter Breakdown Table */}
                {material.chapterRows && material.chapterRows.length > 0 && (
                  <div className="bg-[#FFFBF7] dark:bg-[#17120F] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl overflow-hidden">
                    <div className="px-5 py-3.5 bg-[#FFF7ED] dark:bg-[#261F1B] border-b border-[#FED7AA] dark:border-[#352C26] flex items-center gap-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                      <Table2 className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                      Chapter Breakdown
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-white dark:bg-[#1C1714] text-[#57534E] dark:text-[#B8ACA3] border-b border-[#FED7AA] dark:border-[#352C26]">
                          <tr>
                            <th scope="col" className="px-5 py-3 font-semibold">Volume / Module</th>
                            <th scope="col" className="px-5 py-3 font-semibold">Included Chapters</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#FED7AA]/60 dark:divide-[#352C26]">
                          {material.chapterRows.map((row, idx) => (
                            <tr key={`${row.volume}-${idx}`}>
                              <th
                                scope="row"
                                className="px-5 py-3 font-semibold text-[#1C1917] dark:text-[#F5F0EB] whitespace-nowrap align-top"
                              >
                                {row.volume}
                              </th>
                              <td className="px-5 py-3 text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                                {row.chapters}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </article>

            {/* Per-Material SEO / AEO / GEO Q&A Block */}
            <section
              aria-labelledby="material-faq-heading"
              className="bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-3xl p-5 sm:p-7 space-y-4 shadow-xs"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                <HelpCircle className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                Quick Answers &amp; Syllabus Context (AEO)
              </div>
              <h2
                id="material-faq-heading"
                className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]"
              >
                Frequently Asked Questions about This Study Pack
              </h2>
              <div className="divide-y divide-[#E7E5E4] dark:divide-[#352C26]">
                {materialFaqs.map((faq) => (
                  <div key={faq.question} className="py-3.5 first:pt-1 last:pb-1 space-y-1.5">
                    <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0EB]">
                      {faq.question}
                    </h3>
                    <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Tailored How to Study This Pack Guide */}
            <section
              aria-labelledby="study-strategy-heading"
              className="bg-[#FFFBF7] dark:bg-[#17120F] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-5 sm:p-7 space-y-4"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                <Lightbulb className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                Recommended Study Method
              </div>
              <h2
                id="study-strategy-heading"
                className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]"
              >
                How to Study This {material.materialType} Pack Effectively
              </h2>
              <div className="space-y-3 text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                <p>
                  {material.materialType === 'Previous Year Papers'
                    ? `Attempt ${material.title} in a strict 180-minute uninterrupted block before inspecting solutions. Spend 45 minutes on Chemistry first, 55 minutes on Physics, and reserve 80 minutes for Mathematics calculations, tagging any conceptual gaps for same-day revision.`
                    : material.materialType === 'Formula Cards'
                      ? `Use these ${material.subject === 'All' ? 'PCM' : material.subject} formula cards for 15-minute daily active recall—cover the right-hand expressions and verify signs, units, and boundary conditions before solving timed questions.`
                      : material.materialType === 'Sample Papers'
                        ? `Simulate full exam conditions on an OMR or CBT timer without pausing between subjects. Record negative-marking slips in an error log and review the corresponding subject notes before attempting the next paper.`
                        : material.materialType === 'Notes'
                          ? `Read each derivation step alongside a blank sheet rather than passively skimming. Immediately solve 15–20 recent ${material.examTrack === 'Both' ? 'JEE Main & Advanced' : material.examTrack} PYQs covering ${material.topics.slice(0, 2).join(' and ') || material.subject} to lock in speed.`
                          : `Work through core derivations first, mark multi-concept problems that blend multiple chapters, and skip off-syllabus extensions outside the revised 2026 NTA curriculum.`}
                </p>
                <p className="pt-2 border-t border-[#FED7AA]/60 dark:border-[#352C26] text-[11px]">
                  <strong className="text-[#1C1917] dark:text-[#F5F0EB]">Editorial &amp; Attribution Notice:</strong>{' '}
                  JEESTUDIO is an independent educational study archive and is not affiliated with NTA or IITs.
                  For syllabus corrections or DMCA/copyright requests, contact{' '}
                  <a
                    href="mailto:webpro.devolopers@gmail.com"
                    className="font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline"
                  >
                    webpro.devolopers@gmail.com
                  </a>
                  .
                </p>
              </div>
            </section>

            {/* Related Materials */}
            {relatedMaterials.length > 0 && (
              <div className="space-y-4 pt-2">
                <h2 className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                  More {material.subject === 'All' ? 'PCM' : material.subject} &amp; {material.materialType} Packs
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {relatedMaterials.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => onOpenDownloadPage(rel)}
                      className="text-left bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] hover:border-[#EA580C] rounded-2xl p-4 space-y-2 transition-colors cursor-pointer group"
                    >
                      <p className="text-[11px] font-semibold text-[#C2410C] dark:text-[#FB923C]">
                        {rel.subject === 'All' ? 'All Subjects' : rel.subject} · {rel.materialType}
                      </p>
                      <p className="font-display text-sm font-bold text-[#1C1917] dark:text-[#F5F0EB] group-hover:text-[#C2410C] dark:group-hover:text-[#FB923C] line-clamp-2">
                        {rel.title}
                      </p>
                      <p className="text-[11px] font-mono text-[#57534E] dark:text-[#B8ACA3]">
                        {rel.pageCount} pp · {rel.fileSizeLabel}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN (5/12): Sign-Up Form (if signed out / incomplete) OR Verified Download Locker */}
          <aside
            id="material-auth-panel"
            aria-label={isAccountReady ? 'Verified PDF Download Panel' : 'Student Sign Up Panel'}
            className="lg:col-span-5 lg:sticky lg:top-24 space-y-4"
          >
            {isAccountReady ? (
              <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-6 shadow-sm space-y-5">
                <div className="pb-4 border-b border-[#FED7AA]/70 dark:border-[#352C26]">
                  <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                    Verified Student Access Unlocked
                  </p>
                  <h2 className="mt-1 font-display text-xl font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                    Ready to Download PDF
                  </h2>
                  <p className="mt-1 text-xs text-[#57534E] dark:text-[#B8ACA3]">
                    Signed in as <strong className="text-[#1C1917] dark:text-[#F5F0EB]">{studentProfile?.displayName}</strong>
                    {studentProfile?.studentClass ? ` · Class ${studentProfile.studentClass}` : ''}.
                  </p>
                </div>

                <div className="p-4 bg-[#FFF7ED] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl space-y-1.5 text-xs">
                  <p className="font-mono font-semibold text-[#1C1917] dark:text-[#F5F0EB] break-all">
                    {material.filename}
                  </p>
                  <p className="text-[#57534E] dark:text-[#B8ACA3] font-mono tabular-nums">
                    {material.pageCount} Pages · {material.fileSizeLabel} · Free Verified Access
                  </p>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadClick}
                    className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-2xl shadow-sm transition-colors cursor-pointer"
                  >
                    {material.externalUrl && !material.hasAttachedPdf ? (
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Download className="w-4 h-4" aria-hidden="true" />
                    )}
                    {downloadedCount > 0 || justSignedUp
                      ? 'Download PDF Again'
                      : material.externalUrl && !material.hasAttachedPdf
                        ? 'Open External PDF Link'
                        : 'Download Verified PDF'}
                  </button>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => void toggleBookmark(material)}
                      className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                        bookmarked
                          ? 'bg-[#EA580C] border-[#EA580C] text-white'
                          : 'bg-[#FFFBF7] dark:bg-[#120F0D] border-[#FED7AA] dark:border-[#352C26] text-[#C2410C] dark:text-[#FB923C] hover:bg-[#FFF7ED] dark:hover:bg-[#261F1B]'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" aria-hidden="true" />
                      {bookmarked ? 'Bookmarked' : 'Save Bookmark'}
                    </button>

                    <button
                      type="button"
                      onClick={onOpenAccount}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] hover:border-[#EA580C] rounded-xl transition-colors cursor-pointer"
                    >
                      <FolderOpen className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                      My Account
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <StudentAuthCard resolvedMaterial={material} compact headingAs="h2" />
            )}
          </aside>
        </div>
      </div>

      {/* Sticky Mobile Download / Sign-Up CTA Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#1C1714]/95 backdrop-blur-md border-t border-[#FED7AA] dark:border-[#352C26] px-4 py-3 shadow-lg">
        <div className="flex items-center gap-3">
          {isAccountReady && (
            <button
              type="button"
              onClick={() => void toggleBookmark(material)}
              aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark material'}
              className={`min-w-[48px] min-h-[48px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer shrink-0 ${
                bookmarked
                  ? 'bg-[#EA580C] border-[#EA580C] text-white'
                  : 'bg-[#FFF7ED] dark:bg-[#261F1B] border-[#FED7AA] dark:border-[#4A3325] text-[#C2410C] dark:text-[#FB923C]'
              }`}
            >
              <Bookmark className="w-5 h-5" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadClick}
            className="flex-1 h-12 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] active:scale-[0.98] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
          >
            {isAccountReady ? (
              material.externalUrl && !material.hasAttachedPdf ? (
                <>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  Open External PDF Link
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" aria-hidden="true" />
                  Download PDF ({material.fileSizeLabel})
                </>
              )
            ) : (
              <>
                <Download className="w-4 h-4" aria-hidden="true" />
                Sign Up Below to Download
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
