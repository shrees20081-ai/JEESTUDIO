import {
  ELECTROSTATICS_DIAGRAM_IMAGE,
  ELECTROSTATICS_FAQS,
  ELECTROSTATICS_ROUTE,
  ELECTROSTATICS_SEO,
  JEESTUDIO_ENTITY_BOILERPLATE,
} from '../data/electrostaticsData';
import { PYQ_SESSION_PAGES, PyqSessionPageConfig } from '../data/pyqSessionPages';
import { SeoAuditSnapshot, StudyMaterial } from '../types';
import { assetUrl, isBlogspotRuntimeHost } from '../utils/apiUrl';

const DEFAULT_TITLE = 'JEE Books, PYQs, Notes & Formula Cards PDF | JEESTUDIO';
const DEFAULT_DESCRIPTION =
  'Download JEE Main & Advanced books, 2024–2026 Jan & Apr shift solved PYQs, subject-wise PCM notes, sample papers, and formula cards PDF. Sign up free.';

function setMetaContent(selector: string, content: string): void {
  const el = document.querySelector(selector);
  if (el) {
    el.setAttribute('content', content);
  }
}

const BLOGSPOT_VIEW_MAP: Record<string, string> = {
  '/physics/electrostatics-jee-notes': 'electrostatics',
  '/about': 'about',
  '/editorial-policy': 'editorial-policy',
  '/contact': 'contact',
  '/privacy-policy': 'privacy-policy',
  '/terms': 'terms',
  '/disclaimer': 'disclaimer',
  '/signup': 'signup',
  '/admin': 'admin',
  ...Object.fromEntries(PYQ_SESSION_PAGES.map((cfg) => [cfg.routePath, cfg.blogspotView])),
};

export function resolveCanonicalHrefForRuntime(
  origin: string,
  pathname: string,
  materialSlug?: string,
  customPath?: string,
  isBlogspotHost = false,
): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const pathPart = customPath || pathname || '/';
  if (!isBlogspotHost) {
    const baseHref = `${cleanOrigin}${pathPart}`;
    return materialSlug
      ? `${baseHref}?material=${encodeURIComponent(materialSlug)}`
      : baseHref;
  }

  if (materialSlug) {
    return `${cleanOrigin}/?view=download&material=${encodeURIComponent(materialSlug)}`;
  }
  if (pathPart.startsWith('/materials/')) {
    const slug = pathPart.slice('/materials/'.length);
    return `${cleanOrigin}/?view=download&material=${slug}`;
  }
  const mappedView = BLOGSPOT_VIEW_MAP[pathPart];
  if (mappedView) {
    return `${cleanOrigin}/?view=${mappedView}`;
  }
  return `${cleanOrigin}/`;
}

export function syncCanonicalUrl(materialSlug?: string, customPath?: string): string {
  if (typeof window === 'undefined') return '';
  const canonicalHref = resolveCanonicalHrefForRuntime(
    window.location.origin,
    window.location.pathname,
    materialSlug,
    customPath,
    isBlogspotRuntimeHost(),
  );
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = canonicalHref;
  setMetaContent('meta[property="og:url"]', canonicalHref);
  return canonicalHref;
}

