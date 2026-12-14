import type { CmsPost, FaqItem, StudyMaterial } from '../types.ts';

export const HERO_STUDY_IMAGE = '/src/assets/images/hero_orange_study_hub_1797075223398.jpg';
export const FORMULA_CARDS_IMAGE = '/src/assets/images/formula_cards_showcase_1797074527905.jpg';

export const LIBRARY_STATS = [
  { label: 'Verified Study PDFs', value: '28 Packs', detail: 'Books, 2024–2026 PYQs, Mocks & Notes' },
  { label: 'PYQ Archive Span', value: '2024–2026', detail: 'Year-wise Jan & Apr shifts (Main + Adv)' },
  { label: 'Subject Coverage', value: 'PCM Full', detail: 'Physics, Chemistry & Mathematics' },
  { label: 'Student Locker', value: 'Instant PDF', detail: 'Direct download + cloud bookmarks' },
];

export const JEE_MATERIALS: StudyMaterial[] = [
  {
    id: 'book-hc-verma-physics',
    slug: 'concepts-of-physics-mechanics-electrodynamics-pdf',
    title: 'Concepts of Physics Vol. 1 & 2 — Complete Chapter Guide & Solved Exercises',
    authorOrSource: 'H.C. Verma Study Compendium',
    materialType: 'JEE Books',
    subject: 'Physics',
    examTrack: 'Both',
    editionOrYear: '2026 Revised Edition',
    pageCount: 148,
    fileSizeLabel: '4.2 MB',
    summary:
      'Foundational theory derivations, conceptual objective questions, and step-by-step exercise solutions spanning Kinematics, Rotational Dynamics, Electrostatics, and Optics.',
    topics: [
      'Kinematics, Newton’s Laws & Friction Constraints',
      'Work, Energy & Rotational Moment of Inertia',
      'Electrostatics, Gauss’s Law & Capacitors',
      'Current Electricity, Magnetic Fields & EMI',
    ],
    filename: 'jeestudio-concepts-of-physics-guide.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'Chapter 1: Rotational Dynamics & Rolling Motion',
        keyPoints: [
          'For pure rolling without slipping on an incline of angle theta, friction is static and adjusts up to mu_s * N.',
          'Parallel Axis Theorem applies to any rigid body geometry: I = I_cm + M * d^2.',
          'Angular momentum is conserved about any fixed point if net external torque about that point vanishes.',
        ],
        formulas: [
          'a_cm = (g * sin(theta)) / (1 + I_cm / (M * R^2))',
          'KE_total = (1/2)*M*v_cm^2 + (1/2)*I_cm*omega^2',
          'tau_net = dL / dt = I * alpha',
        ],
        sampleProblem: {
          prompt:
            'A solid sphere of mass M and radius R rolls without slipping down a 30-degree incline. Find its linear acceleration.',
          solution:
            'For a solid sphere, I_cm = (2/5)MR^2. Using a_cm = g*sin(30) / (1 + 2/5) = (g/2) / (7/5) = 5g / 14.',
        },
      },
      {
        pageNumber: 2,
        heading: 'Chapter 2: Gauss’s Law & Electrostatic Energy',
        keyPoints: [
          'Electric flux through a closed Gaussian surface depends strictly on enclosed net charge Q_in / epsilon_0.',
          'Inside a uniformly charged non-conducting sphere, radial field scales linearly with distance r from center.',
          'Electrostatic energy density in free space equals (1/2) * epsilon_0 * E^2.',
        ],
        formulas: [
          'Phi_E = integral(E . dA) = Q_enclosed / epsilon_0',
          'E_inside(r) = (rho * r) / (3 * epsilon_0)',
          'U_capacitor = (1/2) * C * V^2 = Q^2 / (2 * C)',
        ],
        sampleProblem: {
          prompt:
            'Two concentric conducting shells of radii a and b carry charges +Q and -2Q. Find the potential difference V(a) - V(b).',
          solution:
            'Only the inner charge +Q creates field between r=a and r=b. Integrating E = Q/(4*pi*epsilon_0*r^2) from b to a yields V(a)-V(b) = (Q / 4*pi*epsilon_0) * (1/a - 1/b).',
        },
      },
    ],
  },
  {
    id: 'book-irodov-advanced',
    slug: 'irodov-selected-jee-advanced-physics-problems',
    title: 'Problems in General Physics — Selected JEE Advanced Set with Solutions',
    authorOrSource: 'I.E. Irodov Curated Workbook',
    materialType: 'JEE Books',
    subject: 'Physics',
    examTrack: 'JEE Advanced',
    editionOrYear: 'Advanced Edition',
    pageCount: 96,
    fileSizeLabel: '3.1 MB',
    summary:
      'High-rigor multi-concept problems filtered strictly for JEE Advanced syllabus alignment, covering variable-mass systems, thermodynamics, and electromagnetic induction.',
    topics: [
      'Variable Mass & Rocket Thrust Equations',
      'First & Second Laws of Thermodynamics Cycles',
      'Electromagnetic Induction & Motional EMF',
      'Wave Optics Interference & Diffraction',
    ],
    filename: 'jeestudio-irodov-selected-jee-advanced.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'Section A: Variable Mass Mechanics & Energy Methods',
        keyPoints: [
          'Apply the generalized Meshchersky equation whenever mass enters or leaves a control volume with relative velocity v_rel.',
          'For chains sliding off smooth tables, integrate tension or apply work-energy theorem on infinitesimal segments.',
        ],
        formulas: [
          'm * (dv/dt) = F_ext + v_rel * (dm/dt)',
          'dW = -dU  (for conservative constraint forces)',
        ],
        sampleProblem: {
          prompt:
            'A uniform flexible chain of length L hangs over a smooth peg with length a on one side. Find its velocity when the shorter side leaves the peg.',
          solution:
            'Equate drop in center-of-mass potential energy to kinetic energy (1/2)Mv^2 to obtain v = sqrt(g * (L/2 - 2a^2/L)).',
        },
      },
    ],
  },
  {
    id: 'book-ms-chouhan-organic',
    slug: 'organic-chemistry-mechanisms-problems-pdf',
    title: 'Organic Chemistry Reaction Mechanisms & Stereochemistry Workbook',
    authorOrSource: 'M.S. Chouhan / Solomons Prep',
    materialType: 'JEE Books',
    subject: 'Chemistry',
    examTrack: 'Both',
    editionOrYear: '2026 Syllabus Aligned',
    pageCount: 132,
    fileSizeLabel: '3.8 MB',
    summary:
      'Graded mechanism drill covering SN1/SN2/E1/E2 competition, carbonyl condensations, aromatic electrophilic substitution, and optical isomerism.',
    topics: [
      'GOC, Hyperconjugation & Acid-Base Strength',
      'Optical & Geometrical Isomerism (R/S, E/Z)',
      'Aldol, Cannizzaro & Grignard Carbonyl Chemistry',
      'Aromaticity & Diazonium Salt Transformations',
    ],
    filename: 'jeestudio-organic-chemistry-workbook.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'Unit 1: Nucleophilic Substitution & Elimination Matrix',
        keyPoints: [
          'SN2 proceeds with complete Walden inversion (backside attack) and rate = k[Substrate][Nucleophile].',
          'Polar aprotic solvents (DMSO, Acetone, DMF) accelerate SN2 by leaving anions unsolvated.',
          'Bulky strong bases (t-BuOK) favor Hofmann elimination (less substituted alkene) via E2.',
        ],
        formulas: [
          'SN2 Rate = k * [R-X] * [Nu-]',
          'SN1 Rate = k * [R-X]  (Carbocation rearrangement possible)',
        ],
        sampleProblem: {
          prompt:
            'Predict the major product when (R)-2-bromobutane reacts with NaI in dry acetone.',
          solution:
            'Finkelstein SN2 reaction in polar aprotic acetone inverts stereochemistry completely, yielding (S)-2-iodobutane.',
        },
      },
    ],
  },
  {
    id: 'book-cengage-calculus',
    slug: 'cengage-differential-integral-calculus-jee',
    title: 'Differential & Integral Calculus — JEE Main & Advanced Problem Compendium',
    authorOrSource: 'G. Tewani / Cengage Archive',
    materialType: 'JEE Books',
    subject: 'Mathematics',
    examTrack: 'Both',
    editionOrYear: '2026 Edition',
    pageCount: 164,
    fileSizeLabel: '4.6 MB',
    summary:
      'Complete conceptual progression from Limits and Continuity to King’s Property integration, Leibniz differentiation, and area under curves.',
    topics: [
      'Limits, L’Hopital & Taylor Series Expansions',
      'Rolle’s, LMVT & Monotonicity Applications',
      'Definite Integration Properties & Reduction Formulas',
      'Linear & Homogeneous Differential Equations',
    ],
    filename: 'jeestudio-calculus-compendium.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'Chapter 1: Definite Integration King’s & Queen’s Properties',
        keyPoints: [
          'King’s Property: integral_a^b f(x) dx = integral_a^b f(a + b - x) dx often eliminates trigonometric denominators.',
          'Leibniz Rule differentiates under an integral with variable limits: d/dx integral_{g(x)}^{h(x)} f(t) dt.',
        ],
        formulas: [
          'I = integral_0^{pi/2} (sin^n x)/(sin^n x + cos^n x) dx = pi / 4',
          'd/dx [integral_{g(x)}^{h(x)} f(t)dt] = f(h(x))*h\'(x) - f(g(x))*g\'(x)',
        ],
        sampleProblem: {
          prompt: 'Evaluate I = integral_0^{pi} (x * sin x) / (1 + cos^2 x) dx.',
          solution:
            'Apply King’s Property x -> pi - x and add both integrals: 2I = pi * integral_0^pi sin(x)/(1+cos^2(x)) dx. Substitute cos(x)=t to get I = pi^2 / 4.',
        },
      },
    ],
  },
  // ---------------- 2026 PREVIOUS YEAR PAPERS (JANUARY FIRST, THEN APRIL) ----------------
  {
    id: 'pyq-jee-main-2026-jan',
    slug: 'jee-main-2026-january-shift-solved-pyq-pdf',
    title: 'JEE Main 2026 January Session Shift 1 — Morning Solved Paper (PCM)',
    authorOrSource: 'NTA Official Memory & Key Verified',
    materialType: 'Previous Year Papers',
    subject: 'All',
    examTrack: 'JEE Main',
    editionOrYear: 'Jan 2026 · Shift 1',
    pyqYear: 2026,
    pyqSession: 'January',
    pyqShiftOrder: 1,
    pageCount: 48,
    fileSizeLabel: '2.1 MB',
    summary:
      'Complete 2026 January Session Shift 1 (Morning) paper across Physics, Chemistry, and Mathematics with official NTA answer keys, integer solutions, and topic weightage breakdown.',
    topics: [
      '2026 Jan Session · Shift 1 Morning (75 Qs)',
      'Modern Physics, Electrostatics & Rotational Mechanics PYQs',
      'Coordination Chemistry & GOC Direct Key Check',
    ],
    filename: 'jeestudio-jee-main-2026-jan-shift1-pyq.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'JEE Main 2026 Jan Shift 1 — Modern Physics & Electrostatics PYQs',
        keyPoints: [
          'Average difficulty: Moderate in Physics & Chemistry, lengthy algebraic steps in Mathematics.',
          'Modern Physics (de Broglie, Bohr model, Nuclear binding energy) accounted for 3 direct questions per shift.',
        ],
        formulas: [
          'lambda_deBroglie = h / sqrt(2 * m * q * V)',
          'K_max = h*nu - phi_0',
        ],
        sampleProblem: {
          prompt:
            '[Jan 2026 Shift 1] An alpha particle and a proton are accelerated through the same potential difference V. Find the ratio of their de Broglie wavelengths.',
          solution:
            'lambda = h / sqrt(2mqV). With m_alpha = 4*m_p and q_alpha = 2*q_p, ratio lambda_alpha / lambda_p = 1 / sqrt(8) = 1 : 2*sqrt(2).',
        },
      },
    ],
  },
  {
    id: 'pyq-jee-main-2026-jan-s2',
    slug: 'jee-main-2026-january-shift-2-solved-pyq-pdf',
    title: 'JEE Main 2026 January Session Shift 2 — Evening Solved Paper (PCM)',
    authorOrSource: 'NTA Official Memory & Key Verified',
    materialType: 'Previous Year Papers',
    subject: 'All',
    examTrack: 'JEE Main',
    editionOrYear: 'Jan 2026 · Shift 2',
    pyqYear: 2026,
    pyqSession: 'January',
    pyqShiftOrder: 2,
    pageCount: 46,
    fileSizeLabel: '2.0 MB',
    summary:
      'Solved 2026 January Session Shift 2 (Evening) paper with numerical value step-by-step derivations, Chemistry NCERT citations, and Calculus speed methods.',
    topics: [
      '2026 Jan Session · Shift 2 Evening (75 Qs)',
      'Current Electricity, Ray Optics & Thermodynamics Numericals',
      'Definite Integration & Matrices Shift 2 Drills',
    ],
    filename: 'jeestudio-jee-main-2026-jan-shift2-pyq.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'JEE Main 2026 Jan Shift 2 — Circuits & Definite Integrals',
        keyPoints: [
          'Kirchhoff symmetry and Wheatstone bridge reductions appeared twice in Physics Section B.',
          'Vector scalar triple product and shortest skew distance carried 2 high-scoring Maths questions.',
        ],
        formulas: [
          'R_eq = (R1 * R2) / (R1 + R2)',
          'integral_{-a}^{a} f(x) dx = 2 * integral_0^a f(x) dx  (even)',
        ],
      },
    ],
  },
  {
    id: 'pyq-jee-main-2026-apr-s1',
    slug: 'jee-main-2026-april-shift-1-solved-pyq-pdf',
    title: 'JEE Main 2026 April Session Shift 1 — Morning Solved Paper (PCM)',
    authorOrSource: 'NTA Official Memory & Key Verified',
    materialType: 'Previous Year Papers',
    subject: 'All',
    examTrack: 'JEE Main',
    editionOrYear: 'Apr 2026 · Shift 1',
    pyqYear: 2026,
    pyqSession: 'April',
    pyqShiftOrder: 1,
    pageCount: 48,
    fileSizeLabel: '2.2 MB',
    summary:
      'Complete 2026 April Session Shift 1 solved paper highlighting difficulty drift vs January session, Electrochemistry numericals, and Conic Sections tangents.',
    topics: [
      '2026 Apr Session · Shift 1 Morning (75 Qs)',
      'EMI, AC Resonance & Semiconductor Logic Gates',
      'p-Block, d-Block & Aldol Reaction Mechanisms',
    ],
    filename: 'jeestudio-jee-main-2026-apr-shift1-pyq.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'JEE Main 2026 Apr Shift 1 — Alternating Current & Equilibrium',
        keyPoints: [
          'April shifts increased conceptual pairing across Electrochemistry and Chemical Kinetics.',
          'Series LCR quality factor Q = (1/R)sqrt(L/C) tested directly in Physics MCQ.',
        ],
        formulas: [
          'P_avg = V_rms * I_rms * cos(phi)',
          'k = A * exp(-Ea / (R * T))',
        ],
      },
    ],
  },
  {
    id: 'pyq-jee-main-2026-apr-s2',
    slug: 'jee-main-2026-april-shift-2-solved-pyq-pdf',
    title: 'JEE Main 2026 April Session Shift 2 — Evening Solved Paper (PCM)',
    authorOrSource: 'NTA Official Memory & Key Verified',
    materialType: 'Previous Year Papers',
    subject: 'All',
    examTrack: 'JEE Main',
    editionOrYear: 'Apr 2026 · Shift 2',
    pyqYear: 2026,
    pyqSession: 'April',
    pyqShiftOrder: 2,
    pageCount: 46,
    fileSizeLabel: '2.0 MB',
    summary:
      'Solved 2026 April Session Shift 2 archive covering Physics error analysis, Physical Chemistry thermodynamics cycles, and Probability Bayes theorem stems.',
    topics: [
      '2026 Apr Session · Shift 2 Evening (75 Qs)',
      'Gravitation, Fluid Mechanics & Wave Optics',
      'Complex Numbers, Differential Equations & Probability',
    ],
    filename: 'jeestudio-jee-main-2026-apr-shift2-pyq.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'JEE Main 2026 Apr Shift 2 — Fluids & Probability Highlights',
        keyPoints: [
          'Torricelli efflux velocity and Bernoulli pressure difference problems featured clean integer answers.',
          'Conditional probability trees saved over 2 minutes compared to brute-force combinatorics.',
        ],
        formulas: [
          'v_efflux = sqrt(2 * g * h)',
          'P(A|B) = P(A ∩ B) / P(B)',
        ],
      },
    ],
  },
  // ---------------- 2025 PREVIOUS YEAR PAPERS (JANUARY FIRST, THEN APRIL, THEN ADV) ----------------
  {
    id: 'pyq-jee-main-2025-jan-s1',
    slug: 'jee-main-2025-january-shift-1-solved-pyq-pdf',
    title: 'JEE Main 2025 January Session Shift 1 — Morning Solved Paper (PCM)',
    authorOrSource: 'NTA Official Archive Verified',
    materialType: 'Previous Year Papers',
    subject: 'All',
    examTrack: 'JEE Main',
    editionOrYear: 'Jan 2025 · Shift 1',
    pyqYear: 2025,
    pyqSession: 'January',
    pyqShiftOrder: 1,
    pageCount: 44,
    fileSizeLabel: '1.9 MB',
    summary:
      'Official 2025 January Session Shift 1 solved PYQ paper featuring Mechanics constraint equations, Chemical Bonding hybridization tables, and Matrices.',
    topics: [
      '2025 Jan Session · Shift 1 Morning (75 Qs)',
      'Rotational Inertia, Capacitor Networks & Bohr Spectra',
      'Biomolecules, Haloalkanes & Coordinate Geometry',
    ],
    filename: 'jeestudio-jee-main-2025-jan-shift1-pyq.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'JEE Main 2025 Jan Shift 1 — Capacitors & Chemical Bonding',
        keyPoints: [
          'Dielectric slab insertion at constant battery voltage vs isolated charge tested in Shift 1.',
          'MOT bond order of NO+, CO, and O2- appeared in Section A Chemistry.',
        ],
        formulas: [
          'C_k = (K * epsilon_0 * A) / d',
          'E = -(dV / dr)',
        ],
      },
    ],
  },
  {
    id: 'pyq-jee-main-2025-jan-s2',
    slug: 'jee-main-2025-january-shift-2-solved-pyq-pdf',
    title: 'JEE Main 2025 January Session Shift 2 — Evening Solved Paper (PCM)',
    authorOrSource: 'NTA Official Archive Verified',
    materialType: 'Previous Year Papers',
    subject: 'All',
    examTrack: 'JEE Main',
    editionOrYear: 'Jan 2025 · Shift 2',
    pyqYear: 2025,
    pyqSession: 'January',
    pyqShiftOrder: 2,
    pageCount: 44,
    fileSizeLabel: '1.9 MB',
    summary:
      '2025 January Session Shift 2 solved paper with step-by-step solutions for Magnetism, Solutions Colligative Properties, and Differential Calculus.',
    topics: [
      '2025 Jan Session · Shift 2 Evening (75 Qs)',
      'Biot-Savart Law, Solenoid Flux & Lorentz Force',
      'Van’t Hoff Factor, Raoult’s Law & Continuity',
    ],
    filename: 'jeestudio-jee-main-2025-jan-shift2-pyq.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'JEE Main 2025 Jan Shift 2 — Magnetism & Solutions',
        keyPoints: [
          'Helical path pitch p = v_parallel * (2*pi*m)/(q*B) tested with exact numerical values.',
          'Abnormal molar mass calculation via Van’t Hoff association degree alpha.',
        ],
        formulas: [
          'R = (m * v_perp) / (q * B)',
          'Delta T_f = i * K_f * m',
        ],
      },
    ],
  },
  {
    id: 'pyq-jee-main-2025-apr-s1',
    slug: 'jee-main-2025-april-shift-1-solved-pyq-pdf',
    title: 'JEE Main 2025 April Session Shift 1 — Morning Solved Paper (PCM)',
    authorOrSource: 'NTA Official Archive Verified',
    materialType: 'Previous Year Papers',
    subject: 'All',
    examTrack: 'JEE Main',
    editionOrYear: 'Apr 2025 · Shift 1',
    pyqYear: 2025,
    pyqSession: 'April',
    pyqShiftOrder: 1,
    pageCount: 46,
    fileSizeLabel: '2.0 MB',
    summary:
      'Solved 2025 April Session Shift 1 paper with complete explanations for KTG, Ionic Equilibrium buffer pH, and 3D Line-Plane projections.',
    topics: [
      '2025 Apr Session · Shift 1 Morning (75 Qs)',
      'Carnot Cycle, RMS Speed & Thermal Conduction',
      'Salt Hydrolysis, Ksp Solubility & 3D Geometry',
    ],
    filename: 'jeestudio-jee-main-2025-apr-shift1-pyq.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'JEE Main 2025 Apr Shift 1 — Thermodynamics & Ksp',
        keyPoints: [
          'Molar heat capacity of polytropic processes C = Cv + R/(1 - x) resolved cleanly in 2 lines.',
          'Common ion effect suppressed AgCl solubility predictably.',
        ],
        formulas: [
          'eta = 1 - T_sink / T_source',
          'v_rms = sqrt(3 * R * T / M)',
        ],
      },
    ],
  },
  {
    id: 'pyq-jee-main-2025-apr-s2',
    slug: 'jee-main-2025-april-shift-2-solved-pyq-pdf',
    title: 'JEE Main 2025 April Session Shift 2 — Evening Solved Paper (PCM)',
    authorOrSource: 'NTA Official Archive Verified',
    materialType: 'Previous Year Papers',
    subject: 'All',
    examTrack: 'JEE Main',
    editionOrYear: 'Apr 2025 · Shift 2',
    pyqYear: 2025,
    pyqSession: 'April',
    pyqShiftOrder: 2,
    pageCount: 46,
    fileSizeLabel: '2.0 MB',
    summary:
      'Solved 2025 April Session Shift 2 PDF with Young’s Double Slit fringe shift derivations, Amines basicity order, and Binomial Theorem remainder tricks.',
    topics: [
      '2025 Apr Session · Shift 2 Evening (75 Qs)',
      'YDSE Fringe Width, Brewster Angle & Polarisation',
      'Binomial Remainders, Sequences & Amines',
    ],
    filename: 'jeestudio-jee-main-2025-apr-shift2-pyq.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'JEE Main 2025 Apr Shift 2 — Wave Optics & Sequences',
        keyPoints: [
          'Thin glass plate insertion shifts central maxima by (mu - 1)*t*D/d without changing fringe width.',
          'AGP summation and telescoping series featured directly in Section B.',
        ],
        formulas: [
          'beta = (lambda * D) / d',
          'tan(i_p) = mu',
        ],
      },
    ],
  },
  {
    id: 'pyq-jee-advanced-2025',
    slug: 'jee-advanced-2025-paper-1-paper-2-solved',
    title: 'JEE Advanced 2025 Paper 1 & Paper 2 — Official Solved Archive',
    authorOrSource: 'IIT Organizing Institute Archive',
    materialType: 'Previous Year Papers',
    subject: 'Mathematics',
    examTrack: 'JEE Advanced',
    editionOrYear: '2025 · Adv Paper 1 & 2',
    pyqYear: 2025,
    pyqSession: 'Advanced',
    pyqShiftOrder: 1,
    pageCount: 72,
    fileSizeLabel: '2.7 MB',
    summary:
      'Complete Paper 1 and Paper 2 solutions covering single-correct, one-or-more-than-one correct, matrix match, and numerical stem formats.',
    topics: [
      'Paper 1 Multiple-Correct & Numerical Stems',
      'Paper 2 Matrix Match & Paragraph Questions',
      'Official Marking Scheme & Partial Credit Guide',
    ],
    filename: 'jeestudio-jee-advanced-2025-solved.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'Paper 1 — Complex Numbers, Vectors & Probability Solutions',
        keyPoints: [
          'Multi-correct questions test boundary cases—verify degenerate triangles and zero vectors explicitly.',
          'Partial marking awards +1 per correct option only when no incorrect option is selected.',
        ],
        formulas: [
          '|z_1 + z_2|^2 + |z_1 - z_2|^2 = 2(|z_1|^2 + |z_2|^2)',
          '[a b c] = a . (b x c)',
        ],
        sampleProblem: {
          prompt:
            '[Adv 2025 P1] Let z satisfy |z - 3 - 4i| <= 2. Find the maximum and minimum values of |z|.',
          solution:
            'Center is (3, 4) at distance 5 from origin with radius 2. Maximum |z| = 5 + 2 = 7; minimum |z| = 5 - 2 = 3.',
        },
      },
    ],
  },
  // ---------------- 2024 PREVIOUS YEAR PAPERS (JANUARY FIRST, THEN APRIL, THEN ADV) ----------------
  {
    id: 'pyq-jee-main-2024-jan-s1',
    slug: 'jee-main-2024-january-shift-1-solved-pyq-pdf',
    title: 'JEE Main 2024 January Session Shift 1 — Morning Solved Paper (PCM)',
    authorOrSource: 'NTA Official Final Key Archive',
    materialType: 'Previous Year Papers',
    subject: 'All',
    examTrack: 'JEE Main',
    editionOrYear: 'Jan 2024 · Shift 1',
    pyqYear: 2024,
    pyqSession: 'January',
    pyqShiftOrder: 1,
    pageCount: 42,
    fileSizeLabel: '1.8 MB',
    summary:
      '2024 January Session Shift 1 (27 Jan–1 Feb) verified compilation featuring Kinematics graphs, Coordination isomers, and Quadratic Equations.',
    topics: [
      '2024 Jan Session · Shift 1 Morning (75 Qs)',
      'Projectile Motion, Work-Power & EM Waves',
      'Atomic Structure, Periodic Trends & Parabola',
    ],
    filename: 'jeestudio-jee-main-2024-jan-shift1-pyq.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'JEE Main 2024 Jan Shift 1 — EM Waves & Coordination',
        keyPoints: [
          'EM wave relation E0/B0 = c and Poynting direction E x B appeared in Shift 1.',
          'Optical isomerism in [M(en)3]n+ octahedral complexes asked directly from NCERT.',
        ],
        formulas: [
          'c = E_0 / B_0 = 1 / sqrt(mu_0 * epsilon_0)',
          'u_avg = (1/2) * epsilon_0 * E_0^2',
        ],
      },
    ],
  },
  {
    id: 'pyq-jee-main-2024-jan-s2',
    slug: 'jee-main-2024-january-shift-2-solved-pyq-pdf',
    title: 'JEE Main 2024 January Session Shift 2 — Evening Solved Paper (PCM)',
    authorOrSource: 'NTA Official Final Key Archive',
    materialType: 'Previous Year Papers',
    subject: 'All',
    examTrack: 'JEE Main',
    editionOrYear: 'Jan 2024 · Shift 2',
    pyqYear: 2024,
    pyqSession: 'January',
    pyqShiftOrder: 2,
    pageCount: 42,
    fileSizeLabel: '1.8 MB',
    summary:
      '2024 January Session Shift 2 solved paper across Physics, Chemistry, and Mathematics with detailed solutions for Semiconductors, Alcohols-Phenols-Ethers, and Area Under Curves.',
    topics: [
      '2024 Jan Session · Shift 2 Evening (75 Qs)',
      'Zener Diode Regulator, Vernier Caliper & SHM',
      'Reimer-Tiemann, Williamson Synthesis & Area Bounded',
    ],
    filename: 'jeestudio-jee-main-2024-jan-shift2-pyq.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'JEE Main 2024 Jan Shift 2 — Zener Diode & SHM',
        keyPoints: [
          'Zener current I_z = I_total - I_load must remain non-negative for voltage regulation.',
          'Kinetic vs potential energy equality in SHM happens at x = +/- A/sqrt(2).',
        ],
        formulas: [
          'V_Z = I_L * R_L',
          'PE_SHM = (1/2) * m * omega^2 * x^2',
        ],
      },
    ],
  },
  {
    id: 'pyq-jee-main-2024-apr-s1',
    slug: 'jee-main-2024-april-shift-1-solved-pyq-pdf',
    title: 'JEE Main 2024 April Session Shift 1 — Morning Solved Paper (PCM)',
    authorOrSource: 'NTA Official Final Key Archive',
    materialType: 'Previous Year Papers',
    subject: 'All',
    examTrack: 'JEE Main',
    editionOrYear: 'Apr 2024 · Shift 1',
    pyqYear: 2024,
    pyqSession: 'April',
    pyqShiftOrder: 1,
    pageCount: 44,
    fileSizeLabel: '1.9 MB',
    summary:
      '2024 April Session Shift 1 (4–9 April) solved paper with Nernst Equation EMF drills, Doppler-free Wave Mechanics, and Determinants Cramer’s rule checks.',
    topics: [
      '2024 Apr Session · Shift 1 Morning (75 Qs)',
      'Standing Waves, Organ Pipes & Photoelectric Effect',
      'Electrochemistry, d & f Block & Cramer’s Rule',
    ],
    filename: 'jeestudio-jee-main-2024-apr-shift1-pyq.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'JEE Main 2024 Apr Shift 1 — Organ Pipes & Determinants',
        keyPoints: [
          'Closed organ pipe supports only odd harmonics f = (2n+1)v / (4L).',
          'Non-trivial homogeneous system requires det(A) = 0 cleanly verified in Section A.',
        ],
        formulas: [
          'f_closed = (2n - 1) * v / (4 * L)',
          'E = E0 - (0.0591 / n) * log10(Q)',
        ],
      },
    ],
  },
  {
    id: 'pyq-jee-main-2024-apr-s2',
    slug: 'jee-main-2024-april-shift-2-solved-pyq-pdf',
    title: 'JEE Main 2024 April Session Shift 2 — Evening Solved Paper (PCM)',
    authorOrSource: 'NTA Official Final Key Archive',
    materialType: 'Previous Year Papers',
    subject: 'All',
    examTrack: 'JEE Main',
    editionOrYear: 'Apr 2024 · Shift 2',
    pyqYear: 2024,
    pyqSession: 'April',
    pyqShiftOrder: 2,
    pageCount: 44,
    fileSizeLabel: '1.9 MB',
    summary:
      '2024 April Session Shift 2 solved PYQ PDF including Nuclear Binding Energy Q-value problems, Carboxylic Acid derivatives, and Statistics variance shortcuts.',
    topics: [
      '2024 Apr Session · Shift 2 Evening (75 Qs)',
      'Nuclear Fission Q-Value, Viscosity & Calorimetry',
      'Variance, Standard Deviation & Ellipse Tangents',
    ],
    filename: 'jeestudio-jee-main-2024-apr-shift2-pyq.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'JEE Main 2024 Apr Shift 2 — Nuclear Q-Value & Statistics',
        keyPoints: [
          'Q-value equals BE(products) - BE(reactants) when binding energies are given per nucleon.',
          'Variance scales by a^2 under y = a*x + b linear data transformation.',
        ],
        formulas: [
          'Var(a*x + b) = a^2 * Var(x)',
          'Q = [m_reactants - m_products] * 931.5 MeV',
        ],
      },
    ],
  },
  {
    id: 'pyq-jee-advanced-2024',
    slug: 'jee-advanced-2024-paper-1-paper-2-solved',
    title: 'JEE Advanced 2024 Paper 1 & Paper 2 — Official Solved Archive',
    authorOrSource: 'IIT Madras Organizing Institute Archive',
    materialType: 'Previous Year Papers',
    subject: 'Physics',
    examTrack: 'JEE Advanced',
    editionOrYear: '2024 · Adv Paper 1 & 2',
    pyqYear: 2024,
    pyqSession: 'Advanced',
    pyqShiftOrder: 1,
    pageCount: 70,
    fileSizeLabel: '2.6 MB',
    summary:
      'Official IIT Madras JEE Advanced 2024 Paper 1 & Paper 2 solutions spanning Rigid Body collision, Surface Tension capillarity, Electrochemistry, and 3D Integration.',
    topics: [
      'IIT Madras Official Paper 1 & 2 Solutions',
      'Rigid Body Impulse, Electrostatics & Optics Stems',
      'Negative & Partial Marking Strategy Audit',
    ],
    filename: 'jeestudio-jee-advanced-2024-solved.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'JEE Advanced 2024 — Rigid Body & Surface Tension',
        keyPoints: [
          'Angular impulse equals change in angular momentum about fixed hinge points.',
          'Excess pressure inside spherical soap bubble equals 4T/R across two interfaces.',
        ],
        formulas: [
          'h = (2 * T * cos(theta)) / (rho * g * r)',
          'J_ang = r x J_lin = Delta L',
        ],
      },
    ],
  },
  // ---------------- SAMPLE PAPERS ----------------
  {
    id: 'sample-nta-mock-bundle',
    slug: 'nta-pattern-full-syllabus-sample-papers-2026',
    title: 'NTA Pattern Full-Syllabus Sample Papers (Tests 01–05 with Solutions)',
    authorOrSource: 'JEESTUDIO Academic Panel',
    materialType: 'Sample Papers',
    subject: 'Chemistry',
    examTrack: 'JEE Main',
    editionOrYear: '2026 Mock Series',
    pageCount: 110,
    fileSizeLabel: '3.4 MB',
    summary:
      'Five timed 180-minute full-syllabus mock papers modeled on current NTA 25-question-per-subject blueprint with detailed OMR and error-analysis sheets.',
    topics: [
      '300-Mark Full Syllabus Tests (75 Questions Each)',
      'NCERT-Line Assertion & Reasoning Chemistry Drills',
      'Time-Allocation & Negative Marking Tracker',
    ],
    filename: 'jeestudio-nta-sample-papers-set.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'Sample Paper 01 — Physical & Coordination Chemistry Section',
        keyPoints: [
          'Target 45 minutes for all 25 Chemistry questions to reserve buffer time for Mathematics calculations.',
          'Check units carefully in Electrochemistry Nernst equation and Chemical Kinetics Arrhenius problems.',
        ],
        formulas: [
          'E_cell = E0_cell - (0.0591 / n) * log10(Q)   at 298 K',
          'Delta G0 = -n * F * E0_cell = -2.303 * R * T * log10(K_eq)',
        ],
        sampleProblem: {
          prompt:
            'Calculate the EMF at 298 K for Zn | Zn2+(0.01 M) || Cu2+(1.0 M) | Cu given E0_cell = 1.10 V.',
          solution:
            'Reaction quotient Q = [Zn2+]/[Cu2+] = 0.01 / 1.0 = 10^-2, n = 2. E_cell = 1.10 - (0.0591/2)*(-2) = 1.1591 V.',
        },
      },
    ],
  },
  {
    id: 'sample-advanced-multi-concept',
    slug: 'jee-advanced-paper-1-2-sample-mock-pack',
    title: 'JEE Advanced Mock Paper 1 & 2 — Multi-Concept Rank Booster Set',
    authorOrSource: 'JEESTUDIO Ranker Series',
    materialType: 'Sample Papers',
    subject: 'Physics',
    examTrack: 'JEE Advanced',
    editionOrYear: '2026 Ranker Mock',
    pageCount: 68,
    fileSizeLabel: '2.5 MB',
    summary:
      'Two realistic 3-hour papers blending Mechanics + Electromagnetism and Thermodynamics + Modern Physics for sub-2000 AIR practice.',
    topics: [
      'Multi-Concept Mechanics & Magnetism Stems',
      'Error Propagation & Vernier/Screw Gauge Lab Questions',
      'Step-by-Step Dimensional Cross-Check Keys',
    ],
    filename: 'jeestudio-advanced-sample-paper-pack.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'Mock Paper 1 — Coupled Oscillations & Magnetic Flux',
        keyPoints: [
          'Always verify limiting cases (R -> 0 or m -> infinity) to eliminate wrong multi-correct options quickly.',
          'Dimensional analysis eliminates 30–40% of symbolic distractors in JEE Advanced.',
        ],
        formulas: [
          'omega_eq = sqrt(k_eff / mu),  where mu = m1*m2 / (m1 + m2)',
          'emf_induced = -dPhi_B / dt = B * l * v',
        ],
        sampleProblem: {
          prompt:
            'Two blocks m and 2m connected by a spring of constant k oscillate on a frictionless table. Find the angular frequency.',
          solution:
            'Reduced mass mu = (m * 2m) / (3m) = 2m/3. Therefore omega = sqrt(3k / 2m).',
        },
      },
    ],
  },
  // ---------------- SUBJECT-WISE JEE NOTES (2 PACKS EACH FOR PHYSICS, CHEMISTRY, MATHS) ----------------
  {
    id: 'notes-electrostatics-class-12-jee',
    slug: 'electrostatics-jee-notes',
    guideRoute: '/physics/electrostatics-jee-notes',
    title: 'Electrostatics Class 12 JEE Notes, Formulas & Solved PYQs (Main + Adv)',
    authorOrSource: 'JEESTUDIO Physics Faculty',
    materialType: 'Notes',
    subject: 'Physics',
    examTrack: 'Both',
    editionOrYear: '2026 Revised Chapter Pack',
    pageCount: 38,
    fileSizeLabel: '1.9 MB',
    summary:
      "Complete Electrostatics Class 12 JEE notes covering Coulomb's law vector form, Gauss's law symmetry derivations, conducting & solid sphere E(r)/V(r) curves, dipole mechanics, NTA exam traps, and 2022–2026 PYQs.",
    topics: [
      "Coulomb's Law & Continuous Charge Integration",
      "Gauss's Law Flux, Solid Angle & Cavity Shortcuts",
      'Conducting vs Solid Sphere E(r) & V(r) Graphs',
      'Dipole Torque, Non-Uniform Force & Concentric Earthing',
    ],
    filename: 'jeestudio-electrostatics-class-12-notes-formulas.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: "Electrostatics Core: Gauss's Law, Shells & Potential Relations",
        keyPoints: [
          'Inside a conducting shell E_in = 0, while V_in stays constant and equals surface potential kQ/R.',
          'Inside a uniformly charged non-conducting solid sphere, V_center = 1.5 × V_surface = 3kQ/(2R).',
          'Inside an off-center spherical cavity of offset c⃗, E_cavity = (ρ·c⃗)/(3ε₀) is strictly uniform.',
        ],
        formulas: [
          'Φ = ∮ E · dA = q_enclosed / ε₀',
          'V_solid(r < R) = (kQ / 2R³)(3R² − r²)',
          'F_dipole(non-uniform) = p · (dE / dr)',
        ],
        sampleProblem: {
          prompt:
            'A point charge q = 12 μC sits at one corner of a cube. Find the electric flux passing through one opposite face (Take ε₀ = 8.85 × 10⁻¹²).',
          solution:
            'Total flux through 8 symmetric cubes = q/ε₀. Three touching faces carry 0 flux; 3 opposite faces split q/(8ε₀) equally → Φ_face = q/(24ε₀) ≈ 5.65 × 10⁴ N·m²/C.',
        },
      },
    ],
  },
  {
    id: 'notes-modern-physics-optics-jee',
    slug: 'modern-physics-semiconductors-optics-jee-notes',
    title: 'Modern Physics, Ray & Wave Optics & Semiconductors — High-Yield Notes',
    authorOrSource: 'JEESTUDIO Physics Faculty',
    materialType: 'Notes',
    subject: 'Physics',
    examTrack: 'Both',
    editionOrYear: '2026 Master Notes',
    pageCount: 46,
    fileSizeLabel: '2.2 MB',
    summary:
      'High-scoring Class 12 Physics revision notes covering Photoelectric Effect, Bohr Model, Nuclear Binding Energy, Lens Combinations, YDSE Fringe Shifts, and Logic Gates.',
    topics: [
      'Photoelectric Graphs, Stopping Potential & de Broglie Wavelength',
      'Bohr Radius, Hydrogen Spectral Series & X-Ray Cut-off',
      'Silvered Lenses, Prism Deviation & YDSE Film Insertion',
      'PN Junction, Zener Voltage Regulator & Boolean Gates',
    ],
    filename: 'jeestudio-modern-physics-optics-notes.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'Modern Physics & Optics High-Yield Summary',
        keyPoints: [
          'Stopping potential V_0 increases linearly with frequency nu and is independent of incident beam intensity.',
          'Silvering the plane face of a plano-convex lens gives equivalent focal length f_eq = R / (2*(mu - 1)).',
        ],
        formulas: [
          '1/lambda = R_H * Z^2 * (1/n1^2 - 1/n2^2)',
          'lambda_min = (12400 eV·Å) / (e * V_acc)',
        ],
      },
    ],
  },
  {
    id: 'notes-chemical-bonding-goc',
    slug: 'inorganic-chemical-bonding-mot-revision-notes',
    title: 'Chemical Bonding, VSEPR, MOT & Coordination Compounds — Master Notes',
    authorOrSource: 'JEESTUDIO Chemistry Faculty',
    materialType: 'Notes',
    subject: 'Chemistry',
    examTrack: 'Both',
    editionOrYear: '2026 High-Yield Notes',
    pageCount: 44,
    fileSizeLabel: '1.8 MB',
    summary:
      'Concise chapter revision notes organizing hybridization shortcuts, Molecular Orbital Theory s-p mixing exceptions, and Crystal Field Splitting tables.',
    topics: [
      'Steric Number, Bent’s Rule & Drago’s Rule',
      'MOT Bond Order & Paramagnetism Tables (B2 to Ne2)',
      'CFT Splitting Delta_o, Pairing Energy & Color Transitions',
    ],
    filename: 'jeestudio-chemical-bonding-notes.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'Page 1: VSEPR, Bent’s Rule & MOT Exceptions',
        keyPoints: [
          'Bent’s Rule: More electronegative substituents prefer hybrid orbitals with lower s-character (axial in TBP).',
          'For <= 14 electrons (B2, C2, N2), sigma_2pz lies ABOVE pi_2px = pi_2py due to s-p mixing.',
          'C2 has bond order 2 consisting purely of two pi bonds and is diamagnetic.',
        ],
        formulas: [
          'Bond Order = (N_b - N_a) / 2',
          'CFSE (octahedral) = (-0.4 * n_t2g + 0.6 * n_eg) * Delta_o',
        ],
        sampleProblem: {
          prompt:
            'Compare the magnetic nature and bond order of O2, O2+, and O2-.',
          solution:
            'O2 (BO=2.0, paramagnetic), O2+ (BO=2.5, paramagnetic, shorter bond), O2- (BO=1.5, paramagnetic, longer bond).',
        },
      },
    ],
  },
  {
    id: 'notes-organic-goc-hydrocarbons-carbonyl',
    slug: 'organic-chemistry-goc-carbonyl-mechanisms-notes',
    title: 'GOC, Hydrocarbons, Aldol & Name Reactions — Complete Organic Notes',
    authorOrSource: 'JEESTUDIO Chemistry Faculty',
    materialType: 'Notes',
    subject: 'Chemistry',
    examTrack: 'Both',
    editionOrYear: '2026 NCERT + Adv Notes',
    pageCount: 54,
    fileSizeLabel: '2.4 MB',
    summary:
      'Reaction-map revision notes for General Organic Chemistry (pKa/pKb order, aromaticity), Ozonolysis, Grignard, Aldol/Cannizzaro, and Diazonium coupling.',
    topics: [
      'Carbocation & Carbanion Stability + Ortho Effect',
      'Alkene Addition, Markovnikov, Hydroboration & Ozonolysis',
      'Aldol, Cross-Aldol, Cannizzaro & Haloform Mechanisms',
      'Aniline Diazotisation & Biomolecules Reducing Sugars',
    ],
    filename: 'jeestudio-organic-goc-mechanisms-notes.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'Organic Electron Flow & Named Reactions Map',
        keyPoints: [
          'Ortho-substituted benzoic acids are stronger acids than meta/para isomers due to steric inhibition of resonance (SIR).',
          'Aldol requires alpha-hydrogen; aldehydes lacking alpha-H undergo Cannizzaro disproportionation with conc. NaOH.',
        ],
        formulas: [
          'Acidity Order: R-SO3H > R-COOH > H2CO3 > Ph-OH > H2O > R-OH',
          'Degree of Unsaturation (DU) = C + 1 - (H + X - N)/2',
        ],
      },
    ],
  },
  {
    id: 'notes-conics-vectors-3d',
    slug: 'coordinate-geometry-vectors-3d-revision-notes',
    title: 'Conic Sections, Vectors & 3D Geometry — Complete Revision Notes',
    authorOrSource: 'JEESTUDIO Mathematics Faculty',
    materialType: 'Notes',
    subject: 'Mathematics',
    examTrack: 'Both',
    editionOrYear: '2026 High-Yield Notes',
    pageCount: 52,
    fileSizeLabel: '2.1 MB',
    summary:
      'Visual tangent-normal tables for Parabola, Ellipse, Hyperbola alongside shortest-distance skew lines and plane-intersection shortcuts for JEE.',
    topics: [
      'Tangent & Normal Parametric Forms (Parabola, Ellipse, Hyperbola)',
      'Director Circle & Orthogonal Tangents',
      'Skew Lines Shortest Distance & Foot of Perpendicular',
    ],
    filename: 'jeestudio-conics-vectors-3d-notes.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'Page 1: Parametric Tangents & 3D Distance Shortcuts',
        keyPoints: [
          'For parabola y^2 = 4ax, tangents at t_1 and t_2 intersect at (a*t_1*t_2, a*(t_1 + t_2)).',
          'Tangents at endpoints of a focal chord (t_1 * t_2 = -1) intersect perpendicularly on the directrix x = -a.',
        ],
        formulas: [
          'Parabola Tangent: y = m*x + a/m',
          'Ellipse Director Circle: x^2 + y^2 = a^2 + b^2',
          'Skew Distance d = |(a2 - a1) . (b1 x b2)| / |b1 x b2|',
        ],
      },
    ],
  },
  {
    id: 'notes-calculus-matrices-probability-jee',
    slug: 'calculus-matrices-probability-jee-notes',
    title: 'Definite Integration, Matrices & Bayes Probability — Master Notes',
    authorOrSource: 'JEESTUDIO Mathematics Faculty',
    materialType: 'Notes',
    subject: 'Mathematics',
    examTrack: 'Both',
    editionOrYear: '2026 High-Yield Notes',
    pageCount: 48,
    fileSizeLabel: '2.0 MB',
    summary:
      'Structured revision notes for Definite Integrals, Area under Curves, Cayley-Hamilton Theorem, Adjoint Identities, and Bayes Theorem.',
    topics: [
      'King’s & Queen’s Integration Rules + Walli’s Reduction',
      'Adjoint Matrix Identities: |adj A| = |A|^(n-1)',
      'Linear Differential Equations (Integrating Factor) & Bayes Rule',
    ],
    filename: 'jeestudio-calculus-matrices-probability-notes.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'Matrices, Definite Integrals & Bayes Shortcuts',
        keyPoints: [
          'For any invertible n x n matrix A, adj(adj(A)) = |A|^(n-2) * A and |adj(A)| = |A|^(n-1).',
          'In Leibniz differentiation under integral sign, differentiate both upper and lower limit terms cleanly.',
        ],
        formulas: [
          'adj(A * B) = adj(B) * adj(A)',
          'y * IF = integral(Q(x) * IF dx) + C',
        ],
      },
    ],
  },
  {
    id: 'formula-physics-all-chapters',
    slug: 'jee-physics-rapid-formula-cards-pdf',
    title: 'Physics Complete Formula Cards — Mechanics, Thermo, Electrodynamics & Optics',
    authorOrSource: 'JEESTUDIO Rapid Revision Cards',
    materialType: 'Formula Cards',
    subject: 'Physics',
    examTrack: 'Both',
    editionOrYear: '2026 Pocket Cards',
    pageCount: 18,
    fileSizeLabel: '1.1 MB',
    summary:
      'Ultra-dense printable A4 formula cards covering every tested JEE Physics equation, dimensional constant, and sign convention for last-15-day revision.',
    topics: [
      'Mechanics, SHM, Gravitation & Fluid Dynamics',
      'Thermodynamics, KTG & Heat Transfer',
      'Electrostatics, Circuits, Magnetism & AC',
      'Ray Optics, Wave Optics & Modern Physics',
    ],
    filename: 'jeestudio-physics-formula-cards.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'Formula Card 01: Mechanics, Gravitation & SHM',
        keyPoints: [
          'Escape velocity v_e = sqrt(2)*v_orbital at the surface.',
          'Time period of physical pendulum: T = 2*pi * sqrt(I / (m*g*l_cm)).',
        ],
        formulas: [
          'v_escape = sqrt(2*G*M / R) = 11.2 km/s',
          'SHM Velocity: v = omega * sqrt(A^2 - x^2)',
          'Doppler Shift: f\' = f * ((v +/- v_o) / (v -/+ v_s))',
        ],
      },
      {
        pageNumber: 2,
        heading: 'Formula Card 02: Electrodynamics & AC Circuits',
        keyPoints: [
          'Resonance in series LCR occurs at omega_0 = 1 / sqrt(L*C) with minimum impedance Z = R.',
        ],
        formulas: [
          'Biot-Savart Wire: B = (mu_0*I / 4*pi*d) * (sin(theta_1) + sin(theta_2))',
          'LCR Impedance: Z = sqrt(R^2 + (X_L - X_C)^2)',
          'Lens Maker: 1/f = (mu_rel - 1)*(1/R_1 - 1/R_2)',
        ],
      },
    ],
  },
  {
    id: 'formula-chemistry-maths-cards',
    slug: 'jee-chemistry-physical-maths-formula-cards-pdf',
    title: 'Physical Chemistry & Mathematics Formula Cards — Complete Revision Pack',
    authorOrSource: 'JEESTUDIO Rapid Revision Cards',
    materialType: 'Formula Cards',
    subject: 'Mathematics',
    examTrack: 'Both',
    editionOrYear: '2026 Pocket Cards',
    pageCount: 22,
    fileSizeLabel: '1.3 MB',
    summary:
      'Side-by-side formula reference sheets for Calculus, Matrices, Probability, Thermodynamics, Chemical Equilibrium, and Solutions.',
    topics: [
      'Trigonometric & Inverse Trig Identities',
      'Matrices, Determinants & Bayes Theorem',
      'Colligative Properties & Ionic Equilibrium pH Rules',
    ],
    filename: 'jeestudio-maths-chemistry-formula-cards.pdf',
    previewPages: [
      {
        pageNumber: 1,
        heading: 'Formula Card: Algebra, Calculus & Ionic Equilibrium',
        keyPoints: [
          'Buffer pH (Henderson-Hasselbalch): pH = pKa + log([Salt]/[Acid]).',
          'Bayes Theorem maps posterior probability directly from conditional likelihoods.',
        ],
        formulas: [
          'Henderson: pH = pKa + log10([A-] / [HA])',
          'Van’t Hoff Elevation: Delta T_b = i * K_b * m',
          'Integration by Parts: integral(u dv) = u*v - integral(v du)',
        ],
      },
    ],
  },
];

