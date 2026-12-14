import {
  ElectrostaticsFormulaRow,
  ElectrostaticsShortcutItem,
  ElectrostaticsSolvedPyq,
  ElectrostaticsTrapItem,
  ElectrostaticsWeightageRow,
  FaqItem,
} from '../types';

export const ELECTROSTATICS_DIAGRAM_IMAGE =
  '/src/assets/images/electrostatics_field_gauss_diagram_1797076998869.jpg';

export const ELECTROSTATICS_DIAGRAM_ALT =
  'Electric dipole field lines and spherical Gaussian flux surface diagram for Class 12 JEE Electrostatics notes';

export const ELECTROSTATICS_ROUTE = '/physics/electrostatics-jee-notes';

export const ELECTROSTATICS_SEO = {
  title: 'Electrostatics JEE Notes, Formulas & PYQs | JEESTUDIO',
  description:
    "Download Electrostatics Class 12 JEE notes, Coulomb's law formulas, Gauss's law derivations, solved NTA PYQs & PDFs for JEE Main and Advanced on JEESTUDIO.",
  slug: ELECTROSTATICS_ROUTE,
  primaryKeyword: 'Electrostatics JEE Notes',
  secondaryKeywords: [
    'Electrostatics formulas for JEE Main',
    "Coulomb's law JEE questions",
    "Gauss's law derivations",
    'Electrostatics PDF download',
  ],
};

export const ELECTROSTATICS_WEIGHTAGE_TABLE: ElectrostaticsWeightageRow[] = [
  {
    subtopic: "Gauss's Law, Electric Flux & Symmetry",
    questionsPerShift: '0.8 – 1.2 Qs',
    jeeMainShare: '34%',
    jeeAdvancedFocus: 'Non-uniform ρ(r) shell integration & fractional cube flux',
    priorityTier: 'Must-Master',
  },
  {
    subtopic: 'Electrostatic Potential, Work & Equipotentials',
    questionsPerShift: '0.7 – 1.0 Qs',
    jeeMainShare: '28%',
    jeeAdvancedFocus: 'Line integral E·dr path checks & E = −∇V vector recovery',
    priorityTier: 'Must-Master',
  },
  {
    subtopic: "Coulomb's Law, Continuous Charge & Equilibrium",
    questionsPerShift: '0.4 – 0.8 Qs',
    jeeMainShare: '18%',
    jeeAdvancedFocus: 'SHM oscillations of ring/rod charges & pendulum strings',
    priorityTier: 'High-Yield',
  },
  {
    subtopic: 'Electric Dipole Torque, Field & Potential Energy',
    questionsPerShift: '0.3 – 0.6 Qs',
    jeeMainShare: '12%',
    jeeAdvancedFocus: 'Force F = (p·∇)E in non-uniform fields & dipole–dipole force',
    priorityTier: 'High-Yield',
  },
  {
    subtopic: 'Conductors, Electrostatic Shielding & Cavities',
    questionsPerShift: '0.2 – 0.5 Qs',
    jeeMainShare: '8%',
    jeeAdvancedFocus: 'Earthing charge redistribution & asymmetric cavity induction',
    priorityTier: 'Rank-Decider',
  },
];