export function updateElectrostaticsGuideSeoContext(): void {
  if (typeof document === 'undefined') return;
  const { title, description } = ELECTROSTATICS_SEO;

  document.title = title;
  setMetaContent('meta[name="robots"]', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  setMetaContent('meta[name="description"]', description);
  setMetaContent('meta[property="og:title"]', title);
  setMetaContent('meta[property="og:description"]', description);
  setMetaContent('meta[name="twitter:title"]', title);
  setMetaContent('meta[name="twitter:description"]', description);
  const canonicalUrl = syncCanonicalUrl(undefined, ELECTROSTATICS_ROUTE);

  const existingDynamicLd = document.getElementById('jeestudio-dynamic-ld');
  const script = existingDynamicLd || document.createElement('script');
  script.id = 'jeestudio-dynamic-ld';
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(
    {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'EducationalOrganization',
          '@id': `${window.location.origin}#organization`,
          name: 'JEESTUDIO',
          description: JEESTUDIO_ENTITY_BOILERPLATE,
          url: window.location.origin,
          sameAs: [
            'https://jeestudios.blogspot.com',
            'https://www.youtube.com/@jeestudio-jee',
            'https://t.me/jeestudio_official',
            'https://www.instagram.com/jeestudio.jee',
            'https://www.linkedin.com/company/jeestudio-india',
          ],
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'JEESTUDIO Home',
              item: window.location.origin,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Class 12 Physics JEE Notes',
              item: `${window.location.origin}/#library`,
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: 'Electrostatics Class 12 JEE Notes & Formulas',
              item: canonicalUrl,
            },
          ],
        },
        {
          '@type': 'LearningResource',
          name: 'Electrostatics Class 12 JEE Notes, Formulas & Solved PYQs',
          description,
          educationalLevel: 'JEE Main & JEE Advanced',
          learningResourceType: 'Notes & Formula Sheet',
          about: ['Electrostatics', "Coulomb's Law", "Gauss's Law", 'Electric Potential', 'Electric Dipole'],
          image: assetUrl(ELECTROSTATICS_DIAGRAM_IMAGE),
          isAccessibleForFree: true,
          url: canonicalUrl,
          provider: {
            '@type': 'EducationalOrganization',
            name: 'JEESTUDIO',
          },
        },
        {
          '@type': 'Article',
          headline: 'Electrostatics Class 12 JEE Notes, Formulas & Solved PYQs',
          description,
          image: assetUrl(ELECTROSTATICS_DIAGRAM_IMAGE),
          author: {
            '@type': 'Organization',
            name: 'JEESTUDIO Physics Academic Team',
          },
          publisher: {
            '@type': 'EducationalOrganization',
            name: 'JEESTUDIO',
          },
          mainEntityOfPage: canonicalUrl,
        },
        {
          '@type': 'FAQPage',
          mainEntity: ELECTROSTATICS_FAQS.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.answer,
            },
          })),
        },
      ],
    },
    null,
    2,
  );

  if (!existingDynamicLd) {
    document.head.appendChild(script);
  }
}

export function updateSignupSeoContext(material?: StudyMaterial): void {
  if (typeof document === 'undefined') return;
  const title = material
    ? `Sign Up to Download ${material.subject} PDF | JEESTUDIO`
    : 'Student Sign Up & My Account Access | JEESTUDIO';
  const description = material
    ? `Complete your free JEESTUDIO student sign-up to download ${material.title} (${material.pageCount} pages).`
    : 'Create your free JEESTUDIO student account with Google or mobile details to download JEE Main & Advanced PDFs.';

  document.title = title;
  setMetaContent('meta[name="robots"]', 'noindex, follow');
  setMetaContent('meta[name="description"]', description);
  setMetaContent('meta[property="og:title"]', title);
  setMetaContent('meta[property="og:description"]', description);
  setMetaContent('meta[name="twitter:title"]', title);
  setMetaContent('meta[name="twitter:description"]', description);
  syncCanonicalUrl(undefined, '/signup');

  const existingDynamicLd = document.getElementById('jeestudio-dynamic-ld');
  if (existingDynamicLd) {
    existingDynamicLd.remove();
  }
}

export function updateAdminSeoContext(): void {
  if (typeof document === 'undefined') return;
  const title = 'Admin Panel | JEESTUDIO';
  const description = 'Manage JEESTUDIO study materials, PDF uploads, and student accounts.';
  document.title = title;
  setMetaContent('meta[name="robots"]', 'noindex, nofollow');
  setMetaContent('meta[name="description"]', description);
  setMetaContent('meta[property="og:title"]', title);
  setMetaContent('meta[property="og:description"]', description);
  syncCanonicalUrl(undefined, '/admin');

  const existingDynamicLd = document.getElementById('jeestudio-dynamic-ld');
  if (existingDynamicLd) {
    existingDynamicLd.remove();
  }
}

