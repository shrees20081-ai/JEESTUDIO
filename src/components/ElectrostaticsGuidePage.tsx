import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Award,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Download,
  HelpCircle,
  Link2,
  ListOrdered,
  Lock,
  Quote,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import {
  ELECTROSTATICS_DIAGRAM_ALT,
  ELECTROSTATICS_DIAGRAM_IMAGE,
  ELECTROSTATICS_FAQS,
  ELECTROSTATICS_FORMULA_TABLE,
  ELECTROSTATICS_INTERNAL_LINKS,
  ELECTROSTATICS_SOUND_BITES,
  ELECTROSTATICS_TRAPS,
  ELECTROSTATICS_WEIGHTAGE_TABLE,
  GAUSS_LAW_STEPS,
  JEESTUDIO_ENTITY_BOILERPLATE,
  OFFSITE_GEO_PLATFORMS,
  POTENTIAL_WORK_STEPS,
  SOLVED_ELECTROSTATICS_PYQS,
  TOPPER_SHORTCUTS,
} from '../data/electrostaticsData';
import { trackGa4Event } from '../services/ga4';
import { StudyMaterial } from '../types';
import { assetUrl } from '../utils/apiUrl';
import { ElectrostaticsExplorer } from './ElectrostaticsExplorer';

interface ElectrostaticsGuidePageProps {
  onNavigateHome: (sectionId?: string) => void;
  onJumpToMaterial: (material: StudyMaterial) => void;
}