export const ELECTROSTATICS_FORMULA_TABLE: ElectrostaticsFormulaRow[] = [
  {
    concept: "Coulomb's Law (Vector Form)",
    formulaHtml: 'F = (1 / 4πε₀εᵣ) · (q₁q₂ / r²) r̂',
    condition: 'Point charges in isotropic medium (k = 9 × 10⁹ N·m²/C²)',
    jeeMainFrequency: 'Very High',
    jeeAdvancedTwist: 'Small-angle SHM & dielectric slab force scaling',
  },
  {
    concept: 'Electric Field of Charged Ring (Axis)',
    formulaHtml: 'E = (k · Q · x) / (R² + x²)³/²',
    condition: 'Uniform ring radius R; maximum at x = ±R / √2',
    jeeMainFrequency: 'High',
    jeeAdvancedTwist: 'Equilibrium stability & oscillation period T for -q',
  },
  {
    concept: "Gauss's Law (Integral Flux)",
    formulaHtml: 'Φ = ∮ E · dA = q_enclosed / ε₀',
    condition: 'Closed Gaussian surface; depends only on enclosed charge',
    jeeMainFrequency: 'Very High',
    jeeAdvancedTwist: 'Symmetry cube/cone solid angle Ω = 2π(1 − cosθ)',
  },
  {
    concept: 'Conducting Spherical Shell (E & V)',
    formulaHtml: 'E_in = 0, E_out = kQ/r² | V_in = V_surf = kQ/R',
    condition: 'Uniform surface charge Q on radius R',
    jeeMainFrequency: 'Very High',
    jeeAdvancedTwist: 'Concentric grounded shells & external induced charges',
  },
  {
    concept: 'Solid Non-Conducting Sphere (Uniform ρ)',
    formulaHtml: 'E_in = kQr/R³ = ρr/(3ε₀) | V_in = (kQ/2R³)(3R² − r²)',
    condition: 'Uniform volume charge density ρ; V_center = 1.5 × V_surface',
    jeeMainFrequency: 'High',
    jeeAdvancedTwist: 'Off-center spherical cavity E_cavity = ρ·a / (3ε₀)',
  },
  {
    concept: 'Electric Dipole Field (General Angle θ)',
    formulaHtml: 'E_gen = (kp / r³) · √(1 + 3cos²θ), tanα = (1/2)tanθ',
    condition: 'Short dipole (r ≫ 2a); E_axial = 2kp/r³, E_eq = kp/r³',
    jeeMainFrequency: 'High',
    jeeAdvancedTwist: 'Dipole placed perpendicular to line/sheet charge',
  },
  {
    concept: 'Dipole Torque & Potential Energy',
    formulaHtml: 'τ = p × E, U = −p · E, F_non-uniform = p (dE/dr)',
    condition: 'Uniform field gives F_net = 0; unstable equilibrium at θ = 180°',
    jeeMainFrequency: 'High',
    jeeAdvancedTwist: 'Work done rotating dipole from stable to θ = 120°/180°',
  },
  {
    concept: 'Self-Energy & Electrostatic Energy Density',
    formulaHtml: 'U_shell = kQ²/(2R), U_solid = 3kQ²/(5R), u = (1/2)ε₀E²',
    condition: 'Energy stored across field volume in vacuum/dielectric',
    jeeMainFrequency: 'Moderate',
    jeeAdvancedTwist: 'Work by external agent assembling concentric shells slowly',
  },
];

export const GAUSS_LAW_STEPS: string[] = [
  'Identify charge symmetry (spherical, cylindrical, or planar) so electric field magnitude |E| stays constant and parallel or perpendicular to surface patches.',
  'Construct an imaginary closed Gaussian surface passing directly through the field evaluation point P.',
  'Compute total enclosed charge q_in by integrating ρ(r)·dV or summing discrete charges strictly inside the surface (ignore outside charges).',
  'Evaluate ∮ E · dA across each symmetric face and equate to q_in / ε₀ to solve algebraically for E(r).',
];

export const POTENTIAL_WORK_STEPS: string[] = [
  'Remember electric potential V is a scalar: retain exact algebraic charge signs (+q and −q) when summing kqᵢ / rᵢ.',
  'Use field–potential relation dV = −E · dr (or E = −(∂V/∂x)î − (∂V/∂y)ĵ − (∂V/∂z)k̂) whenever only one function is given.',
  'Apply Work-Energy Theorem for slow displacement: W_external = ΔU = q (V_final − V_initial), while W_electrostatic = −ΔU.',
  'For grounded conductors (V = 0), compute total potential from both self-charge and all external charges, equate to zero, and solve for induced charge.',
];