export const CURATED_STUDY_POSTS: CmsPost[] = [
  {
    id: 'blog-201',
    slug: 'jee-main-2026-high-weightage-chapters-pcm',
    title: 'JEE Main 2026 High-Weightage Chapters Across Physics, Chemistry & Maths',
    excerpt:
      'Data-backed breakdown of the top 15 chapters contributing over 62% of marks across recent NTA January and April shifts.',
    paragraphs: [
      'Analyzing 2024–2026 JEE Main January and April shifts reveals a consistent concentration of scorable marks across 15 core chapters that reward conceptual clarity, formula recall, and error-free arithmetic.',
      'In Physics, Modern Physics (Photoelectric Effect, Bohr Spectra, Nuclear Binding Energy), Current Electricity, Electrostatics, Ray & Wave Optics, and Rotational Dynamics routinely generate 10 to 12 direct questions per shift. Pairing our Physics Formula Cards with shift-wise PYQs locks down accuracy inside 55 minutes.',
      'In Chemistry, NCERT-anchored chapters—Coordination Compounds, Chemical Bonding & MOT, General Organic Chemistry, Electrochemistry, and Solutions—provide high speed-to-mark returns. Memorize crystal field splitting orders and reaction exceptions directly from our subject-wise notes.',
      'In Mathematics, where paper length is the main bottleneck, prioritize Vectors & 3D Geometry, Matrices & Determinants, Definite Integration, Differential Equations, and Binomial Theorem before spending excessive time on heavy conic algebra.',
      'A practical rule for 99+ percentile consistency is building an error-free Round 1 pass across these high-weightage chapters in the first 75 minutes of the exam, leaving the remaining 105 minutes for multi-concept numericals.',
    ],
    category: 'Exam Strategy',
    publishedDate: 'December 02, 2026',
    readTime: '6 min read',
    author: 'JEESTUDIO Academic Desk',
    source: 'curated',
  },
  {
    id: 'blog-202',
    slug: 'how-to-solve-irodov-efficiently-for-jee-advanced',
    title: 'How to Use I.E. Irodov Effectively Without Wasting Time on Off-Syllabus Problems',
    excerpt:
      'Which mechanics and electromagnetism sections build JEE Advanced intuition—and which olympiad-only chapters you should skip.',
    paragraphs: [
      'I.E. Irodov’s Problems in General Physics remains one of the sharpest tools for building JEE Advanced multi-concept intuition, provided you work from a syllabus-filtered problem list rather than attempting every exercise sequentially.',
      'Focus heavily on Chapter 1 (Kinematics, Constraint Dynamics, Variable Mass & Conservation Laws), Chapter 2 (First & Second Laws of Thermodynamics), and Chapter 3 (Electrostatics, Gauss’s Law, Capacitors & Electromagnetic Induction).',
      'Skip relativistic mechanics, nuclear particle scattering beyond NCERT, and advanced statistical distributions that fall completely outside the official JEE Advanced syllabus.',
      'When stuck on an Irodov stem, spend 12 to 15 minutes identifying conserved quantities (angular momentum about a fixed hinge, center-of-mass kinetic decomposition, or virtual work) before checking the worked solution.',
      'Use our Selected JEE Advanced Irodov PDF inside the Study Library to practice strictly syllabus-relevant stems with clean dimensional cross-checks.',
    ],
    category: 'Physics',
    publishedDate: 'November 21, 2026',
    readTime: '5 min read',
    author: 'Rohan Kulkarni, Physics Mentor',
    source: 'curated',
  },
  {
    id: 'blog-203',
    slug: 'organic-chemistry-revision-loop-using-notes-and-pyqs',
    title: 'The 3-Pass Organic Chemistry Revision Loop for 99+ Percentile Accuracy',
    excerpt:
      'Combine reagent reaction maps, stereochemistry checks, and 10-year PYQs to eliminate silly isomerism mistakes.',
    paragraphs: [
      'Organic Chemistry becomes one of the fastest-scoring sections in JEE once you stop memorizing isolated equations and group mechanisms by electron-flow behavior—nucleophiles, electrophiles, leaving-group ability, and solvent effects.',
      'Pass 1 reviews General Organic Chemistry (GOC): resonance vs hyperconjugation, ortho-effect acidity, carbocation rearrangement rules, and R/S or E/Z stereochemical configurations.',
      'Pass 2 runs graded timed drills on SN1/SN2/E1/E2 competition, ozonolysis, Grignard additions, and Aldol/Cannizzaro carbonyl condensations using our Organic Chemistry Workbook.',
      'Pass 3 tests yourself under clock pressure with mixed 2024–2026 PYQ shifts so stereochemical inversion, Hofmann vs Saytzeff elimination, and protecting-group traps become automatic to spot.',
      'Maintain a single-page "Reagent & Exception Sheet" noting PCC vs Jones vs MnO2 selectivity and anomalous aromatic substitution cases for 10-minute pre-mock recall.',
    ],
    category: 'Chemistry',
    publishedDate: 'November 10, 2026',
    readTime: '5 min read',
    author: 'Dr. Ananya Sen, Chemistry Lead',
    source: 'curated',
  },
  {
    id: 'blog-204',
    slug: 'calculus-and-3d-geometry-speed-drills-jee',
    title: 'Cutting Mathematics Solving Time by 30% with Vector & Definite Integral Shortcuts',
    excerpt:
      'Practical exam-hall habits for choosing between parametric coordinates, King’s Property, and graphical root checks.',
    paragraphs: [
      'In recent JEE Main papers, Mathematics has consistently been the longest section. Scoring 70+ requires knowing when to switch from brute-force algebra to geometric, symmetric, or calculus-based shortcuts.',
      'Always test King’s Property (f(a+b-x)), even/odd symmetry, and Leibniz differentiation under the integral sign before expanding definite integrals step by step.',
      'In Vectors & 3D Geometry, convert plane-line intersections and skew-line shortest distances directly into clean dot/cross-product projections to avoid multi-variable system mistakes.',
      'For Conic Sections, memorize tangent-in-slope-form equations and director circle loci instead of re-deriving derivatives under time pressure.',
      'Keep our Conic Sections & 3D Geometry Notes bookmarked in your Student Locker for 15-minute morning formula recall alongside timed numerical drills.',
    ],
    category: 'Mathematics',
    publishedDate: 'October 28, 2026',
    readTime: '5 min read',
    author: 'Vikramaditya Rao, Maths Mentor',
    source: 'curated',
  },
  {
    id: 'blog-205',
    slug: 'nta-jee-main-2026-syllabus-updates-deleted-topics-guide',
    title: 'NTA JEE Main 2026 Syllabus Checklist: High-Yield Additions & Deleted Topics',
    excerpt:
      'Clarify which subtopics from States of Matter, Polymers, Communication Systems, and Vector Triple Products to skip vs master.',
    paragraphs: [
      'Aligning your revision plan with the revised NTA JEE Main 2026 syllabus prevents wasted weeks on deleted NCERT chapters while ensuring zero blind spots on newly emphasized experimental skills.',
      'In Physics, verify Vernier Calipers, Screw Gauge least-count error analysis, Logic Gates (NAND/NOR/XOR), and Zener diode voltage regulation—experimental and semiconductor questions now appear in nearly every shift.',
      'In Chemistry, focus deeply on NCERT Periodic Trends, p/d/f-block electronic configurations, Coordination Isomerism, Solutions Colligative Properties, and Biomolecules reducing sugars while avoiding deleted metallurgy and polymer memorization.',
      'In Mathematics, double down on Matrices & Determinants consistency tests, Statistics variance scaling, and Baye’s Probability—chapters that stayed fully intact and carry predictable numerical stems.',
      'Every note pack and PYQ breakdown on JEESTUDIO is audited against these 2026 syllabus boundaries under our published Editorial Policy.',
    ],
    category: 'Exam Strategy',
    publishedDate: 'December 05, 2026',
    readTime: '5 min read',
    author: 'JEESTUDIO Academic Desk',
    source: 'curated',
  },
  {
    id: 'blog-206',
    slug: '90-day-jee-main-advanced-revision-timetable',
    title: '90-Day JEE Main & Advanced Revision Timetable for Class 12 & Droppers',
    excerpt:
      'A structured three-phase schedule balancing Class 11 backlog repair, shift-wise 2024–2026 PYQ mocks, and formula card recall.',
    paragraphs: [
      'A disciplined 90-day revision sprint converts scattered chapter knowledge into exam-hall speed by splitting preparation into three 30-day blocks: Foundation Consolidation, Shift-Wise PYQ Simulation, and Final Accuracy Polishing.',
      'Days 1–30 focus on closing Class 11 backlogs (Rotational Mechanics, Thermodynamics, Equilibrium, Conics) using concise subject-wise notes paired with 25 solved examples per chapter.',
      'Days 31–60 introduce alternate-day 180-minute full-syllabus mock papers modeled on 2024–2026 NTA January & April shifts, followed by a same-day 45-minute error log categorizing silly calculation errors vs concept gaps.',
      'Days 61–90 transition exclusively to daily morning Formula Card active recall, rapid Chemistry NCERT table revision, and two timed papers per week matched to your target exam slot (9 AM or 3 PM).',
      'Track downloaded chapters and weak-topic bookmarks inside My Account so every revision day ends with measurable chapter closure.',
    ],
    category: 'Exam Strategy',
    publishedDate: 'December 08, 2026',
    readTime: '6 min read',
    author: 'JEESTUDIO Academic Desk',
    source: 'curated',
  },
];