export function ElectrostaticsGuidePage({
  onNavigateHome,
  onJumpToMaterial,
}: ElectrostaticsGuidePageProps) {
  const {
    user,
    studentProfile,
    downloadMaterialPdf,
    toggleBookmark,
    isBookmarked,
    recentRedirectMaterialId,
    clearRedirectNotice,
  } = useAuth();
  const { materials, findMaterialBySlugOrId } = useCatalog();

  const isAccountReady = Boolean(user && studentProfile?.profileCompleted);
  const electrostaticsPack =
    findMaterialBySlugOrId('notes-electrostatics-class-12-jee') || materials[0];

  const [diagramError, setDiagramError] = useState(false);
  const [revealedPyqs, setRevealedPyqs] = useState<string[]>([SOLVED_ELECTROSTATICS_PYQS[0].id]);
  const [openFaqIndices, setOpenFaqIndices] = useState<number[]>([0, 1, 2, 3]);
  const [downloadedBanner, setDownloadedBanner] = useState(false);

  const bookmarked = isBookmarked(electrostaticsPack.id);
  const isReturnedHere = recentRedirectMaterialId === electrostaticsPack.id;

  const handleDownloadElectrostaticsPdf = async () => {
    const done = await downloadMaterialPdf(electrostaticsPack);
    if (done) {
      setDownloadedBanner(true);
      window.setTimeout(() => setDownloadedBanner(false), 3500);
    }
  };

  const togglePyq = (id: string) => {
    setRevealedPyqs((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    trackGa4Event('select_content', {
      content_type: 'electrostatics_pyq_solution',
      item_id: id,
    });
  };

  const toggleFaq = (idx: number, q: string) => {
    const isOpening = !openFaqIndices.includes(idx);
    setOpenFaqIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx],
    );
    if (isOpening) {
      trackGa4Event('faq_expand', { question: q.slice(0, 80) });
    }
  };

  const handleInternalMaterialClick = (slug: string, label: string) => {
    const matched = findMaterialBySlugOrId(slug);
    trackGa4Event('navigation_click', { link_label: label, target_anchor: slug });
    if (matched) {
      onJumpToMaterial(matched);
    } else {
      onNavigateHome('library');
    }
  };

  return (
    <article
      id="electrostatics-guide-top"
      className="bg-[#FFFBF7] dark:bg-[#120F0D] text-[#1C1917] dark:text-[#F5F0EB] transition-colors"
    >
      {/* Hero & Direct Inverted-Pyramid Summary */}
      <section className="bg-gradient-to-b from-[#FFF7ED] via-[#FFFBF7] to-[#FFFBF7] dark:from-[#1A130F] dark:via-[#120F0D] dark:to-[#120F0D] border-b border-[#FED7AA] dark:border-[#352C26]">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-10 lg:py-14 space-y-8">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#57534E] dark:text-[#B8ACA3]"
          >
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateHome()}
                  className="hover:text-[#EA580C] dark:hover:text-[#FB923C] hover:underline font-medium cursor-pointer"
                >
                  JEESTUDIO Home
                </button>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateHome('library')}
                  className="hover:text-[#EA580C] dark:hover:text-[#FB923C] hover:underline font-medium cursor-pointer"
                >
                  Class 12 Physics PDFs
                </button>
              </li>
              <li aria-hidden="true">/</li>
              <li className="font-semibold text-[#C2410C] dark:text-[#FB923C]" aria-current="page">
                Electrostatics JEE Notes
              </li>
            </ol>

            <button
              type="button"
              onClick={() => onNavigateHome('library')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:text-[#EA580C] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back to Study Library
            </button>
          </nav>

          {isReturnedHere && (
            <div className="p-4 bg-[#FFEDD5] dark:bg-[#2A201B] border border-[#FDBA74] dark:border-[#4A3B31] rounded-2xl flex items-center justify-between gap-4 text-xs text-[#9A3412] dark:text-[#FDBA74]">
              <span className="inline-flex items-center gap-2 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C] shrink-0" aria-hidden="true" />
                Account complete! You are back on Electrostatics Class 12 Notes &amp; Formulas with instant PDF download unlocked.
              </span>
              <button
                type="button"
                onClick={clearRedirectNotice}
                className="font-semibold underline cursor-pointer shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                Class 12 Physics · JEE Main &amp; JEE Advanced · 2026 NTA Syllabus
              </p>

              <h1 className="font-display text-[clamp(2rem,3.6vw,3.1rem)] font-bold tracking-tight leading-[1.08] text-[#1C1917] dark:text-[#F5F0EB] max-w-2xl">
                Electrostatics Class 12 JEE Notes, Formulas &amp; Solved PYQs
              </h1>

              <p className="text-base text-[#57534E] dark:text-[#B8ACA3] leading-relaxed max-w-[62ch]">
                Master every JEE Main and JEE Advanced Electrostatics concept—from Coulomb’s law vector superposition and Gauss’s law symmetry flux to conducting vs. non-conducting spherical shell E(r)/V(r) graphs, dipole mechanics, recurring NTA exam traps, and downloadable revision notes PDF.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleDownloadElectrostaticsPdf}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-2xl shadow-sm transition-colors cursor-pointer"
                >
                  {downloadedBanner ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      Electrostatics PDF Saved
                    </>
                  ) : isAccountReady ? (
                    <>
                      <Download className="w-4 h-4" aria-hidden="true" />
                      Download Electrostatics PDF ({electrostaticsPack.pageCount} pp)
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" aria-hidden="true" />
                      Sign Up &amp; Download Electrostatics PDF
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void toggleBookmark(electrostaticsPack)}
                  className={`inline-flex items-center gap-2 px-4 py-3.5 text-xs font-semibold rounded-2xl border transition-colors cursor-pointer ${
                    bookmarked
                      ? 'bg-[#EA580C] border-[#EA580C] text-white'
                      : 'bg-white dark:bg-[#1C1714] border-[#FED7AA] dark:border-[#352C26] text-[#C2410C] dark:text-[#FB923C] hover:bg-[#FFF7ED] dark:hover:bg-[#241E1A]'
                  }`}
                >
                  <Bookmark className="w-4 h-4" aria-hidden="true" />
                  {bookmarked ? 'Saved in My Account' : 'Save to My Account'}
                </button>
              </div>
            </div>

            <figure className="lg:col-span-5 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl overflow-hidden shadow-sm">
              {!diagramError ? (
                <img
                  src={assetUrl(ELECTROSTATICS_DIAGRAM_IMAGE)}
                  alt={ELECTROSTATICS_DIAGRAM_ALT}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setDiagramError(true)}
                  className="w-full aspect-[16/10] object-cover"
                />
              ) : (
                <div className="w-full aspect-[16/10] bg-[#FFF7ED] dark:bg-[#241E1A] p-6 flex flex-col justify-center">
                  <p className="font-mono text-xs text-[#C2410C] dark:text-[#FB923C]">∮ E · dA = q_enclosed / ε₀</p>
                  <p className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB] mt-1">
                    Electric Dipole &amp; Spherical Gaussian Surface
                  </p>
                </div>
              )}
              <figcaption className="px-4 py-3 bg-[#FFF7ED] dark:bg-[#241E1A] border-t border-[#FED7AA] dark:border-[#352C26] text-xs text-[#57534E] dark:text-[#B8ACA3]">
                <strong className="text-[#1C1917] dark:text-[#F5F0EB]">Figure 1:</strong> Electric dipole field lines enclosed by a spherical Gaussian surface illustrating radial flux symmetry.
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Main Content Sections */}
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-12 lg:py-16 space-y-16">
        {/* Section 1: 5-Year NTA JEE Weightage Table */}
        <section aria-labelledby="weightage-heading" className="space-y-5">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
              <Target className="w-3.5 h-3.5 text-[#EA580C] dark:text-[#FB923C]" aria-hidden="true" />
              5-Year NTA PYQ Trend Breakdown (2022–2026)
            </p>
            <h2
              id="weightage-heading"
              className="font-display text-2xl lg:text-3xl font-bold text-[#1C1917] dark:text-[#F5F0EB] mt-1"
            >
              Electrostatics Syllabus Weightage in JEE Main &amp; JEE Advanced
            </h2>
            <p className="mt-2 text-sm text-[#57534E] dark:text-[#B8ACA3] max-w-3xl">
              Electrostatics contributes 6% to 8% of Physics marks in JEE Main (1–2 questions per shift) and pairs heavily with Mechanics and Capacitors in JEE Advanced. Focus revision hours proportionally across these five subtopics:
            </p>
          </div>

          <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FFF7ED] dark:bg-[#241E1A] text-[#1C1917] dark:text-[#F5F0EB] border-b border-[#FED7AA] dark:border-[#352C26]">
                  <tr>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Electrostatics Subtopic</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">Avg. Qs / Shift</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">JEE Main Share</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">JEE Advanced Focus</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">Priority</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#FED7AA]/60 dark:divide-[#352C26]">
                  {ELECTROSTATICS_WEIGHTAGE_TABLE.map((row) => (
                    <tr key={row.subtopic} className="hover:bg-[#FFF7ED]/40 dark:hover:bg-[#241E1A] transition-colors">
                      <th scope="row" className="px-5 py-3.5 font-semibold text-[#1C1917] dark:text-[#F5F0EB]">
                        {row.subtopic}
                      </th>
                      <td className="px-4 py-3.5 font-mono text-[#57534E] dark:text-[#B8ACA3] tabular-nums whitespace-nowrap">
                        {row.questionsPerShift}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold text-[#C2410C] dark:text-[#FB923C] tabular-nums whitespace-nowrap">
                        {row.jeeMainShare}
                      </td>
                      <td className="px-4 py-3.5 text-[#57534E] dark:text-[#B8ACA3]">{row.jeeAdvancedFocus}</td>
                      <td className="px-4 py-3.5 font-semibold text-[#1C1917] dark:text-[#F5F0EB] whitespace-nowrap">
                        {row.priorityTier}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Section 2: Interactive Field E(r) & Potential V(r) Explorer */}
        <section aria-labelledby="explorer-heading" className="space-y-4">
          <div>
            <h2
              id="explorer-heading"
              className="font-display text-2xl lg:text-3xl font-bold text-[#1C1917] dark:text-[#F5F0EB]"
            >
              Visualizing Electric Field E(r) vs. Potential V(r) Curves
            </h2>
            <p className="mt-1.5 text-sm text-[#57534E] dark:text-[#B8ACA3] max-w-3xl">
              Compare how electric field and electrostatic potential behave inside and outside spherical shells, solid non-conducting spheres, point charges, and dipoles—the highest-frequency graph questions in NTA shifts.
            </p>
          </div>
          <ElectrostaticsExplorer />
        </section>

        {/* Section 3: Master Formula Sheet Table */}
        <section aria-labelledby="formulas-heading" className="space-y-5">
          <div>
            <h2
              id="formulas-heading"
              className="font-display text-2xl lg:text-3xl font-bold text-[#1C1917] dark:text-[#F5F0EB]"
            >
              Electrostatics Formulas for JEE Main &amp; Advanced (Comparison Sheet)
            </h2>
            <p className="mt-1.5 text-sm text-[#57534E] dark:text-[#B8ACA3] max-w-3xl">
              Every core equation formatted cleanly with boundary conditions and JEE Advanced variations for rapid formula recall before mock tests.
            </p>
          </div>

          <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FFF7ED] dark:bg-[#241E1A] text-[#1C1917] dark:text-[#F5F0EB] border-b border-[#FED7AA] dark:border-[#352C26]">
                  <tr>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Concept</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">Formula Expression</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">Conditions &amp; Constants</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">Main Freq.</th>
                    <th scope="col" className="px-4 py-3.5 font-semibold">JEE Advanced Twist</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#FED7AA]/60 dark:divide-[#352C26]">
                  {ELECTROSTATICS_FORMULA_TABLE.map((row) => (
                    <tr key={row.concept} className="hover:bg-[#FFF7ED]/40 dark:hover:bg-[#241E1A] transition-colors">
                      <th scope="row" className="px-5 py-3.5 font-semibold text-[#1C1917] dark:text-[#F5F0EB]">
                        {row.concept}
                      </th>
                      <td className="px-4 py-3.5 font-mono text-[#C2410C] dark:text-[#FB923C] font-semibold">
                        {row.formulaHtml}
                      </td>
                      <td className="px-4 py-3.5 text-[#57534E] dark:text-[#B8ACA3]">{row.condition}</td>
                      <td className="px-4 py-3.5 font-medium text-[#1C1917] dark:text-[#F5F0EB] whitespace-nowrap">
                        {row.jeeMainFrequency}
                      </td>
                      <td className="px-4 py-3.5 text-[#57534E] dark:text-[#B8ACA3]">{row.jeeAdvancedTwist}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Section 4: Ordered Problem-Solving Derivations (<ol>) */}
        <section aria-labelledby="methods-heading" className="space-y-5">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
              <ListOrdered className="w-3.5 h-3.5 text-[#EA580C] dark:text-[#FB923C]" aria-hidden="true" />
              Step-by-Step Derivation &amp; Exam Workflows
            </p>
            <h2
              id="methods-heading"
              className="font-display text-2xl lg:text-3xl font-bold text-[#1C1917] dark:text-[#F5F0EB] mt-1"
            >
              How to Solve Gauss’s Law &amp; Potential Problems Without Errors
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                4-Step Gauss’s Law Symmetry Workflow
              </h3>
              <ol className="space-y-3">
                {GAUSS_LAW_STEPS.map((step, i) => (
                  <li key={step} className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-lg bg-[#FFF7ED] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] font-mono text-xs font-bold text-[#C2410C] dark:text-[#FB923C] flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      {i + 1}
                    </span>
                    <span className="text-sm text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                4-Step Potential &amp; Work-Energy Workflow
              </h3>
              <ol className="space-y-3">
                {POTENTIAL_WORK_STEPS.map((step, i) => (
                  <li key={step} className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-lg bg-[#FFF7ED] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] font-mono text-xs font-bold text-[#C2410C] dark:text-[#FB923C] flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      {i + 1}
                    </span>
                    <span className="text-sm text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Section 5: Recurring NTA Traps & Topper Shortcut Tricks */}
        <section aria-labelledby="traps-heading" className="space-y-6">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
              <Zap className="w-3.5 h-3.5 text-[#EA580C] dark:text-[#FB923C]" aria-hidden="true" />
              High Information Gain · NTA Traps &amp; Topper Shortcuts
            </p>
            <h2
              id="traps-heading"
              className="font-display text-2xl lg:text-3xl font-bold text-[#1C1917] dark:text-[#F5F0EB] mt-1"
            >
              5 Recurring NTA Exam Traps &amp; Topper Shortcuts
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              {ELECTROSTATICS_TRAPS.map((trap) => (
                <div
                  key={trap.title}
                  className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-5 space-y-2"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C] shrink-0 mt-0.5" aria-hidden="true" />
                    <h3 className="font-display text-base font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                      {trap.title}
                    </h3>
                  </div>
                  <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">
                    <strong className="text-[#9A3412] dark:text-[#FDBA74]">Common Mistake:</strong> {trap.wrongAssumption}
                  </p>
                  <p className="text-xs text-[#1C1917] dark:text-[#F5F0EB] leading-relaxed">
                    <strong className="text-[#C2410C] dark:text-[#FB923C]">Verified Rule:</strong> {trap.correctPhysicsRule}
                  </p>
                  <p className="text-[11px] font-medium text-[#57534E] dark:text-[#B8ACA3]">{trap.examImpact}</p>
                </div>
              ))}
            </div>

            <div className="lg:col-span-5 bg-[#FFF7ED] dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                Topper Shortcut Tricks (Under 20 Seconds)
              </h3>
              <div className="space-y-4">
                {TOPPER_SHORTCUTS.map((trick) => (
                  <div
                    key={trick.title}
                    className="bg-white dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-xl p-4 space-y-1.5"
                  >
                    <h4 className="font-display text-sm font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                      {trick.title}
                    </h4>
                    <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">{trick.rule}</p>
                    <p className="text-[11px] font-semibold text-[#C2410C] dark:text-[#FB923C]">{trick.whenToApply}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section 6: Solved JEE Main & JEE Advanced PYQ Examples */}
        <section aria-labelledby="pyqs-heading" className="space-y-5">
          <div>
            <h2
              id="pyqs-heading"
              className="font-display text-2xl lg:text-3xl font-bold text-[#1C1917] dark:text-[#F5F0EB]"
            >
              Solved JEE Main &amp; JEE Advanced Electrostatics PYQs
            </h2>
            <p className="mt-1.5 text-sm text-[#57534E] dark:text-[#B8ACA3]">
              Attempt each stem first, then expand the step-by-step derivation and exam takeaway.
            </p>
          </div>

          <div className="space-y-4">
            {SOLVED_ELECTROSTATICS_PYQS.map((pyq) => {
              const isOpen = revealedPyqs.includes(pyq.id);
              return (
                <div
                  key={pyq.id}
                  className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-[#C2410C] dark:text-[#FB923C] font-semibold">
                      <span>{pyq.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#57534E] dark:text-[#B8ACA3] font-medium">{pyq.examTag}</span>
                    </div>

                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => togglePyq(pyq.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:text-[#EA580C] cursor-pointer"
                    >
                      {isOpen ? 'Hide Step Solution' : 'Reveal Step Solution'}
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0EB] leading-relaxed">
                    {pyq.question}
                  </p>

                  {isOpen && (
                    <div className="pt-4 border-t border-[#FED7AA] dark:border-[#352C26] space-y-4">
                      <ul className="space-y-1 text-xs text-[#57534E] dark:text-[#B8ACA3]">
                        {pyq.givenData.map((g) => (
                          <li key={g}>• {g}</li>
                        ))}
                      </ul>

                      <ol className="space-y-2 text-xs text-[#1C1917] dark:text-[#F5F0EB]">
                        {pyq.steps.map((step, idx) => (
                          <li key={step} className="flex items-start gap-2.5">
                            <span className="font-mono font-bold text-[#C2410C] dark:text-[#FB923C] tabular-nums">
                              {idx + 1}.
                            </span>
                            <span className="leading-relaxed">{step}</span>
                          </li>
                        ))}
                      </ol>

                      <div className="bg-[#FFF7ED] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                          Answer: {pyq.finalAnswer}
                        </span>
                        <span className="text-[#C2410C] dark:text-[#FB923C] font-medium">{pyq.takeaway}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 7: AEO Student Query FAQs (Inverted Pyramid 40–60 words) */}
        <section
          aria-labelledby="electrostatics-faq-heading"
          itemScope
          itemType="https://schema.org/FAQPage"
          className="space-y-6"
        >
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
              <HelpCircle className="w-3.5 h-3.5 text-[#EA580C] dark:text-[#FB923C]" aria-hidden="true" />
              Answer Engine Optimization · Direct 40–60 Word Student Answers
            </p>
            <h2
              id="electrostatics-faq-heading"
              className="font-display text-2xl lg:text-3xl font-bold text-[#1C1917] dark:text-[#F5F0EB] mt-1"
            >
              Frequently Asked Questions on Electrostatics for JEE
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {ELECTROSTATICS_FAQS.map((faq, idx) => {
              const isOpen = openFaqIndices.includes(idx);
              return (
                <article
                  key={faq.question}
                  itemScope
                  itemProp="mainEntity"
                  itemType="https://schema.org/Question"
                  className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-6 shadow-xs"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleFaq(idx, faq.question)}
                    className="w-full flex items-start justify-between gap-4 text-left cursor-pointer"
                  >
                    <h3
                      itemProp="name"
                      className="font-display text-base font-bold text-[#1C1917] dark:text-[#F5F0EB] leading-snug"
                    >
                      {faq.question}
                    </h3>
                    <ChevronDown
                      className={`w-4 h-4 text-[#EA580C] dark:text-[#FB923C] shrink-0 mt-1 transition-transform ${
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
                    <p itemProp="text" className="text-sm font-medium text-[#1C1917] dark:text-[#F5F0EB] leading-relaxed">
                      {faq.answer}
                    </p>
                    <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                      {faq.supportingDetail}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Section 8: Internal Linking & GEO Entity Authority */}
        <section aria-labelledby="internal-links-heading" className="space-y-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
              <Link2 className="w-3.5 h-3.5 text-[#EA580C] dark:text-[#FB923C]" aria-hidden="true" />
              Next Revision Steps on JEESTUDIO
            </div>
            <h2
              id="internal-links-heading"
              className="font-display text-2xl font-bold text-[#1C1917] dark:text-[#F5F0EB]"
            >
              Connected Prerequisites, Books &amp; Formula Sheets
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {ELECTROSTATICS_INTERNAL_LINKS.map((link) => (
                <button
                  key={link.materialSlug}
                  type="button"
                  onClick={() => handleInternalMaterialClick(link.materialSlug, link.label)}
                  className="text-left bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] hover:border-[#EA580C] dark:hover:border-[#FB923C] rounded-2xl p-5 transition-colors cursor-pointer group flex flex-col justify-between gap-3"
                >
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#1C1917] dark:text-[#F5F0EB] group-hover:text-[#C2410C] dark:group-hover:text-[#FB923C] transition-colors">
                      {link.label}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                      {link.description}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                    Open in Study Library
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* GEO Quotable Soundbites, About Boilerplate & Community Consensus */}
          <div className="bg-[#FFF7ED] dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-6 lg:p-8 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 space-y-2.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                  <Award className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C]" aria-hidden="true" />
                  About JEESTUDIO
                </p>
                <h3 className="font-display text-xl font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                  Built for JEE Main &amp; JEE Advanced Mastery
                </h3>
                <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                  {JEESTUDIO_ENTITY_BOILERPLATE}
                </p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ELECTROSTATICS_SOUND_BITES.map((bite) => (
                  <blockquote
                    key={bite}
                    className="bg-white dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-xl p-4 flex items-start gap-2.5 text-xs text-[#1C1917] dark:text-[#F5F0EB] leading-relaxed"
                  >
                    <Quote className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{bite}</span>
                  </blockquote>
                ))}
              </div>
            </div>

            <div className="pt-5 border-t border-[#FED7AA] dark:border-[#352C26] space-y-3">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                <Sparkles className="w-3.5 h-3.5 text-[#EA580C] dark:text-[#FB923C]" aria-hidden="true" />
                Indian JEE Community &amp; Study Consensus Channels
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {OFFSITE_GEO_PLATFORMS.map((item) => (
                  <div
                    key={item.platform}
                    className="bg-white dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-xl p-3.5 space-y-1"
                  >
                    <p className="text-xs font-bold text-[#1C1917] dark:text-[#F5F0EB]">{item.platform}</p>
                    <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">{item.strategy}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom PDF CTA */}
            <div className="pt-4 border-t border-[#FED7AA] dark:border-[#352C26] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-xs text-[#57534E] dark:text-[#B8ACA3]">
                <BookOpen className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C] shrink-0" aria-hidden="true" />
                <span>
                  Download the 38-page printable PDF with all formulas, derivations, and PYQ solutions.
                </span>
              </div>

              <button
                type="button"
                onClick={handleDownloadElectrostaticsPdf}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isAccountReady ? (
                  <>
                    <Download className="w-4 h-4" aria-hidden="true" />
                    Download Electrostatics PDF
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" aria-hidden="true" />
                    Sign Up &amp; Download PDF
                  </>
                )}
              </button>
            </div>
          </div>
        </section>
      </div>
    </article>
  );
}
