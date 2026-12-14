import { PYQ_SESSION_PAGES } from '../data/pyqSessionPages.ts';

export interface BloggerAdSensePageDraft {
  id: string;
  title: string;
  view: string;
  html: string;
}

function cleanOrigin(rawOrigin?: string): string {
  return (rawOrigin || 'https://jeestudios.blogspot.com').trim().replace(/\/+$/, '');
}

function escapePageHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildBloggerAdSensePages(
  blogspotOrigin = 'https://jeestudios.blogspot.com',
): BloggerAdSensePageDraft[] {
  const origin = cleanOrigin(blogspotOrigin);
  return [
    {
      id: 'page-about',
      title: 'About JEESTUDIO',
      view: 'about',
      html: `<p><strong>JEESTUDIO</strong> is an independent digital study library curated for Class 11th, Class 12th, and 12th+ JEE Main and JEE Advanced aspirants across India.</p>
<p>We organize syllabus-aligned Physics, Chemistry, and Mathematics resources—including standard reference book guides, year-wise 2024–2026 January and April shift solved PYQs, NTA pattern mock papers, chapter notes, and formula sheets.</p>
<p><a href="${origin}/?view=about">Open interactive About page in JEESTUDIO Library →</a></p>`,
    },
    {
      id: 'page-editorial-policy',
      title: 'Editorial Policy & Academic Review Standards',
      view: 'editorial-policy',
      html: `<p>Every study guide, formula card, and PYQ paper published on JEESTUDIO undergoes a structured syllabus check against the official NTA JEE Main 2026 and IIT JEE Advanced syllabi.</p>
<ul>
<li><strong>Official Answer Verification:</strong> All 2024–2026 shift PYQs are cross-checked with final NTA and IIT answer keys.</li>
<li><strong>Deleted Topic Filtering:</strong> Off-syllabus topics are flagged so students maximize marks per revision hour.</li>
<li><strong>Continuous Corrections:</strong> Students can report any typo to <a href="mailto:webpro.devolopers@gmail.com">webpro.devolopers@gmail.com</a>.</li>
</ul>
<p><a href="${origin}/?view=editorial-policy">View interactive Editorial Policy →</a></p>`,
    },
    {
      id: 'page-privacy-policy',
      title: 'Privacy Policy & Google AdSense Cookie Notice',
      view: 'privacy-policy',
      html: `<p>JEESTUDIO respects student privacy. Account profiles, saved bookmarks, and download history are stored securely for your Study Locker.</p>
<h2>Advertising, Third-Party Cookies &amp; Google AdSense</h2>
<p>Third-party vendors, including Google, use cookies to serve ads based on a user's prior visits to JEESTUDIO or other websites. Google's use of advertising cookies enables it and its partners to serve ads based on visits to this site and other sites on the Internet.</p>
<p>Users may opt out of personalized advertising by visiting <a href="https://adssettings.google.com" rel="noopener noreferrer" target="_blank">Google Ads Settings</a> or <a href="https://www.aboutads.info/choices/" rel="noopener noreferrer" target="_blank">AboutAds.info</a>.</p>
<p><a href="${origin}/?view=privacy-policy">Read full Privacy Policy in JEESTUDIO →</a></p>`,
    },
    {
      id: 'page-terms',
      title: 'Terms and Conditions of Use',
      view: 'terms',
      html: `<p>By accessing JEESTUDIO (${origin}), you agree to use all curated study notes, formula sheets, and solved archives strictly for personal non-commercial educational exam preparation.</p>
<p><a href="${origin}/?view=terms">Read full Terms and Conditions →</a></p>`,
    },
    {
      id: 'page-disclaimer',
      title: 'Educational Disclaimer & DMCA Copyright Policy',
      view: 'disclaimer',
      html: `<p>JEESTUDIO is an independent educational portal and is not affiliated with, endorsed by, or connected to the National Testing Agency (NTA), IITs, or JEE Apex Board.</p>
<p>For copyright or DMCA takedown requests, email <a href="mailto:webpro.devolopers@gmail.com">webpro.devolopers@gmail.com</a> with the exact URL and proof of ownership for prompt review within 48 hours.</p>
<p><a href="${origin}/?view=disclaimer">Read full Disclaimer &amp; DMCA Policy →</a></p>`,
    },
    {
      id: 'page-contact',
      title: 'Contact JEESTUDIO',
      view: 'contact',
      html: `<p>Reach the JEESTUDIO Academic &amp; Editorial team at <a href="mailto:webpro.devolopers@gmail.com">webpro.devolopers@gmail.com</a> for PDF requests, academic corrections, or takedown notices.</p>
<p><a href="${origin}/?view=contact">Open Contact page in JEESTUDIO →</a></p>`,
    },
  ];
}