export function updateAboutSeoContext(): void {
  if (typeof document === 'undefined') return;
  const title = 'About JEESTUDIO | JEE Main & Advanced Study Archive';
  const description =
    'Learn how JEESTUDIO organizes Physics, Chemistry, and Mathematics JEE books, year-wise 2024–2026 Jan & Apr solved PYQs, subject-wise notes, and formula cards for aspirants.';
  document.title = title;
  setMetaContent('meta[name="robots"]', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  setMetaContent('meta[name="description"]', description);
  setMetaContent('meta[property="og:title"]', title);
  setMetaContent('meta[property="og:description"]', description);
  setMetaContent('meta[name="twitter:title"]', title);
  setMetaContent('meta[name="twitter:description"]', description);
  const canonicalUrl = syncCanonicalUrl(undefined, '/about');

  const existingDynamicLd = document.getElementById('jeestudio-dynamic-ld');
  const script = existingDynamicLd || document.createElement('script');
  script.id = 'jeestudio-dynamic-ld';
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(
    {
      '@context': 'https://schema.org',
      '@type': 'AboutPage',
      name: title,
      description,
      url: canonicalUrl,
      mainEntity: {
        '@type': 'EducationalOrganization',
        name: 'JEESTUDIO',
        email: 'webpro.devolopers@gmail.com',
        url: window.location.origin,
        sameAs: ['https://jeestudios.blogspot.com'],
      },
    },
    null,
    2,
  );
  if (!existingDynamicLd) {
    document.head.appendChild(script);
  }
}

export function updateContactSeoContext(): void {
  if (typeof document === 'undefined') return;
  const title = 'Contact JEESTUDIO | Student & Academic Support';
  const description =
    'Contact the JEESTUDIO team at webpro.devolopers@gmail.com for JEE material requests, PDF feedback, or student account support.';
  document.title = title;
  setMetaContent('meta[name="robots"]', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  setMetaContent('meta[name="description"]', description);
  setMetaContent('meta[property="og:title"]', title);
  setMetaContent('meta[property="og:description"]', description);
  setMetaContent('meta[name="twitter:title"]', title);
  setMetaContent('meta[name="twitter:description"]', description);
  const canonicalUrl = syncCanonicalUrl(undefined, '/contact');

  const existingDynamicLd = document.getElementById('jeestudio-dynamic-ld');
  const script = existingDynamicLd || document.createElement('script');
  script.id = 'jeestudio-dynamic-ld';
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(
    {
      '@context': 'https://schema.org',
      '@type': 'ContactPage',
      name: title,
      description,
      url: canonicalUrl,
      mainEntity: {
        '@type': 'EducationalOrganization',
        name: 'JEESTUDIO',
        email: 'webpro.devolopers@gmail.com',
        url: window.location.origin,
      },
    },
    null,
    2,
  );
  if (!existingDynamicLd) {
    document.head.appendChild(script);
  }
}

export function updatePrivacySeoContext(): void {
  if (typeof document === 'undefined') return;
  const title = 'Privacy Policy | JEESTUDIO';
  const description =
    'Read the JEESTUDIO Privacy Policy covering student sign-in security, bookmarks, download history, and data deletion requests.';
  document.title = title;
  setMetaContent('meta[name="robots"]', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  setMetaContent('meta[name="description"]', description);
  setMetaContent('meta[property="og:title"]', title);
  setMetaContent('meta[property="og:description"]', description);
  setMetaContent('meta[name="twitter:title"]', title);
  setMetaContent('meta[name="twitter:description"]', description);
  const canonicalUrl = syncCanonicalUrl(undefined, '/privacy-policy');

  const existingDynamicLd = document.getElementById('jeestudio-dynamic-ld');
  const script = existingDynamicLd || document.createElement('script');
  script.id = 'jeestudio-dynamic-ld';
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: title,
      description,
      url: canonicalUrl,
      publisher: {
        '@type': 'EducationalOrganization',
        name: 'JEESTUDIO',
        email: 'webpro.devolopers@gmail.com',
      },
    },
    null,
    2,
  );
  if (!existingDynamicLd) {
    document.head.appendChild(script);
  }
}

export function updateEditorialPolicySeoContext(): void {
  if (typeof document === 'undefined') return;
  const title = 'Editorial Policy & Academic Review Standards | JEESTUDIO';
  const description =
    'Read how JEESTUDIO curates, verifies, and updates NTA 2026 syllabus-aligned JEE Main & Advanced books, shift-wise solved PYQs, subject notes, and formula sheets.';
  document.title = title;
  setMetaContent('meta[name="robots"]', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  setMetaContent('meta[name="description"]', description);
  setMetaContent('meta[property="og:title"]', title);
  setMetaContent('meta[property="og:description"]', description);
  setMetaContent('meta[name="twitter:title"]', title);
  setMetaContent('meta[name="twitter:description"]', description);
  const canonicalUrl = syncCanonicalUrl(undefined, '/editorial-policy');

  const existingDynamicLd = document.getElementById('jeestudio-dynamic-ld');
  const script = existingDynamicLd || document.createElement('script');
  script.id = 'jeestudio-dynamic-ld';
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: title,
      description,
      url: canonicalUrl,
      publisher: {
        '@type': 'EducationalOrganization',
        name: 'JEESTUDIO',
        email: 'webpro.devolopers@gmail.com',
      },
    },
    null,
    2,
  );
  if (!existingDynamicLd) {
    document.head.appendChild(script);
  }
}

