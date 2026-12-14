import type { StudyMaterial } from '../src/types.ts';
import {
  buildBloggerAdSensePages,
  buildBloggerPyqSessionPages,
  buildBloggerWebsiteHubPages,
} from '../src/utils/bloggerAdSensePages.ts';

export interface BloggerStudyPostInput {
  id: string;
  title: string;
  category: string;
  readTime: string;
  excerpt: string;
  paragraphs: string[];
}

function sanitizeOrigin(rawOrigin: string): string {
  const trimmed = (rawOrigin || '').trim().replace(/\/+$/, '');
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // Fall back to default Blogspot origin
  }
  return 'https://jeestudios.blogspot.com';
}

function escapeXmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapCdataHtml(html: string): string {
  return html.replace(/\]\]>/g, ']]]]><![CDATA[>');
}

export function buildBloggerCustomRobotsTxt(blogspotOrigin = 'https://jeestudios.blogspot.com'): string {
  const origin = sanitizeOrigin(blogspotOrigin);
  return [
    'User-agent: Mediapartners-Google',
    'Allow: /',
    '',
    'User-agent: Googlebot',
    'Disallow: /search',
    'Allow: /',
    '',
    'User-agent: *',
    'Disallow: /search',
    'Allow: /',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    `Sitemap: ${origin}/sitemap-pages.xml`,
    '',
  ].join('\n');
}

export interface BloggerAtomImportOptions {
  blogspotOrigin?: string;
  blogTitle?: string;
  materials: StudyMaterial[];
  posts: BloggerStudyPostInput[];
  nowIso?: string;
  maxMaterials?: number;
  batch?: number;
  batchSize?: number;
  includePages?: boolean;
  includeMaterialsAsPages?: boolean;
  maxMaterialPages?: number;
}