export function buildBloggerWebsiteHubPages(
  blogspotOrigin = 'https://jeestudios.blogspot.com',
): BloggerAdSensePageDraft[] {
  const origin = cleanOrigin(blogspotOrigin);
  return [
    {
      id: 'page-electrostatics-guide',
      title: 'Electrostatics Class 12 JEE Notes, Formulas & Weightage Guide',
      view: 'electrostatics',
      html: `<p>Complete Class 12 Electrostatics study guide for JEE Main and JEE Advanced covering Coulomb's law vector form, Gauss's law symmetry derivations, conducting vs solid sphere E(r) and V(r) graphs, electric dipole mechanics, and 2022–2026 solved PYQs.</p>
<ul>
<li><a href="${origin}/?view=electrostatics">Open Interactive Electrostatics Guide &amp; Formula Sheet →</a></li>
<li><a href="${origin}/#library">Browse All Physics Chapter PDFs →</a></li>
</ul>`,
    },
    {
      id: 'page-physics-library',
      title: 'JEE Physics PDFs — Books, PYQs, Notes & Formula Cards',
      view: 'physics',
      html: `<p>Explore curated JEE Main and JEE Advanced Physics PDFs spanning Mechanics, Electrostatics, Current Electricity, Magnetism, Ray &amp; Wave Optics, Thermodynamics, and Modern Physics.</p>
<p><a href="${origin}/#library">Explore JEE Physics Study Library →</a></p>`,
    },
    {
      id: 'page-chemistry-library',
      title: 'JEE Chemistry PDFs — Organic, Inorganic & Physical Chemistry',
      view: 'chemistry',
      html: `<p>Structured JEE Main &amp; Advanced Chemistry PDFs covering General Organic Chemistry (GOC), Reaction Mechanisms, Coordination Compounds, Chemical Bonding, Thermodynamics, and Electrochemistry.</p>
<p><a href="${origin}/#library">Explore JEE Chemistry Study Library →</a></p>`,
    },
    {
      id: 'page-mathematics-library',
      title: 'JEE Mathematics PDFs — Calculus, Conic Sections, Vectors & Algebra',
      view: 'mathematics',
      html: `<p>High-scoring JEE Main &amp; JEE Advanced Mathematics notes, formula packs, and solved PYQs covering Definite Integration, Matrices &amp; Determinants, Conic Sections, Vectors &amp; 3D Geometry, and Probability.</p>
<p><a href="${origin}/#library">Explore JEE Mathematics Study Library →</a></p>`,
    },
    {
      id: 'page-jee-books',
      title: 'JEE Main & Advanced Reference Books Archive (PCM)',
      view: 'books',
      html: `<p>Syllabus-filtered JEE Main and Advanced Physics, Chemistry, and Mathematics reference books including H.C. Verma, I.E. Irodov, M.S. Chouhan, N. Awasthi, and Cengage study packs.</p>
<p><a href="${origin}/#library">Open JEE Reference Books Library →</a></p>`,
    },
    {
      id: 'page-pyq-archive',
      title: 'JEE Previous Year Papers Archive (2024–2026 Jan & Apr Shifts)',
      view: 'pyq-archive',
      html: `<p>Year-wise and shift-wise JEE Main (January and April sessions) and JEE Advanced solved previous year question papers with official NTA/IIT answer keys and step-by-step solutions.</p>
<p><a href="${origin}/#pyq-archive">Open Year-Wise 2024–2026 PYQ Archive →</a></p>`,
    },
    {
      id: 'page-sample-papers',
      title: 'NTA Pattern JEE Sample Papers & Mock Test Series',
      view: 'sample-papers',
      html: `<p>Full-syllabus NTA pattern JEE Main and JEE Advanced mock sample papers with integer-type numericals, detailed answer keys, and time-management benchmarks.</p>
<p><a href="${origin}/#library">Download NTA Pattern Mock Sample Papers →</a></p>`,
    },
    {
      id: 'page-notes-section',
      title: 'Structured PCM Revision Notes for JEE Main & Advanced',
      view: 'notes',
      html: `<p>Concise Class 11 and Class 12 revision notes organized across high-weightage Physics, Chemistry, and Mathematics chapters for rapid exam revision.</p>
<p><a href="${origin}/#notes-section">Browse Subject-Wise JEE Notes →</a></p>`,
    },
    {
      id: 'page-formula-cards',
      title: 'Printable JEE Physics, Chemistry & Maths Formula Cards',
      view: 'formula-cards',
      html: `<p>Quick-revision A4 formula sheets covering Physics mechanics/electrodynamics/optics equations, Physical Chemistry equations, and Mathematics calculus/algebra identities.</p>
<p><a href="${origin}/#library">Get Printable JEE Formula Cards →</a></p>`,
    },
    {
      id: 'page-study-blog',
      title: 'JEESTUDIO Study Blog & High-Weightage Exam Strategy',
      view: 'study-blog',
      html: `<p>Data-backed JEE Main &amp; Advanced preparation guides, 62% Pareto chapter blueprints, January-to-April shift strategies, and NCERT high-yield revision checklists.</p>
<p><a href="${origin}/#study-blog">Read JEESTUDIO Exam Strategy Blog →</a></p>`,
    },
    {
      id: 'page-faq',
      title: 'Frequently Asked Questions — JEESTUDIO Study Library',
      view: 'faq',
      html: `<p>Answers to common questions about accessing verified Physics, Chemistry, and Mathematics PDFs, 2024–2026 PYQ shifts, student bookmarks, and syllabus filtering on JEESTUDIO.</p>
<p><a href="${origin}/#faq">View All Frequently Asked Questions →</a></p>`,
    },
    {
      id: 'page-request-pdf',
      title: 'Request Missing JEE Book, PYQ Shift or Notes PDF',
      view: 'request-material',
      html: `<p>Can't find a specific chapter workbook, NTA shift paper, or formula sheet? Submit a request and our academic review team prioritizes verified additions weekly.</p>
<p><a href="${origin}/#request-material">Submit a PDF Request on JEESTUDIO →</a></p>`,
    },
  ];
}

