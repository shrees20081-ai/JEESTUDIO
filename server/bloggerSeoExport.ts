import type { StudyMaterial } from '../src/types.ts';
import { buildBloggerAdSensePages } from '../src/utils/bloggerAdSensePages.ts';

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

  // Static AdSense Trust & Policy Pages (automatically indexed under sitemap-pages.xml on Blogger)
  const staticPages = buildBloggerAdSensePages(origin);

  for (const page of staticPages) {
    pushEntry({
      id: page.id,
      kind: 'page',
      title: page.title,
      html: page.html,
    });
  }

  // Flagship Electrostatics Guide Post
  pushEntry({
    id: 'post-electrostatics-guide',
    kind: 'post',
    title: 'Electrostatics Class 12 JEE Notes, Gauss Law Formulas & Solved PYQs (2024–2026)',
    labels: ['Physics', 'JEE Main', 'JEE Advanced', 'Notes'],
    html: `<p>Master Class 12 Electrostatics for JEE Main &amp; JEE Advanced with vector Coulomb's Law, Gauss's Law symmetry shortcuts, conducting vs solid sphere E(r)/V(r) curves, electric dipole torque, and solved PYQs.</p>
<p><a href="${origin}/?view=electrostatics">Open Interactive Electrostatics Guide &amp; PDF →</a></p>`,
  });

  // Curated Study Strategy Posts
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

  // Cap imported materials by default to stay well below Blogger's anti-spam daily import threshold
  const maxMaterials =
    typeof options.maxMaterials === 'number' && options.maxMaterials >= 0
      ? options.maxMaterials
      : 15;
  const selectedMaterials = options.materials.slice(0, maxMaterials);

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