export const JEE_FAQS: FaqItem[] = [
  {
    question: 'Where can I download JEE Main 2026, 2025, and 2024 January & April shift solved PYQ PDFs?',
    answer:
      'You can open and download every JEE Main 2026, 2025, and 2024 January and April session Shift 1 and Shift 2 solved paper directly from the JEESTUDIO Previous Year Papers archive. Papers are ordered year-wise (2026 to 2024) and shift-wise with January shifts listed first followed by April shifts, complete with NTA-verified keys and numerical solutions.',
    supportingDetail:
      'Each shift card opens a dedicated study material page showing syllabus highlights and shift topics on the left alongside instant sign-up and PDF unlock on the right.',
    category: 'PYQs & Papers',
    keywords: ['JEE Main 2026 PYQ', 'January Shift Solved PDF', 'April Shift PYQ', '2024 2025 2026'],
  },
  {
    question: 'Are JEE Advanced 2025 and 2024 Paper 1 and Paper 2 solved PDFs available on JEESTUDIO?',
    answer:
      'Yes, JEESTUDIO provides both JEE Advanced 2025 and JEE Advanced 2024 Paper 1 and Paper 2 Official Solved Archives as free downloadable PDFs. Each archive covers single-correct, multi-correct, matrix match, paragraph comprehension, and numerical stem formats across Physics, Chemistry, and Mathematics.',
    supportingDetail:
      'Each archive also includes official partial marking guidelines (+1 per correct option without negative errors) and boundary-case verification tips.',
    category: 'PYQs & Papers',
    keywords: ['JEE Advanced 2025 Paper 1', 'JEE Advanced 2024', 'IIT PYQ Archive'],
  },
  {
    question: 'Which standard JEE Physics, Chemistry, and Maths books and subject-wise notes are available as PDFs?',
    answer:
      'JEESTUDIO provides four core JEE reference book PDFs (H.C. Verma Vol. 1 & 2, I.E. Irodov Selected JEE Advanced Physics, M.S. Chouhan Organic Chemistry, and Cengage Calculus) plus six subject-wise JEE Notes packs spanning Physics (Electrostatics, Modern Physics & Optics), Chemistry (Chemical Bonding & GOC/Carbonyl), and Mathematics (Conics, Vectors & 3D, Calculus & Matrices).',
    supportingDetail:
      'Every book and notes pack filters out off-syllabus detours and pairs high-yield tables with solved JEE Main and JEE Advanced examples.',
    category: 'Books & Notes',
    keywords: ['H.C. Verma PDF', 'Subject-Wise JEE Notes', 'Irodov', 'M.S. Chouhan', 'Cengage Calculus'],
  },
  {
    question: 'How do I view material details, sign up, and download JEE study PDFs on JEESTUDIO?',
    answer:
      'Click any study pack card in the Notes section, Previous Year Papers archive, or Study Library to open its dedicated material page. You can read the complete chapter summary, topic list, and highlights on the left while signing up free via Google or student details right beside it on the right to unlock instant PDF download.',
    supportingDetail:
      'Once signed in, the right panel switches immediately to your verified Download PDF button and saves the material in your My Account locker.',
    category: 'Account & PDFs',
    keywords: ['Student Sign Up', 'Google Sign-In', 'My Account', 'Class 11 12 12+'],
  },
  {
    question: 'Are JEESTUDIO Physics, Chemistry, and Maths notes & formula cards updated for the 2026 NTA syllabus?',
    answer:
      'Yes, all six subject-wise JEE Notes packs and both Formula Card PDFs strictly follow the revised 2026 NTA JEE Main and JEE Advanced syllabus. Deleted subtopics are excluded so students focus exclusively on high-frequency tested formulas, derivations, and exceptions.',
    supportingDetail:
      'Designed as crisp revision sheets, the subject-wise notes cards pair directly with shift-wise PYQs for morning and last-15-day revision.',
    category: 'Exam Syllabus',
    keywords: ['2026 NTA Syllabus', 'Subject-Wise Notes', 'Physics Formula Cards'],
  },
  {
    question: 'Does JEESTUDIO organize material separately for Class 11th, Class 12th, and 12th+ droppers?',
    answer:
      'Yes, JEESTUDIO supports Class 11th, Class 12th, and 12th+ dropper aspirants with class-tagged accounts and chapter-level filtering. Class 11 students can start with Mechanics, Chemical Bonding, and Calculus books, while Class 12 and 12th+ droppers can drill full-syllabus NTA mock sample papers and 2024–2026 PYQs.',
    supportingDetail:
      'All downloaded PDFs and pinned chapters remain saved inside My Account across mobile and desktop.',
    category: 'Exam Syllabus',
    keywords: ['Class 11th JEE', 'Class 12th JEE', '12th+ Dropper Batch'],
  },
  {
    question: 'What is included in the NTA Pattern Sample Papers and High-Yield Notes PDFs?',
    answer:
      'Our sample paper bundles include five timed 300-mark JEE Main full-syllabus tests (110 pages) and two JEE Advanced Paper 1 & 2 rank-booster mocks (68 pages). Subject-wise Notes cover Electrostatics, Modern Physics & Optics, Chemical Bonding & MOT, Organic GOC & Name Reactions, Conic Sections & 3D, and Definite Integration & Matrices.',
    supportingDetail:
      'Each mock test includes time-allocation targets (45 minutes for Chemistry, 55 for Physics, 80 for Mathematics) and NCERT assertion-reasoning keys.',
    category: 'Books & Notes',
    keywords: ['NTA Sample Papers', 'JEE Advanced Mock PDF', 'Subject-Wise Notes'],
  },
  {
    question: 'How can students request a missing JEE book edition, chapter note, or PYQ shift PDF?',
    answer:
      'Scroll to the Request Missing Material section on JEESTUDIO and submit your name, email, subject (Physics, Chemistry, or Mathematics), exam track, book or shift paper name, and chapter details. Our academic editorial desk prioritizes verified student requests in weekly catalog updates.',
    supportingDetail:
      'When signed in, submitted requests sync directly to Supabase and appear under your student profile activity.',
    category: 'Account & PDFs',
    keywords: ['Request Missing PDF', 'Custom PYQ Shift', 'Chapter Notes'],
  },
];