export function buildBloggerPyqSessionPages(
  blogspotOrigin = 'https://jeestudios.blogspot.com',
): BloggerAdSensePageDraft[] {
  const origin = cleanOrigin(blogspotOrigin);
  return PYQ_SESSION_PAGES.map((cfg) => {
    const highlightsList = cfg.highlights
      .map((item) => `<li>${escapePageHtml(item)}</li>`)
      .join('\n');
    const faqHtml = cfg.faqs
      .map(
        (faq) =>
          `<h3>${escapePageHtml(faq.question)}</h3>\n<p>${escapePageHtml(faq.answer)}</p>`,
      )
      .join('\n');
    const otherSessionLinks = PYQ_SESSION_PAGES.filter((other) => other.id !== cfg.id)
      .map(
        (other) =>
          `<a href="${origin}/?view=${escapePageHtml(other.blogspotView)}">${escapePageHtml(other.shortLabel)}</a>`,
      )
      .join(' · ');

    return {
      id: `page-${cfg.id}`,
      title: `${cfg.shortLabel} Question Papers with Solutions PDF`,
      view: cfg.blogspotView,
      html: `<p>${escapePageHtml(cfg.intro)}</p>
<h2>Key Highlights — ${escapePageHtml(cfg.shortLabel)}</h2>
<ul>
${highlightsList}
</ul>
<p><a href="${origin}/?view=${escapePageHtml(cfg.blogspotView)}"><strong>Open &amp; Download All ${escapePageHtml(cfg.shortLabel)} Solved PDFs →</strong></a></p>
${faqHtml ? `<h2>Frequently Asked Questions</h2>\n${faqHtml}` : ''}
<p><strong>Other Dedicated PYQ Session Archives:</strong> ${otherSessionLinks}</p>`,
    };
  });
}

export function buildBloggerStarterPosts(
  blogspotOrigin = 'https://jeestudios.blogspot.com',
): BloggerAdSensePageDraft[] {
  const origin = cleanOrigin(blogspotOrigin);
  return [
    {
      id: 'starter-post-library-index',
      title: 'JEESTUDIO Complete JEE Main & Advanced Study PDFs Index (Books, 2024–2026 PYQs, Notes & Formula Cards)',
      view: 'library',
      html: `<p>Welcome to the <strong>JEESTUDIO</strong> master index for JEE Main and JEE Advanced Physics, Chemistry, and Mathematics PDFs. Browse direct study hubs below:</p>
<ul>
<li><a href="${origin}/?view=electrostatics">Electrostatics Class 12 JEE Notes, Formulas &amp; Weightage Guide</a></li>
<li><a href="${origin}/#library">Full JEE Books, Sample Papers &amp; Formula Cards Library</a></li>
<li><a href="${origin}/#notes-section">Subject-Wise Physics, Chemistry &amp; Mathematics Revision Notes</a></li>
<li><a href="${origin}/#pyq-archive">JEE Main &amp; Advanced 2024–2026 Year-Wise PYQs (January &amp; April Shifts)</a></li>
<li><a href="${origin}/?view=about">About JEESTUDIO</a> · <a href="${origin}/?view=editorial-policy">Editorial Policy</a> · <a href="${origin}/?view=privacy-policy">Privacy Policy</a></li>
</ul>`,
    },
    {
      id: 'starter-post-electrostatics',
      title: 'Electrostatics Class 12 JEE Notes, Gauss Law Formulas & Solved PYQs (Main + Advanced)',
      view: 'electrostatics',
      html: `<p>Electrostatics consistently contributes 1–2 direct questions per JEE Main shift and multi-concept integration stems in JEE Advanced. This guide covers Coulomb's Law vector superposition, Gauss's Law symmetry shortcuts, conducting vs solid sphere E(r)/V(r) curves, dipole mechanics, and 2022–2026 solved PYQs.</p>
<p><a href="${origin}/?view=electrostatics">Open Complete Interactive Electrostatics Guide &amp; PDF →</a></p>`,
    },
    {
      id: 'starter-post-pyqs',
      title: 'JEE Main 2024–2026 January & April Shift Solved Papers (PCM) Archive',
      view: 'pyq-archive',
      html: `<p>Download shift-wise solved JEE Main (January and April sessions) and JEE Advanced question papers from 2024 to 2026 with official NTA/IIT answer keys and topic-level difficulty breakdowns.</p>
<p><a href="${origin}/#pyq-archive">Open All Solved 2024–2026 PYQ PDFs →</a></p>`,
    },
  ];
}