export function updateTermsSeoContext(): void {
  if (typeof document === 'undefined') return;
  const title = 'Terms & Conditions of Use | JEESTUDIO';
  const description =
    'Review the JEESTUDIO Terms and Conditions governing free personal study access, student accounts, permitted academic use, and external study links.';
  document.title = title;
  setMetaContent('meta[name="robots"]', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  setMetaContent('meta[name="description"]', description);
  setMetaContent('meta[property="og:title"]', title);
  setMetaContent('meta[property="og:description"]', description);
  setMetaContent('meta[name="twitter:title"]', title);
  setMetaContent('meta[name="twitter:description"]', description);
  const canonicalUrl = syncCanonicalUrl(undefined, '/terms');

  const existingDynamicLd = document.getElementById('jeestudio-dynamic-ld');
  const script = existingDynamicLd || document.createElement('script');
  script.id = 'jeestudio-dynamic-ld';
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: title,
      description,
      url: canonicalUrl,
      publisher: {
        '@type': 'EducationalOrganization',
        name: 'JEESTUDIO',
        email: 'webpro.devolopers@gmail.com',
      },
    },
    null,
    2,
  );
  if (!existingDynamicLd) {
    document.head.appendChild(script);
  }
}

export function updateDisclaimerSeoContext(): void {
  if (typeof document === 'undefined') return;
  const title = 'Educational Disclaimer & DMCA Policy | JEESTUDIO';
  const description =
    'JEESTUDIO independent educational non-affiliation notice (not affiliated with NTA or IITs), answer-key verification policy, and DMCA copyright removal procedure.';
  document.title = title;
  setMetaContent('meta[name="robots"]', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  setMetaContent('meta[name="description"]', description);
  setMetaContent('meta[property="og:title"]', title);
  setMetaContent('meta[property="og:description"]', description);
  setMetaContent('meta[name="twitter:title"]', title);
  setMetaContent('meta[name="twitter:description"]', description);
  const canonicalUrl = syncCanonicalUrl(undefined, '/disclaimer');

  const existingDynamicLd = document.getElementById('jeestudio-dynamic-ld');
  const script = existingDynamicLd || document.createElement('script');
  script.id = 'jeestudio-dynamic-ld';
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: title,
      description,
      url: canonicalUrl,
      publisher: {
        '@type': 'EducationalOrganization',
        name: 'JEESTUDIO',
        email: 'webpro.devolopers@gmail.com',
      },
    },
    null,
    2,
  );
  if (!existingDynamicLd) {
    document.head.appendChild(script);
  }
}

