import { StudyMaterial } from '../types';
import { extractPyqMeta, PyqSessionType, sortPyqMaterials } from '../utils/pyqSort';

export interface PyqSessionFaq {
  question: string;
  answer: string;
}

export interface PyqSessionPageConfig {
  id: string;
  slug: string;
  routePath: string;
  blogspotView: string;
  year: number | 'All';
  session: PyqSessionType;
  shortLabel: string;
  heading: string;
  seoTitle: string;
  seoDescription: string;
  intro: string;
  highlights: string[];
  faqs: PyqSessionFaq[];
}

export const PYQ_SESSION_PAGES: PyqSessionPageConfig[] = [
  {
    id: 'pyq-2026-jan',
    slug: 'jee-main-2026-january-session',
    routePath: '/pyq/jee-main-2026-january-session',
    blogspotView: 'pyq-2026-jan',
    year: 2026,
    session: 'January',
    shortLabel: 'JEE Main 2026 Jan Session',
    heading: 'JEE Main 2026 January Session Question Papers with Solutions PDF',
    seoTitle: 'JEE Main 2026 January Session Papers PDF (All Shifts Solved) | JEESTUDIO',
    seoDescription:
      'Download JEE Main 2026 January session shift-wise solved question papers (Physics, Chemistry, Mathematics) with official NTA answer keys and topic weightage PDF.',
    intro:
      'Practice every official JEE Main 2026 January session shift paper across Physics, Chemistry, and Mathematics with verified NTA answer keys, numerical-value derivations, and high-weightage chapter breakdowns.',
    highlights: [
      'Includes Morning (Shift 1) and Evening (Shift 2) NTA papers with complete PCM solutions',
      'Cross-checked against final NTA provisional & final answer keys',
      'Covers NTA 2026 rationalized syllabus including Modern Physics, GOC, Coordination Chemistry, and Vectors & 3D',
    ],
    faqs: [
      {
        question: 'Are JEE Main 2026 January session Shift 1 and Shift 2 papers solved with official NTA keys?',
        answer:
          'Yes. Every JEE Main 2026 January session paper on JEESTUDIO includes step-by-step Physics, Chemistry, and Mathematics derivations verified against official NTA answer keys.',
      },
      {
        question: 'How should I practice 2026 January session PYQs before the April attempt?',
        answer:
          'Attempt each 2026 January shift paper in a timed 180-minute mock window, allocating ~45 minutes to Chemistry first so you preserve calculation time for lengthy Mathematics stems.',
      },
    ],
  },
  {
    id: 'pyq-2026-apr',
    slug: 'jee-main-2026-april-session',
    routePath: '/pyq/jee-main-2026-april-session',
    blogspotView: 'pyq-2026-apr',
    year: 2026,
    session: 'April',
    shortLabel: 'JEE Main 2026 Apr Session',
    heading: 'JEE Main 2026 April Session Question Papers with Solutions PDF',
    seoTitle: 'JEE Main 2026 April Session Papers PDF (All Shifts Solved) | JEESTUDIO',
    seoDescription:
      'Download JEE Main 2026 April session Shift 1 & Shift 2 solved question papers PDF across Physics, Chemistry, and Maths with NTA answer keys.',
    intro:
      'Review complete JEE Main 2026 April attempt solved question papers with step-by-step numerical solutions, difficulty drift comparisons versus the January attempt, and NCERT line-by-line Chemistry references.',
    highlights: [
      'All JEE Main 2026 April Session Shift 1 (Morning) & Shift 2 (Evening) PDFs',
      'Marks vs percentile difficulty trend notes compared to January 2026 shifts',
      'Step-by-step integer/numerical section derivations for PCM',
    ],
    faqs: [
      {
        question: 'How does the JEE Main 2026 April session differ from the January session?',
        answer:
          'April shifts typically feature slightly higher multi-concept integration in Mathematics and Physical Chemistry numericals, making timed shift-wise practice essential.',
      },
    ],
  },
  {
    id: 'pyq-2025-jan',
    slug: 'jee-main-2025-january-session',
    routePath: '/pyq/jee-main-2025-january-session',
    blogspotView: 'pyq-2025-jan',
    year: 2025,
    session: 'January',
    shortLabel: 'JEE Main 2025 Jan Session',
    heading: 'JEE Main 2025 January Session Question Papers with Solutions PDF',
    seoTitle: 'JEE Main 2025 January Session Papers PDF (Shift-Wise Solved) | JEESTUDIO',
    seoDescription:
      'Download JEE Main 2025 January session Morning & Evening solved question papers with official NTA answer keys, PCM solutions, and weightage analysis PDF.',
    intro:
      'Master NTA’s updated 2025 paper pattern with shift-wise JEE Main 2025 January session PDFs featuring complete Physics, Chemistry, and Mathematics solutions and chapter-wise weightage tags.',
    highlights: [
      'Complete 2025 January Session Shift 1 & Shift 2 solved papers (PCM)',
      'Reflects NTA’s non-optional numerical section format for authentic mock timing',
      'Highlights repeated high-yield formulas in Electrostatics, Thermodynamics, and Calculus',
    ],
    faqs: [
      {
        question: 'Why are JEE Main 2025 January session papers critical for mock practice?',
        answer:
          'The 2025 January session introduced mandatory 5-out-of-5 numerical value questions per subject without optional choice, matching the current NTA exam format.',
      },
    ],
  },
  {
    id: 'pyq-2025-apr',
    slug: 'jee-main-2025-april-session',
    routePath: '/pyq/jee-main-2025-april-session',
    blogspotView: 'pyq-2025-apr',
    year: 2025,
    session: 'April',
    shortLabel: 'JEE Main 2025 Apr Session',
    heading: 'JEE Main 2025 April Session Question Papers with Solutions PDF',
    seoTitle: 'JEE Main 2025 April Session Papers PDF (Solved PCM Archive) | JEESTUDIO',
    seoDescription:
      'Download JEE Main 2025 April session solved papers PDF with official NTA keys, detailed PCM derivations, and chapter-level solution breakdowns.',
    intro:
      'Download verified JEE Main 2025 April session question papers with official NTA keys, covering Morning and Evening shifts across Physics, Chemistry, and Mathematics.',
    highlights: [
      'Shift 1 & Shift 2 solved PCM PDFs from the April 2025 NTA window',
      'Detailed Inorganic & Organic NCERT reaction citations',
      'Ideal final-month full-syllabus mock papers',
    ],
    faqs: [
      {
        question: 'Do the JEE Main 2025 April papers include solutions for integer questions?',
        answer:
          'Yes, all 75 questions including all Physics, Chemistry, and Mathematics numerical value questions include full step-by-step calculations.',
      },
    ],
  },
  {
    id: 'pyq-2024-jan',
    slug: 'jee-main-2024-january-session',
    routePath: '/pyq/jee-main-2024-january-session',
    blogspotView: 'pyq-2024-jan',
    year: 2024,
    session: 'January',
    shortLabel: 'JEE Main 2024 Jan Session',
    heading: 'JEE Main 2024 January Session Question Papers with Solutions PDF',
    seoTitle: 'JEE Main 2024 January Session Papers PDF (Solved Shifts) | JEESTUDIO',
    seoDescription:
      'Download JEE Main 2024 January session Shift 1 and Shift 2 solved papers PDF with NTA answer keys across Physics, Chemistry, and Mathematics.',
    intro:
      'Build speed and accuracy using JEE Main 2024 January session papers—the first NTA attempt under the reduced NCERT syllabus—complete with official answer keys and concise solutions.',
    highlights: [
      'Covers the inaugural reduced-syllabus 2024 January shifts',
      'Clean A4 printable PDF packs for timed practice',
      'Cross-referenced chapter weightage for Class 11 & 12 revision',
    ],
    faqs: [
      {
        question: 'Are 2024 January JEE Main papers aligned with the current syllabus?',
        answer:
          'Yes, 2024 was the first year NTA implemented the rationalized syllabus, making all 2024 January papers directly relevant to current preparation.',
      },
    ],
  },
  {
    id: 'pyq-2024-apr',
    slug: 'jee-main-2024-april-session',
    routePath: '/pyq/jee-main-2024-april-session',
    blogspotView: 'pyq-2024-apr',
    year: 2024,
    session: 'April',
    shortLabel: 'JEE Main 2024 Apr Session',
    heading: 'JEE Main 2024 April Session Question Papers with Solutions PDF',
    seoTitle: 'JEE Main 2024 April Session Papers PDF (All Shifts Solved) | JEESTUDIO',
    seoDescription:
      'Download JEE Main 2024 April session Morning & Evening shift question papers PDF with official NTA keys and solved PCM solutions.',
    intro:
      'Access complete JEE Main 2024 April session Shift 1 and Shift 2 solved archives to benchmark formula recall, trap-question awareness, and multi-chapter numericals.',
    highlights: [
      'Shift-wise 2024 April session solved PCM PDFs',
      'Official NTA final answer key verification',
      'Great paired revision alongside 2025 & 2026 April papers',
    ],
    faqs: [
      {
        question: 'How many PYQ years should I solve before JEE Main?',
        answer:
          'Solving the last 3 years (2024, 2025, and 2026) across both January and April shifts covers nearly every modern NTA question archetype.',
      },
    ],
  },
  {
    id: 'pyq-advanced',
    slug: 'jee-advanced-papers',
    routePath: '/pyq/jee-advanced-papers',
    blogspotView: 'pyq-advanced',
    year: 'All',
    session: 'Advanced',
    shortLabel: 'JEE Advanced Papers',
    heading: 'JEE Advanced 2025 & 2024 Paper 1 and Paper 2 Solved PDFs',
    seoTitle: 'JEE Advanced 2025 & 2024 Paper 1 & 2 Solved Papers PDF | JEESTUDIO',
    seoDescription:
      'Download official JEE Advanced 2025 and 2024 Paper 1 & Paper 2 solved archives PDF with multi-concept Physics, Chemistry, and Maths derivations.',
    intro:
      'Prepare for IIT JEE Advanced with official 2025 and 2024 Paper 1 & Paper 2 solved PDFs featuring matrix-match, multiple-correct, comprehension, and numerical derivations.',
    highlights: [
      'Official IIT Kanpur & IIT Madras JEE Advanced Paper 1 & Paper 2 archives',
      'Multi-concept integration breakdowns for Rank-Booster practice',
      'Verified against official IIT final answer keys',
    ],
    faqs: [
      {
        question: 'Do JEE Advanced PDFs cover both Paper 1 and Paper 2?',
        answer:
          'Yes, each annual JEE Advanced archive on JEESTUDIO includes complete solved Paper 1 and Paper 2 sets across Physics, Chemistry, and Mathematics.',
      },
    ],
  },
];

export function findPyqSessionPage(slugOrView: string | null | undefined): PyqSessionPageConfig | undefined {
  if (!slugOrView) return undefined;
  const clean = slugOrView.trim().toLowerCase().replace(/^\/+/, '').replace(/^pyq\//, '');
  return PYQ_SESSION_PAGES.find(
    (p) =>
      p.slug.toLowerCase() === clean ||
      p.blogspotView.toLowerCase() === clean ||
      p.id.toLowerCase() === clean,
  );
}

export function filterMaterialsForPyqSession(
  materials: StudyMaterial[],
  sessionConfig: PyqSessionPageConfig,
): StudyMaterial[] {
  const pyqs = sortPyqMaterials(
    materials.filter((m) => m.materialType === 'Previous Year Papers'),
  );
  const matched = pyqs.filter((item) => {
    const meta = extractPyqMeta(item);
    if (sessionConfig.year !== 'All' && meta.year !== sessionConfig.year) {
      return false;
    }
    if (meta.session !== sessionConfig.session) {
      return false;
    }
    return true;
  });
  return matched;
}