export function buildBloggerAtomImportXml(options: BloggerAtomImportOptions): string {
  const origin = sanitizeOrigin(options.blogspotOrigin || 'https://jeestudios.blogspot.com');
  const blogTitle = options.blogTitle?.trim() || 'JEESTUDIO — JEE Main & Advanced Study Library';
  const nowIso = options.nowIso || new Date().toISOString();
  const baseMs = Date.parse(nowIso) || Date.now();
  const entries: string[] = [];
  let entrySeq = 0;

  const pushEntry = (params: {
    id: string;
    kind: 'post' | 'page';
    title: string;
    html: string;
    labels?: string[];
  }) => {
    const published = new Date(baseMs - entrySeq * 3_600_000).toISOString();
    entrySeq += 1;
    const labelTags = (params.labels || [])
      .filter(Boolean)
      .map(
        (label) =>
          `    <category scheme='http://www.blogger.com/atom/ns#' term='${escapeXmlText(label)}'/>`,
      )
      .join('\n');

    entries.push(`  <entry>
    <category scheme='http://schemas.google.com/g/2005#kind' term='http://schemas.google.com/blogger/2008/kind#${params.kind}'/>
${labelTags ? `${labelTags}\n` : ''}    <id>tag:blogger.com,1999:blog-jeestudios.${escapeXmlText(params.id)}</id>
    <published>${escapeXmlText(published)}</published>
    <updated>${escapeXmlText(published)}</updated>
    <title type='html'>${escapeXmlText(params.title)}</title>
    <content type='html'><![CDATA[${wrapCdataHtml(params.html)}]]></content>
    <author>
      <name>JEESTUDIO Academic Editorial</name>
    </author>
  </entry>`);
  };

  const batchIndex =
    typeof options.batch === 'number' && Number.isFinite(options.batch) && options.batch >= 1
      ? Math.floor(options.batch)
      : null;
  const includePages =
    typeof options.includePages === 'boolean'
      ? options.includePages
      : batchIndex === null || batchIndex === 1;

  if (includePages) {
    // 6 AdSense trust pages + 12 core hub pages + 7 dedicated PYQ session pages -> populates sitemap-pages.xml (25 pages)
    const staticAndHubPages = [
      ...buildBloggerAdSensePages(origin),
      ...buildBloggerWebsiteHubPages(origin),
      ...buildBloggerPyqSessionPages(origin),
    ];

    for (const page of staticAndHubPages) {
      pushEntry({
        id: page.id,
        kind: 'page',
        title: page.title,
        html: page.html,
      });
    }

    if (options.includeMaterialsAsPages) {
      const pageLimit =
        typeof options.maxMaterialPages === 'number' && options.maxMaterialPages >= 0
          ? options.maxMaterialPages
          : 50;
      for (const item of options.materials.slice(0, pageLimit)) {
        const materialHref = `${origin}/?view=download&amp;material=${encodeURIComponent(item.slug)}`;
        const topicsHtml = item.topics.length
          ? `<ul>${item.topics.map((t) => `<li>${escapeXmlText(t)}</li>`).join('')}</ul>`
          : '';
        pushEntry({
          id: `page-material-${item.slug}`,
          kind: 'page',
          title: item.title,
          html: `<p><strong>Subject:</strong> ${escapeXmlText(item.subject)} · <strong>Track:</strong> ${escapeXmlText(item.examTrack)} · <strong>Format:</strong> ${escapeXmlText(item.materialType)} (${item.pageCount} pages, ${escapeXmlText(item.fileSizeLabel)})</p>
<p>${escapeXmlText(item.summary)}</p>
${topicsHtml}
<p><a href="${materialHref}">Open &amp; Download Verified PDF Pack in JEESTUDIO Library →</a></p>`,
        });
      }
    }
  }

  // Only emit flagship + strategy blog posts on full export or batch 1
  if (batchIndex === null || batchIndex === 1) {
    pushEntry({
      id: 'post-electrostatics-guide',
      kind: 'post',
      title: 'Electrostatics Class 12 JEE Notes, Gauss Law Formulas & Solved PYQs (2024–2026)',
      labels: ['Physics', 'JEE Main', 'JEE Advanced', 'Notes'],
      html: `<p>Master Class 12 Electrostatics for JEE Main &amp; JEE Advanced with vector Coulomb's Law, Gauss's Law symmetry shortcuts, conducting vs solid sphere E(r)/V(r) curves, electric dipole torque, and solved PYQs.</p>
<p><a href="${origin}/?view=electrostatics">Open Interactive Electrostatics Guide &amp; PDF →</a></p>`,
    });

    for (const post of options.posts) {
      const paragraphsHtml = post.paragraphs.map((p: string) => `<p>${escapeXmlText(p)}</p>`).join('\n');
      pushEntry({
        id: `post-blog-${post.id}`,
        kind: 'post',
        title: post.title,
        labels: [post.category, 'JEE Strategy'],
        html: `<p><em>${escapeXmlText(post.category)} · ${escapeXmlText(post.readTime)}</em></p>
<p>${escapeXmlText(post.excerpt)}</p>
${paragraphsHtml}
<p><a href="${origin}/#library">Browse Verified JEE Study PDFs on JEESTUDIO →</a></p>`,
      });
    }
  }

  // Export ALL catalog materials by default (or a clean slice when ?batch=&batchSize= is requested)
  const cappedMaterials =
    typeof options.maxMaterials === 'number' && options.maxMaterials >= 0
      ? options.materials.slice(0, options.maxMaterials)
      : options.materials;

  const selectedMaterials = (() => {
    if (batchIndex === null) return cappedMaterials;
    const size =
      typeof options.batchSize === 'number' && options.batchSize > 0
        ? Math.floor(options.batchSize)
        : 45;
    const start = (batchIndex - 1) * size;
    return cappedMaterials.slice(start, start + size);
  })();

  for (const item of selectedMaterials) {
    const materialHref = `${origin}/?view=download&amp;material=${encodeURIComponent(item.slug)}`;
    const topicsHtml = item.topics.length
      ? `<ul>${item.topics.map((t) => `<li>${escapeXmlText(t)}</li>`).join('')}</ul>`
      : '';
    pushEntry({
      id: `post-material-${item.slug}`,
      kind: 'post',
      title: item.title,
      labels: [item.subject, item.materialType, item.examTrack],
      html: `<p><strong>Subject:</strong> ${escapeXmlText(item.subject)} · <strong>Track:</strong> ${escapeXmlText(item.examTrack)} · <strong>Format:</strong> ${escapeXmlText(item.materialType)} (${item.pageCount} pages, ${escapeXmlText(item.fileSizeLabel)})</p>
<p>${escapeXmlText(item.summary)}</p>
${topicsHtml}
<p><a href="${materialHref}">Open &amp; Download Verified PDF Pack in JEESTUDIO Library →</a></p>`,
    });
  }

  return `<?xml version='1.0' encoding='UTF-8'?>
<feed xmlns='http://www.w3.org/2005/Atom' xmlns:gd='http://schemas.google.com/g/2005'>
  <title type='html'>${escapeXmlText(blogTitle)}</title>
  <generator>JEESTUDIO SEO Exporter</generator>
  <updated>${escapeXmlText(nowIso)}</updated>
${entries.join('\n')}
</feed>
`;
}