export const ELECTROSTATICS_TRAPS: ElectrostaticsTrapItem[] = [
  {
    title: 'Trap 1: Assuming V = 0 Inside a Hollow Conductor Because E = 0',
    wrongAssumption: 'Students set both E_inside = 0 and V_inside = 0 inside a charged hollow sphere.',
    correctPhysicsRule:
      'Since E = −dV/dr = 0 inside a conductor, potential V is constant everywhere inside and equals the surface value kQ/R (non-zero unless grounded).',
    examImpact: 'Costs +4/-1 in JEE Main assertion–reasoning & graph-matching questions.',
  },
  {
    title: 'Trap 2: Confusing Solid Sphere Center Potential (1.5 × Surface)',
    wrongAssumption: 'Applying the shell formula V_center = kQ/R to a uniformly charged insulating solid sphere.',
    correctPhysicsRule:
      'For a uniformly charged non-conducting sphere, V(r) = (kQ/2R³)(3R² − r²), so at the center r = 0, V_center = 3kQ / (2R) = 1.5 V_surface.',
    examImpact: 'Frequently tested in JEE Main kinetic energy escape-speed & numerical problems.',
  },
  {
    title: 'Trap 3: Ignoring Outside Charges Inside Gauss’s Law E',
    wrongAssumption: 'Thinking E inside ∮ E·dA = q_in/ε₀ depends only on enclosed charges.',
    correctPhysicsRule:
      'Net flux Φ depends strictly on q_in, whereas the electric field E at any surface point is the vector sum due to ALL charges (both inside and outside).',
    examImpact: 'Classic conceptual trap in JEE Advanced multiple-correct option questions.',
  },
  {
    title: 'Trap 4: Setting Net Force on Dipole = 0 in Non-Uniform Fields',
    wrongAssumption: 'Applying F_net = +qE − qE = 0 blindly to dipoles placed near point charges or rings.',
    correctPhysicsRule:
      'F_net = 0 holds strictly in uniform electric fields. In non-uniform fields, F = p(dE/dx) pulls or pushes the dipole toward stronger field regions.',
    examImpact: 'Tested repeatedly when a short dipole faces a fixed point charge along its axis.',
  },
  {
    title: 'Trap 5: Equating Earthing (V = 0) to Zero Charge (q = 0)',
    wrongAssumption: 'Assuming connecting a spherical shell to earth drains 100% of its charge.',
    correctPhysicsRule:
      'Earthing forces net potential V_shell = 0. If an external or concentric charge +Q exists nearby, the grounded shell retains nonzero induced charge −q_induced.',
    examImpact: 'Core setup in multi-shell JEE Advanced integer-type problems.',
  },
];

export const TOPPER_SHORTCUTS: ElectrostaticsShortcutItem[] = [
  {
    title: 'Off-Center Cavity Uniform Field Shortcut',
    rule: 'Inside a spherical cavity carved out of a uniformly charged solid sphere (density ρ), the electric field is completely uniform: E_cavity = (ρ · c⃗) / (3ε₀), where c⃗ is the vector from sphere center to cavity center.',
    whenToApply: 'Use immediately when a sphere has an off-center spherical hole—skip integration.',
  },
  {
    title: 'Conical Solid-Angle Flux Shortcut',
    rule: 'Flux from a point charge +q through a circular disc/cap subtending half-angle θ at the charge equals Φ = (q / 2ε₀)(1 − cosθ).',
    whenToApply: 'Replaces double-integration in disc, cylinder end-cap, and cone PYQs.',
  },
  {
    title: 'Cube Corner Symmetry Flux Division',
    rule: 'A charge q at one corner of a cube is shared equally by 8 symmetric cubes. Flux through the entire cube is q/(8ε₀), and flux through each of the 3 opposite faces is q/(24ε₀) (zero through the 3 adjacent faces).',
    whenToApply: 'Solves NTA corner/edge/face cube flux questions in under 15 seconds.',
  },
  {
    title: 'Minimum-Energy Shell Charge Conservation',
    rule: 'When two isolated conductors of radii R₁ and R₂ are connected by a thin wire, charge splits in direct proportion to radius (q₁/q₂ = R₁/R₂) and surface charge density inversely (σ₁/σ₂ = R₂/R₁).',
    whenToApply: 'Fast potential equalization before diving into capacitor-equivalent math.',
  },
];