export function updatePyqSessionSeoContext(session: PyqSessionPageConfig): void {
  if (typeof document === 'undefined') return;
  const title = session.seoTitle;
  const description = session.seoDescription;

  document.title = title;
  setMetaContent('meta[name="robots"]', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  setMetaContent('meta[name="description"]', description);
  setMetaContent('meta[property="og:title"]', title);
  setMetaContent('meta[property="og:description"]', description);
  setMetaContent('meta[name="twitter:title"]', title);
  setMetaContent('meta[name="twitter:description"]', description);
  const canonicalUrl = syncCanonicalUrl(undefined, session.routePath);

  const graphNodes: Record<string, unknown>[] = [
    {
      '@type': 'EducationalOrganization',
      '@id': `${window.location.origin}#organization`,
      name: 'JEESTUDIO',
      url: window.location.origin,
      sameAs: ['https://jeestudios.blogspot.com'],
    },
    {
      '@type': 'CollectionPage',
      name: session.heading,
      description,
      url: canonicalUrl,
      inLanguage: 'en-IN',
      isAccessibleForFree: true,
      publisher: {
        '@type': 'EducationalOrganization',
        name: 'JEESTUDIO',
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'JEESTUDIO Home',
          item: window.location.origin,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Previous Year Papers',
          item: `${window.location.origin}/#pyq-archive`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: session.shortLabel,
          item: canonicalUrl,
        },
      ],
    },
  ];

  if (session.faqs.length > 0) {
    graphNodes.push({
      '@type': 'FAQPage',
      mainEntity: session.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  const existingDynamicLd = document.getElementById('jeestudio-dynamic-ld');
  const script = existingDynamicLd || document.createElement('script');
  script.id = 'jeestudio-dynamic-ld';
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(
    {
      '@context': 'https://schema.org',
      '@graph': graphNodes,
    },
    null,
    2,
  );
  if (!existingDynamicLd) {
    document.head.appendChild(script);
  }
}

export function updateDownloadPageSeoContext(material: StudyMaterial): void {
  if (typeof document === 'undefined') return;
  const subjLabel = material.subject === 'All' ? 'Physics, Chemistry & Mathematics' : material.subject;
  const trackLabel = material.examTrack === 'Both' ? 'JEE Main & JEE Advanced' : material.examTrack;
  const title =
    material.seoTitle?.trim() ||
    (() => {
      const raw = `${material.title} | ${trackLabel} PDF · JEESTUDIO`;
      return raw.length <= 68 ? raw : `${material.title.slice(0, 52).trim()} | JEESTUDIO PDF`;
    })();
  const description = (
    material.seoDescription?.trim() ||
    `${material.summary} (${material.pageCount} pages, ${subjLabel}, ${material.editionOrYear}).`
  ).slice(0, 160);
  const canonicalPath = `/materials/${encodeURIComponent(material.slug)}`;

  document.title = title;
  setMetaContent('meta[name="robots"]', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  setMetaContent('meta[name="description"]', description);
  setMetaContent('meta[property="og:title"]', title);
  setMetaContent('meta[property="og:description"]', description);
  setMetaContent('meta[name="twitter:title"]', title);
  setMetaContent('meta[name="twitter:description"]', description);
  const canonicalUrl = syncCanonicalUrl(undefined, canonicalPath);

  const topicPreview = material.topics.slice(0, 3).join(', ') || subjLabel;
  const faqItems = [
    {
      question: `What topics and chapters are covered in ${material.title}?`,
      answer: `${material.title} (${material.pageCount} pages, ${material.fileSizeLabel}) covers ${topicPreview} for ${trackLabel}. ${material.summary}`,
    },
    {
      question: `Is this ${material.materialType} PDF aligned with the latest ${material.editionOrYear} JEE syllabus?`,
      answer: `Yes. Curated by ${material.authorOrSource}, this ${material.materialType.toLowerCase()} pack focuses strictly on tested ${trackLabel} ${subjLabel} concepts with solved derivations and exam-key checks.`,
    },
    {
      question: `How can I download and save ${material.filename} to My Account?`,
      answer: `Register or log in free using the Student Sign-Up panel directly alongside this material page (via Continue with Google or your student details). Once signed in, the download button unlocks immediately and saves the PDF to your cloud My Account locker.`,
    },
  ];

  const graphNodes: Record<string, unknown>[] = [
    {
      '@type': 'EducationalOrganization',
      '@id': `${window.location.origin}#organization`,
      name: 'JEESTUDIO',
      url: window.location.origin,
    },
    {
      '@type': 'LearningResource',
      name: material.title,
      description,
      educationalLevel: trackLabel,
      learningResourceType: material.materialType,
      about: subjLabel,
      keywords: [material.materialType, subjLabel, trackLabel, material.editionOrYear, ...material.topics].join(', '),
      author: { '@type': 'Organization', name: material.authorOrSource },
      encodingFormat: 'application/pdf',
      numberOfPages: material.pageCount,
      isAccessibleForFree: true,
      url: canonicalUrl,
      provider: { '@type': 'EducationalOrganization', name: 'JEESTUDIO' },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'JEESTUDIO Home', item: window.location.origin },
        {
          '@type': 'ListItem',
          position: 2,
          name: material.materialType,
          item: `${window.location.origin}/#${
            material.materialType === 'Notes'
              ? 'notes-section'
              : material.materialType === 'Previous Year Papers'
                ? 'pyq-archive'
                : 'library'
          }`,
        },
        { '@type': 'ListItem', position: 3, name: material.title, item: canonicalUrl },
      ],
    },
    {
      '@type': 'FAQPage',
      mainEntity: faqItems.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    },
  ];

  if (material.materialType === 'Previous Year Papers') {
    graphNodes.push({
      '@type': 'Dataset',
      name: material.title,
      description,
      temporalCoverage: material.editionOrYear,
      creator: { '@type': 'Organization', name: material.authorOrSource },
      isAccessibleForFree: true,
      url: canonicalUrl,
    });
  }

  const existingDynamicLd = document.getElementById('jeestudio-dynamic-ld');
  const script = existingDynamicLd || document.createElement('script');
  script.id = 'jeestudio-dynamic-ld';
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(
    {
      '@context': 'https://schema.org',
      '@graph': graphNodes,
    },
    null,
    2,
  );
  if (!existingDynamicLd) {
    document.head.appendChild(script);
  }
}

export function updateDocumentSeoContext(options?: {
  title?: string;
  description?: string;
  learningResourceName?: string;
  materialSlug?: string;
  materialType?: string;
  authorOrSource?: string;
  examTrack?: string;
  pageCount?: number;
  subject?: string;
  articleHeadline?: string;
  articleAuthor?: string;
}): void {
  if (typeof document === 'undefined') return;
  const nextTitle = options?.title || DEFAULT_TITLE;
  const nextDescription = options?.description || DEFAULT_DESCRIPTION;

  document.title = nextTitle;
  setMetaContent('meta[name="robots"]', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  setMetaContent('meta[name="description"]', nextDescription);
  setMetaContent('meta[property="og:title"]', nextTitle);
  setMetaContent('meta[property="og:description"]', nextDescription);
  setMetaContent('meta[name="twitter:title"]', nextTitle);
  setMetaContent('meta[name="twitter:description"]', nextDescription);
  const canonicalUrl = syncCanonicalUrl(options?.materialSlug);

  const existingDynamicLd = document.getElementById('jeestudio-dynamic-ld');
  if (options?.learningResourceName) {
    const script = existingDynamicLd || document.createElement('script');
    script.id = 'jeestudio-dynamic-ld';
    script.setAttribute('type', 'application/ld+json');
    script.textContent = JSON.stringify(
      {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'LearningResource',
            name: options.learningResourceName,
            description: nextDescription,
            educationalLevel: options.examTrack || 'JEE Main & JEE Advanced',
            learningResourceType: options.materialType || 'PDF Study Material',
            about: options.subject || 'Physics, Chemistry, Mathematics',
            author: options.authorOrSource
              ? { '@type': 'Organization', name: options.authorOrSource }
              : undefined,
            encodingFormat: 'application/pdf',
            numberOfPages: options.pageCount,
            isAccessibleForFree: true,
            url: canonicalUrl,
            provider: {
              '@type': 'EducationalOrganization',
              name: 'JEESTUDIO',
            },
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'JEESTUDIO Home',
                item: window.location.origin,
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: options.materialType || 'Study Library',
                item: `${window.location.origin}/#library`,
              },
              {
                '@type': 'ListItem',
                position: 3,
                name: options.learningResourceName,
                item: canonicalUrl,
              },
            ],
          },
        ],
      },
      null,
      2,
    );
    if (!existingDynamicLd) {
      document.head.appendChild(script);
    }
  } else if (options?.articleHeadline) {
    const script = existingDynamicLd || document.createElement('script');
    script.id = 'jeestudio-dynamic-ld';
    script.setAttribute('type', 'application/ld+json');
    script.textContent = JSON.stringify(
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: options.articleHeadline,
        description: nextDescription,
        author: {
          '@type': 'Person',
          name: options.articleAuthor || 'JEESTUDIO Academic Team',
        },
        publisher: {
          '@type': 'EducationalOrganization',
          name: 'JEESTUDIO',
        },
      },
      null,
      2,
    );
    if (!existingDynamicLd) {
      document.head.appendChild(script);
    }
  } else if (existingDynamicLd) {
    existingDynamicLd.remove();
  }
}

