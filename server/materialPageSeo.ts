import { PYQ_SESSION_PAGES } from '../src/data/pyqSessionPages.ts';
import type { StudyMaterial } from '../src/types.ts';
import {
  buildMaterialFaqs,
  buildMaterialMetaDescription,
  buildMaterialMetaTitle,
  getCanonicalMaterialPath,
} from '../src/utils/materialSeo.ts';

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export interface SitemapMaterialEntry {
  slug: string;
  updatedAt?: string;
}

export interface SitemapBuildOptions {
  blogspotViewMode?: boolean;
}

export function buildDynamicSitemapXml(
  siteOrigin: string,
  materials: SitemapMaterialEntry[],
  options?: SitemapBuildOptions,
): string {
  const origin = siteOrigin.replace(/\/+$/, '');
  const useBlogspotViews = Boolean(options?.blogspotViewMode);
  const seen = new Set<string>();
  const urls: string[] = [];

  const pushUrl = (pathPart: string, changefreq: string, priority: string, lastmod?: string) => {
    const cleanPath = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
    const loc = origin ? `${origin}${cleanPath}` : cleanPath;
    if (seen.has(loc)) return;
    seen.add(loc);
    const lastmodTag = lastmod ? `\n    <lastmod>${escapeXml(lastmod)}</lastmod>` : '';
    urls.push(
      `  <url>\n    <loc>${escapeXml(loc)}</loc>${lastmodTag}\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`,
    );
  };

  pushUrl('/', 'weekly', '1.0');
  pushUrl(
    useBlogspotViews ? '/?view=electrostatics' : '/physics/electrostatics-jee-notes',
    'weekly',
    '0.95',
  );

  for (const sessionCfg of PYQ_SESSION_PAGES) {
    pushUrl(
      useBlogspotViews ? `/?view=${sessionCfg.blogspotView}` : sessionCfg.routePath,
      'weekly',
      '0.92',
    );
  }

  for (const item of materials) {
    if (!item.slug) continue;
    const itemPath = useBlogspotViews
      ? `/?view=download&material=${encodeURIComponent(item.slug)}`
      : getCanonicalMaterialPath(item.slug);
    pushUrl(itemPath, 'weekly', '0.9', item.updatedAt);
  }

  pushUrl(useBlogspotViews ? '/?view=about' : '/about', 'monthly', '0.75');
  pushUrl(useBlogspotViews ? '/?view=editorial-policy' : '/editorial-policy', 'monthly', '0.75');
  pushUrl(useBlogspotViews ? '/?view=contact' : '/contact', 'monthly', '0.7');
  pushUrl(useBlogspotViews ? '/?view=privacy-policy' : '/privacy-policy', 'monthly', '0.65');
  pushUrl(useBlogspotViews ? '/?view=terms' : '/terms', 'monthly', '0.65');
  pushUrl(useBlogspotViews ? '/?view=disclaimer' : '/disclaimer', 'monthly', '0.65');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

export function buildDynamicRobotsTxt(siteOrigin: string): string {
  const origin = siteOrigin.replace(/\/+$/, '');
  const sitemapLine = origin ? `Sitemap: ${origin}/sitemap.xml` : 'Sitemap: /sitemap.xml';
  return [
    'User-agent: *',
    'Disallow: /admin',
    'Disallow: /signup',
    'Allow: /',
    '',
    'User-agent: Googlebot',
    'Disallow: /admin',
    'Disallow: /signup',
    'Allow: /',
    '',
    '# Google AdSense Crawler',
    'User-agent: Mediapartners-Google',
    'Allow: /',
    '',
    '# AI Answer & Generative Search Crawlers (GEO / AEO)',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    '',
    'User-agent: GPTBot',
    'Allow: /',
    '',
    'User-agent: ChatGPT-User',
    'Allow: /',
    '',
    'User-agent: ClaudeBot',
    'Allow: /',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    '',
    'User-agent: Google-Extended',
    'Allow: /',
    '',
    sitemapLine,
    '# LLM & Answer Engine Catalog Index: /llms.txt',
    '',
  ].join('\n');
}

export function buildMaterialSchemaGraphJson(siteOrigin: string, material: StudyMaterial): string {
  const origin = siteOrigin.replace(/\/+$/, '');
  const canonicalPath = getCanonicalMaterialPath(material.slug);
  const canonicalUrl = origin ? `${origin}${canonicalPath}` : canonicalPath;
  const homeUrl = origin ? `${origin}/` : '/';
  const faqs = buildMaterialFaqs(material);
  const metaDesc = buildMaterialMetaDescription(material);

  const learningResource: Record<string, unknown> = {
    '@type': 'LearningResource',
    '@id': `${canonicalUrl}#resource`,
    name: material.title,
    description: metaDesc,
    url: canonicalUrl,
    inLanguage: 'en-IN',
    isAccessibleForFree: true,
    learningResourceType: material.materialType,
    educationalLevel: material.examTrack === 'Both' ? 'JEE Main & JEE Advanced' : material.examTrack,
    about: material.subject === 'All' ? 'Physics, Chemistry, Mathematics' : material.subject,
    encodingFormat: 'application/pdf',
    numberOfPages: material.pageCount,
    keywords: [material.subject, material.materialType, material.examTrack, ...material.topics].join(', '),
    author: {
      '@type': 'Organization',
      name: material.authorOrSource,
    },
    publisher: { '@id': '#organization' },
    audience: {
      '@type': 'EducationalAudience',
      educationalRole: 'student',
      audienceType: 'Class 11th, Class 12th, and 12th+ JEE Aspirants',
    },
  };

  const graphNodes: Record<string, unknown>[] = [
    {
      '@type': 'EducationalOrganization',
      '@id': '#organization',
      name: 'JEESTUDIO',
      url: homeUrl,
    },
    learningResource,
    {
      '@type': 'BreadcrumbList',
      '@id': `${canonicalUrl}#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'JEESTUDIO Library',
          item: homeUrl,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: material.materialType,
          item: homeUrl,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: material.title,
          item: canonicalUrl,
        },
      ],
    },
    {
      '@type': 'FAQPage',
      '@id': `${canonicalUrl}#faq`,
      mainEntity: faqs.map((faq) => ({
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
      '@id': `${canonicalUrl}#dataset`,
      name: material.title,
      description: material.summary,
      temporalCoverage: material.pyqYear ? String(material.pyqYear) : '2024/2026',
      isAccessibleForFree: true,
      creator: { '@id': '#organization' },
    });
  }

  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graphNodes,
  }).replace(/<\/script>/gi, '<\\/script>');
}

export function injectMaterialPageSeoHtml(
  html: string,
  siteOrigin: string,
  material: StudyMaterial,
): string {
  const origin = siteOrigin.replace(/\/+$/, '');
  const canonicalUrl = origin
    ? `${origin}${getCanonicalMaterialPath(material.slug)}`
    : getCanonicalMaterialPath(material.slug);
  const title = buildMaterialMetaTitle(material);
  const description = buildMaterialMetaDescription(material);
  const escapedTitle = escapeHtmlAttr(title);
  const escapedDesc = escapeHtmlAttr(description);
  const escapedCanonical = escapeHtmlAttr(canonicalUrl);

  let updated = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapedTitle}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?>/i,
      `<meta name="description" content="${escapedDesc}" />`,
    )
    .replace(
      /<meta\s+property="og:type"[\s\S]*?>/i,
      `<meta property="og:type" content="article" />`,
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?>/i,
      `<meta property="og:title" content="${escapedTitle}" />`,
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?>/i,
      `<meta property="og:description" content="${escapedDesc}" />`,
    )
    .replace(
      /<meta\s+name="twitter:title"[\s\S]*?>/i,
      `<meta name="twitter:title" content="${escapedTitle}" />`,
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?>/i,
      `<meta name="twitter:description" content="${escapedDesc}" />`,
    );

  if (/<link\s+rel="canonical"[\s\S]*?>/i.test(updated)) {
    updated = updated.replace(
      /<link\s+rel="canonical"[\s\S]*?>/i,
      `<link rel="canonical" href="${escapedCanonical}" />`,
    );
  } else {
    updated = updated.replace(
      /(<meta\s+name="viewport"[^>]*>)/i,
      `$1\n    <link rel="canonical" href="${escapedCanonical}" />`,
    );
  }

  const schemaJson = buildMaterialSchemaGraphJson(siteOrigin, material);
  updated = updated.replace(
    /<script\s+id="jeestudio-schema-graph"\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script id="jeestudio-schema-graph" type="application/ld+json">${schemaJson}</script>`,
  );

  return updated;
}

export interface StaticPageSeoMeta {
  path: string;
  title: string;
  description: string;
}

export function injectStaticPageSeoHtml(
  html: string,
  siteOrigin: string,
  page: StaticPageSeoMeta,
): string {
  const origin = siteOrigin.replace(/\/+$/, '');
  const cleanPath = page.path.startsWith('/') ? page.path : `/${page.path}`;
  const canonicalUrl = origin ? `${origin}${cleanPath}` : cleanPath;
  const escapedTitle = escapeHtmlAttr(page.title);
  const escapedDesc = escapeHtmlAttr(page.description);
  const escapedCanonical = escapeHtmlAttr(canonicalUrl);

  let updated = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapedTitle}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?>/i,
      `<meta name="description" content="${escapedDesc}" />`,
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?>/i,
      `<meta property="og:title" content="${escapedTitle}" />`,
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?>/i,
      `<meta property="og:description" content="${escapedDesc}" />`,
    )
    .replace(
      /<meta\s+name="twitter:title"[\s\S]*?>/i,
      `<meta name="twitter:title" content="${escapedTitle}" />`,
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?>/i,
      `<meta name="twitter:description" content="${escapedDesc}" />`,
    );

  if (/<link\s+rel="canonical"[\s\S]*?>/i.test(updated)) {
    updated = updated.replace(
      /<link\s+rel="canonical"[\s\S]*?>/i,
      `<link rel="canonical" href="${escapedCanonical}" />`,
    );
  } else {
    updated = updated.replace(
      /(<meta\s+name="viewport"[^>]*>)/i,
      `$1\n    <link rel="canonical" href="${escapedCanonical}" />`,
    );
  }

  return updated;
}