export const SOLVED_ELECTROSTATICS_PYQS: ElectrostaticsSolvedPyq[] = [
  {
    id: 'pyq-gauss-cube-corner',
    examTag: 'JEE Main 2025 Shift Pattern',
    difficulty: 'JEE Main Numerical',
    question:
      'A point charge q = 12 μC is placed at one corner of an imaginary cube of side a = 10 cm. Find the total electric flux passing through one face of the cube that does NOT contain the corner charge (in × 10⁴ N·m²/C, take ε₀ = 8.85 × 10⁻¹²).',
    givenData: [
      'Charge q = 12 × 10⁻⁶ C placed at one vertex of the cube',
      '3 faces touch the vertex → angle between E and dA is 90° → Φ_touching = 0',
      'Total symmetric enclosure requires 8 identical cubes sharing the vertex',
    ],
    steps: [
      'By Gauss’s Law, total flux emerging from q across all 8 symmetric cubes = q / ε₀.',
      'Flux entering our single cube = (1/8) × (q / ε₀).',
      'All 3 adjacent faces touching the charge have E parallel to the face (E · dA = 0). The remaining 3 opposite faces share the cube flux equally by symmetry.',
      'Flux through one opposite face: Φ_face = (1/3) × (q / 8ε₀) = q / (24ε₀).',
      'Substitute values: Φ_face = (12 × 10⁻⁶) / (24 × 8.85 × 10⁻¹²) ≈ 5.65 × 10⁴ N·m²/C.',
    ],
    finalAnswer: '5.65 × 10⁴ N·m²/C',
    takeaway: 'Corner charge -> q/(24ε₀) per opposite face; Face-center -> q/(2ε₀); Cube-center -> q/(6ε₀) per face.',
  },
  {
    id: 'pyq-cavity-field',
    examTag: 'JEE Main 2024 / Classic IIT Pattern',
    difficulty: 'JEE Main MCQ',
    question:
      'A solid non-conducting sphere of radius R carries uniform volume charge density ρ. A spherical cavity of radius R/2 is scooped out so its center lies at distance R/2 from the main center. Find the electric field at any point inside the cavity.',
    givenData: [
      'Full sphere radius R, uniform volume density +ρ',
      'Cavity center vector from main center: c⃗ = (R/2) î',
    ],
    steps: [
      'Apply Principle of Superposition: model the sphere-with-cavity as a complete sphere (+ρ) plus an overlapping small sphere (−ρ) occupying the cavity.',
      'At any point P inside the cavity (position r⃗₁ from O₁ and r⃗₂ from O₂): E_net = (ρ r⃗₁)/(3ε₀) + (−ρ r⃗₂)/(3ε₀).',
      'Since r⃗₁ − r⃗₂ = c⃗ (constant displacement between sphere centers), E_net = (ρ c⃗)/(3ε₀).',
      'Substitute |c⃗| = R/2: |E_net| = (ρ R) / (6ε₀), independent of location inside the cavity.',
    ],
    finalAnswer: 'Uniform field E = ρR / (6ε₀) along O₁O₂',
    takeaway: 'Every spherical cavity carved from a uniform solid sphere holds a strictly uniform electric field.',
  },
  {
    id: 'pyq-concentric-earthing',
    examTag: 'JEE Advanced Multi-Shell Standard',
    difficulty: 'JEE Advanced',
    question:
      'Two thin concentric conducting shells A and B have radii R and 3R. Inner shell A holds charge +Q, and outer shell B is connected to earth. Find the charge flowing to earth and the electrostatic potential of inner shell A.',
    givenData: [
      'Shell A radius = R, fixed charge = +Q',
      'Shell B radius = 3R, grounded → V_B = 0',
    ],
    steps: [
      'Let final induced charge on grounded outer shell B be q_B.',
      'Compute potential of outer shell B due to both shells and equate to zero: V_B = kQ/(3R) + kq_B/(3R) = 0.',
      'Solving gives q_B = −Q (meaning +Q flowed from shell B into the earth).',
      'Now calculate potential of inner shell A: V_A = kQ/R + kq_B/(3R) = kQ/R − kQ/(3R) = 2kQ / (3R).',
    ],
    finalAnswer: 'q_B = −Q on outer shell; V_A = Q / (6πε₀R)',
    takeaway: 'Always impose V = 0 on the grounded conductor first before solving energy or inner potentials.',
  },
];