export function captureSeoAuditSnapshot(): SeoAuditSnapshot {
  const title = document.title || '';
  const description =
    document.querySelector('meta[name="description"]')?.getAttribute('content') || '';
  const canonicalUrl =
    document.querySelector('link[rel="canonical"]')?.getAttribute('href') ||
    `${window.location.origin}${window.location.pathname}`;
  const robots = document.querySelector('meta[name="robots"]')?.getAttribute('content') || '';
  const ogTitle =
    document.querySelector('meta[property="og:title"]')?.getAttribute('content') || '';
  const ogDescription =
    document.querySelector('meta[property="og:description"]')?.getAttribute('content') || '';
  const twitterCard =
    document.querySelector('meta[name="twitter:card"]')?.getAttribute('content') || '';

  const h1Els = document.querySelectorAll('h1');
  const headingEls = document.querySelectorAll('h1, h2, h3, h4');
  const landmarkTags = ['header', 'nav', 'main', 'section', 'article', 'aside', 'footer'];
  const landmarks = landmarkTags
    .map((tag) => ({ tag, count: document.querySelectorAll(tag).length }))
    .filter((entry) => entry.count > 0);

  const images = Array.from(document.querySelectorAll('img'));
  const imagesWithoutAlt = images.filter((img) => !img.getAttribute('alt')?.trim()).length;

  const schemaScripts = Array.from(
    document.querySelectorAll('script[type="application/ld+json"]'),
  );
  const schemaTypes: string[] = [];
  const parsedSchemas: unknown[] = [];
  let faqSchemaCount = 0;
  let learningResourceCount = 0;
  let hasSearchAction = false;

  schemaScripts.forEach((script) => {
    try {
      const parsed = JSON.parse(script.textContent || '{}') as {
        '@type'?: string;
        '@graph'?: Array<Record<string, unknown>>;
        mainEntity?: unknown;
        potentialAction?: unknown;
      };
      parsedSchemas.push(parsed);

      const inspectNode = (node: Record<string, unknown>) => {
        const nodeType = typeof node['@type'] === 'string' ? node['@type'] : null;
        if (nodeType) {
          schemaTypes.push(nodeType);
        }
        if (nodeType === 'FAQPage' && Array.isArray(node.mainEntity)) {
          faqSchemaCount += node.mainEntity.length;
        }
        if (nodeType === 'WebSite' && node.potentialAction) {
          hasSearchAction = true;
        }
        if (nodeType === 'CollectionPage' && node.mainEntity && typeof node.mainEntity === 'object') {
          const itemList = node.mainEntity as { itemListElement?: unknown[] };
          if (Array.isArray(itemList.itemListElement)) {
            learningResourceCount += itemList.itemListElement.length;
          }
        }
        if (nodeType === 'LearningResource') {
          learningResourceCount += 1;
        }
      };

      if (Array.isArray(parsed['@graph'])) {
        parsed['@graph'].forEach((node) => inspectNode(node));
      } else {
        inspectNode(parsed as Record<string, unknown>);
      }
    } catch {
      // Skip malformed script
    }
  });

  const hasLlmsTxtLink = Boolean(
    document.querySelector('link[href="/llms.txt"]'),
  );

  return {
    title,
    titleLength: title.length,
    description,
    descriptionLength: description.length,
    canonicalUrl,
    robots,
    ogTitle,
    ogDescription,
    twitterCard,
    h1Count: h1Els.length,
    h1Text: h1Els[0]?.textContent?.trim() || '',
    headingCount: headingEls.length,
    landmarks,
    imagesWithoutAlt,
    totalImages: images.length,
    schemaTypes: Array.from(new Set(schemaTypes)),
    faqSchemaCount,
    learningResourceCount,
    hasSearchAction,
    hasLlmsTxtLink,
    rawSchemaJson: JSON.stringify(
      parsedSchemas.length === 1 ? parsedSchemas[0] : parsedSchemas,
      null,
      2,
    ),
  };
}