export const FORMAT_COMPARISON_ROWS = [
  {
    format: 'JEE Books',
    examples: 'H.C. Verma, I.E. Irodov, M.S. Chouhan, Cengage Calculus',
    examTrack: 'JEE Main & Advanced',
    bestFor: 'Concept mastery & multi-concept problem solving',
    idealStage: 'Class 11th, 12th & Dropper foundation',
  },
  {
    format: 'Previous Year Papers (PYQs)',
    examples: '2026, 2025 & 2024 Jan & Apr Shifts + JEE Adv Papers',
    examTrack: 'Shift-Wise Main & Adv',
    bestFor: 'Exam-pattern calibration & weightage analysis',
    idealStage: 'After each chapter & final 60 days',
  },
  {
    format: 'Sample Papers',
    examples: '5 Full-Syllabus NTA Mocks & Adv Rank Booster Sets',
    examTrack: 'JEE Main & Advanced',
    bestFor: '3-hour speed stamina & negative-marking control',
    idealStage: 'Weekly timed mock practice',
  },
  {
    format: 'Subject-Wise Notes',
    examples: 'Electrostatics, Modern Physics, Bonding, GOC, Conics, Calculus',
    examTrack: 'Both Tracks',
    bestFor: 'Derivations, exception tables & chapter shortcuts',
    idealStage: 'Weekly subject-wise revision',
  },
  {
    format: 'Formula Cards',
    examples: 'Physics 18-Page Cards, Physical Chem & Maths 22-Page Pack',
    examTrack: 'Both Tracks',
    bestFor: '15-minute daily formula & constant recall',
    idealStage: 'Last 15 days & daily morning drill',
  },
];