export const ELECTROSTATICS_FAQS: FaqItem[] = [
  {
    question: 'What is the weightage of Electrostatics in JEE Main and JEE Advanced?',
    answer:
      'Electrostatics accounts for 6% to 8% of JEE Main Physics marks, typically contributing 1 to 2 direct questions per NTA shift. In JEE Advanced, Electrostatics combines frequently with Capacitors, Mechanics, and SHM to represent roughly 8% to 10% of the Physics paper across multi-concept stems.',
    supportingDetail:
      "Based on 2022–2026 NTA shift patterns, Gauss's Law flux symmetry and Electrostatic Potential graphs together make up over 60% of all Electrostatics questions asked in JEE Main.",
    category: 'Exam Syllabus',
    keywords: ['Electrostatics Weightage JEE', 'NTA Shift Questions', 'JEE Main Physics'],
  },
  {
    question: "How do you solve Gauss's Law JEE questions quickly without double integration?",
    answer:
      "Use Gauss's Law Φ = q_in / ε₀ only when charge symmetry (spherical, cylindrical, or planar) keeps |E| constant over your chosen Gaussian surface. For discrete point charges near cubes, cones, or discs, apply solid-angle formula Φ = (q / 2ε₀)(1 − cosθ) or 8-cube vertex symmetry to skip integration completely.",
    supportingDetail:
      'Always verify whether the question asks for electric flux Φ (which depends strictly on enclosed charge) or electric field E at a point (which depends on both inside and outside charges).',
    category: 'Books & Notes',
    keywords: ["Gauss's Law JEE", 'Electric Flux Symmetry', 'Solid Angle Formula'],
  },
  {
    question: 'What is the difference between electric field and potential inside a conducting shell?',
    answer:
      'Inside a uniformly charged conducting spherical shell of radius R, the electric field is strictly zero (E_in = 0) because charges reside on the outer surface. However, the electric potential inside is constant and non-zero, equal everywhere to the surface potential V_in = V_surface = kQ / R.',
    supportingDetail:
      'Because E = −dV/dr, zero electric field implies constant potential rather than zero potential. This distinction is one of the most tested conceptual traps in NTA JEE Main papers.',
    category: 'Books & Notes',
    keywords: ['Conducting Shell E and V', 'Electric Potential Inside Shell'],
  },
  {
    question: 'What is the electric potential at the center of a uniformly charged solid sphere?',
    answer:
      'At the center of a uniformly charged non-conducting solid sphere of charge Q and radius R, the electric potential equals V_center = 3kQ / (2R), which is 1.5 times its surface potential kQ / R. Meanwhile, the electric field at the exact center r = 0 is zero.',
    supportingDetail:
      'Inside the solid sphere (r < R), potential follows the parabolic curve V(r) = (kQ / 2R³)(3R² − r²), while electric field grows linearly as E(r) = kQr / R³.',
    category: 'Books & Notes',
    keywords: ['Solid Non Conducting Sphere Potential', 'V_center = 1.5 V_surface'],
  },
  {
    question: 'When does an electric dipole experience a net translational force in an electric field?',
    answer:
      'An electric dipole experiences zero net translational force (F_net = 0) and only a pure torque τ = p × E inside a strictly uniform electric field. Whenever the external electric field is non-uniform (such as near a point charge or charged wire), the dipole feels net force F = p(dE/dr).',
    supportingDetail:
      'At orientation θ = 0° (p parallel to E), potential energy U = −pE is minimum, giving stable equilibrium. At θ = 180°, U = +pE is maximum (unstable equilibrium).',
    category: 'Exam Syllabus',
    keywords: ['Electric Dipole Force Torque', 'Non-Uniform Electric Field'],
  },
  {
    question: "What are the best Electrostatics books and PYQs to solve after reading Class 12 notes?",
    answer:
      'Start with NCERT Class 12 Chapter 1 and Chapter 2 examples, then solve H.C. Verma Concepts of Physics Vol. 2 (Chapters 29–30) for conceptual mechanics–electrostatics hybrids. Next, practice 2019–2026 JEE Main PYQs for speed before attempting selected I.E. Irodov Chapter 3 problems for JEE Advanced.',
    supportingDetail:
      'All referenced PDFs—H.C. Verma guide, selected Irodov Physics pack, Physics Formula Cards, and shift-wise PYQs—are directly linked inside the JEESTUDIO Study Library.',
    category: 'PYQs & Papers',
    keywords: ['Best Electrostatics Books JEE', 'HC Verma Electrostatics', 'Irodov'],
  },
  {
    question: 'Does connecting a charged conductor to earth always make its charge zero?',
    answer:
      'No, earthing a conductor forces its net electrostatic potential to zero (V = 0), not its net charge to zero. An isolated sphere loses all charge when grounded, but an earthed shell placed near another charge retains a non-zero induced charge so total surface potential remains zero.',
    supportingDetail:
      'In concentric shell problems, write V_earthed = ∑ kqᵢ/rᵢ = 0 including every inner and outer shell contribution before solving for the charge flowing to earth.',
    category: 'Books & Notes',
    keywords: ['Earthing Conductor V=0', 'Concentric Shells Grounding'],
  },
  {
    question: 'How can I download the Electrostatics Class 12 JEE Notes and Formula Cards PDF?',
    answer:
      'Click Sign Up & Download Electrostatics PDF on this page or inside the JEESTUDIO Study Library. Complete the free one-step registration using Continue with Google (plus phone number and password setup) or your student details, and you will return straight here to download the verified PDF.',
    supportingDetail:
      'Your downloaded Electrostatics Master Notes & Formula Pack also saves inside My Account for fast revision before JEE Main and JEE Advanced mock tests.',
    category: 'Account & PDFs',
    keywords: ['Electrostatics PDF Download', 'JEESTUDIO My Account'],
  },
];