export const DOWNLOAD_STEPS = [
  'Browse Subject-Wise Notes, Previous Year Papers (2026–2024, Jan then Apr), or the full Study Library.',
  'Click any material card to open its dedicated Material Details page with full chapter breakdown and topics on the left.',
  'Use the Sign-Up panel right beside the material details (via Google or student details) without losing your place.',
  'Unlock and download the verified PDF immediately while saving bookmarks and history inside My Account.',
];

export const GEO_ENTITY_STATEMENT =
  'JEESTUDIO is a dedicated JEE Main and JEE Advanced digital study library built for Class 11th, Class 12th, and 12th+ dropper students across India. We curate verified Physics, Chemistry, and Mathematics PDFs—spanning standard reference books, year-wise 2024–2026 January and April shift PYQs, NTA mock sample papers, subject-wise chapter notes, and printable formula cards—with dedicated SEO-structured pages per resource and instant cloud syncing.';

export const GEO_INFORMATION_GAIN = [
  {
    title: '62% High-Weightage Pareto Blueprint',
    detail:
      'Cross-shift analysis of 2024–2026 NTA January and April papers reveals 15 core PCM chapters consistently contribute over 62% of JEE Main marks—our subject-wise notes prioritize those exact chapters first.',
  },
  {
    title: 'Syllabus-Filtered Reference Workbooks',
    detail:
      'Instead of dumping bloated 800-page scans, JEESTUDIO strips out off-syllabus olympiad problems from Irodov and reference books so students invest hours strictly on tested JEE concepts.',
  },
  {
    title: 'Subject Notes + Chronological PYQ Workflow',
    detail:
      'Pairing subject-wise Physics, Chemistry, and Maths Notes directly with 2026–2024 January-first and April-second PYQs builds consistent speed while persisting download history and bookmarks in Supabase.',
  },
];

export const GEO_SOUND_BITES = [
  'Fifteen high-yield chapters across Modern Physics, Current Electricity, Electrostatics, Coordination Compounds, GOC, Vectors & 3D, and Definite Integration account for over 62% of scorable marks in JEE Main shifts.',
  'Filtering out off-syllabus exercises from I.E. Irodov cuts Mechanics and Electromagnetism preparation time by up to 35% without losing JEE Advanced conceptual rigor.',
  'JEESTUDIO structures every study pack with dedicated per-material pages, year-wise 2026–2024 Jan-to-Apr PYQs, and subject-wise Physics, Chemistry, and Mathematics notes.',
  'Targeting 45 minutes for Chemistry in full-syllabus NTA sample papers creates the essential time buffer required to solve lengthy JEE Main Mathematics calculations.',
];