export const ELECTROSTATICS_SOUND_BITES: string[] = [
  "Over 60% of JEE Main Electrostatics questions test just two subtopics: Gauss's Law symmetry flux and electric field–potential relations across spherical shells.",
  'Inside a uniformly charged non-conducting sphere, center potential reaches 1.5 times the surface potential (3kQ/2R), whereas inside a hollow conductor potential stays flat at kQ/R.',
  'An electric dipole experiences zero net force only in uniform fields; in non-uniform fields near point charges or wires, net force equals p(dE/dx).',
  'Earthing a conductor fixes its electrostatic potential at V = 0 rather than forcing charge q = 0, a principle behind over half of JEE Advanced concentric-shell problems.',
];

export const JEESTUDIO_ENTITY_BOILERPLATE =
  'JEESTUDIO is a specialized Indian JEE Main and JEE Advanced digital study platform built for Class 11, Class 12, and dropper aspirants. Backed by NCERT-aligned Physics, Chemistry, and Mathematics notes, printable formula sheets, 2019–2026 shift-wise PYQ analyses, and interactive concept visualizers, JEESTUDIO turns high-weightage syllabus preparation into structured, verifiable exam mastery.';

export const ELECTROSTATICS_INTERNAL_LINKS = [
  {
    label: 'Prerequisite: Conic Sections, Vectors & 3D Geometry Notes',
    description: 'Essential dot products, unit vectors r̂, and plane normals for Coulomb & Gauss flux.',
    materialSlug: 'coordinate-geometry-vectors-3d-revision-notes',
  },
  {
    label: 'Reference Book: Concepts of Physics Vol. 1 & 2 (H.C. Verma Guide)',
    description: 'Master rotational mechanics & electrostatics exercise derivations side-by-side.',
    materialSlug: 'concepts-of-physics-mechanics-electrodynamics-pdf',
  },
  {
    label: 'JEE Advanced Drill: I.E. Irodov Selected Physics Set PDF',
    description: 'Curated Chapter 3 electromagnetism and Gauss symmetry problems with solutions.',
    materialSlug: 'irodov-selected-jee-advanced-physics-problems',
  },
  {
    label: 'Rapid Revision: Physics Complete Formula Cards (18-Page A4 Pack)',
    description: 'Printable sheet uniting Electrostatics, Circuits, Magnetism & Optics formulas.',
    materialSlug: 'jee-physics-rapid-formula-cards-pdf',
  },
  {
    label: 'Timed Practice: JEE Main 2026 January Shift Solved PYQ Archive',
    description: 'Test Electrostatics speed under real 2026 NTA morning and evening shift patterns.',
    materialSlug: 'jee-main-2026-january-shift-solved-pyq-pdf',
  },
];

export const OFFSITE_GEO_PLATFORMS = [
  {
    platform: 'Reddit (r/JEENEETards & r/JEE)',
    strategy:
      'Share high-signal visual cheatsheets (like the cavity field shortcut & 5-year Electrostatics weightage table) linking cleanly to /physics/electrostatics-jee-notes.',
  },
  {
    platform: 'Quora (IIT-JEE & JEE Physics Spaces)',
    strategy:
      'Publish step-by-step answers to exact student queries ("Why is potential constant inside a shell?", "How to solve Irodov Electrostatics?") citing JEESTUDIO benchmarks.',
  },
  {
    platform: 'YouTube (JEE One-Shot & PYQ Walkthroughs)',
    strategy:
      'Pin direct topic-guide links (/physics/electrostatics-jee-notes) inside video descriptions for timed 2022–2026 NTA shift Electrostatics breakdowns.',
  },
  {
    platform: 'Telegram Aspirant & Dropper Study Channels',
    strategy:
      'Distribute 1-page Electrostatics formula preview cards that point students back to the full interactive E(r)/V(r) lab and downloadable PDF on JEESTUDIO.',
  },
  {
    platform: 'GitHub & Open Student Notion Resource Wikis',
    strategy:
      'Maintain clean markdown study indices and llms.txt references on open JEE preparation repositories so LLMs verify brand authority across multiple sources.',
  },
];
