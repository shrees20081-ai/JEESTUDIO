import { CURATED_STUDY_POSTS } from '../data/jeeMaterialsData';
import { CmsPost, StudyBlogCategory } from '../types';

const WP_ENDPOINT_STORAGE_KEY = 'jeestudio_wp_endpoint';

interface WpRawPost {
  id: number;
  slug: string;
  date: string;
  link?: string;
  title?: { rendered?: string };
  excerpt?: { rendered?: string };
  content?: { rendered?: string };
  _embedded?: {
    author?: Array<{ name?: string }>;
    'wp:term'?: Array<Array<{ name?: string }>>;
  };
}

export interface WpSyncResult {
  posts: CmsPost[];
  mode: 'wordpress' | 'curated';
  endpointUsed: string | null;
  latencyMs: number;
  statusMessage: string;
  error?: string;
}

function decodeAndStripHtmlToText(rawHtml: string): string {
  if (!rawHtml) return '';
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
    return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  }
  return rawHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractParagraphsSafely(rawHtml: string): string[] {
  if (!rawHtml) return [];
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
    const blocks = Array.from(doc.body.querySelectorAll('p, li, h2, h3, blockquote'))
      .map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim())
      .filter((text) => text.length > 0);
    if (blocks.length > 0) return blocks.slice(0, 12);
    const fallbackText = (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
    return fallbackText ? [fallbackText] : [];
  }
  const plain = decodeAndStripHtmlToText(rawHtml);
  return plain ? [plain] : [];
}

function mapCategory(termName?: string): Exclude<StudyBlogCategory, 'All'> {
  const lower = (termName || '').toLowerCase();
  if (lower.includes('phys')) return 'Physics';
  if (lower.includes('chem')) return 'Chemistry';
  if (lower.includes('math') || lower.includes('calc') || lower.includes('alg')) {
    return 'Mathematics';
  }
  return 'Exam Strategy';
}

export function normalizeWordPressBaseUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(withProtocol);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return `${url.origin}${url.pathname.replace(/\/+$/, '')}`;
  } catch {
    return null;
  }
}

export function getSavedWordPressEndpoint(): string {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(WP_ENDPOINT_STORAGE_KEY) || '';
}

export function saveWordPressEndpoint(url: string): void {
  if (typeof window === 'undefined') return;
  if (!url.trim()) {
    window.localStorage.removeItem(WP_ENDPOINT_STORAGE_KEY);
  } else {
    window.localStorage.setItem(WP_ENDPOINT_STORAGE_KEY, url.trim());
  }
}

export async function fetchWordPressPosts(siteBaseUrl?: string): Promise<WpSyncResult> {
  const startedAt = performance.now();
  const normalizedBase = siteBaseUrl ? normalizeWordPressBaseUrl(siteBaseUrl) : null;

  if (!normalizedBase) {
    return {
      posts: CURATED_STUDY_POSTS,
      mode: 'curated',
      endpointUsed: null,
      latencyMs: Math.round(performance.now() - startedAt),
      statusMessage: 'Using curated JEESTUDIO JEE preparation dataset',
    };
  }

  const endpoint = normalizedBase.includes('/wp-json/wp/v2')
    ? `${normalizedBase}/posts?_embed&per_page=6`
    : `${normalizedBase}/wp-json/wp/v2/posts?_embed&per_page=6`;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 7500);

  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`WordPress REST API returned HTTP ${response.status}`);
    }

    const rawPosts = (await response.json()) as WpRawPost[];
    if (!Array.isArray(rawPosts) || rawPosts.length === 0) {
      throw new Error('WordPress endpoint returned zero published posts.');
    }

    const mapped: CmsPost[] = rawPosts.map((post) => {
      const title = decodeAndStripHtmlToText(post.title?.rendered || 'Untitled Study Guide');
      const excerpt = decodeAndStripHtmlToText(post.excerpt?.rendered || '');
      const paragraphs = extractParagraphsSafely(post.content?.rendered || excerpt);
      const wordCount = paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
      const readMinutes = Math.max(2, Math.round(wordCount / 200));
      const term = post._embedded?.['wp:term']?.[0]?.[0]?.name;
      const author = post._embedded?.author?.[0]?.name || 'JEESTUDIO Academic Desk';
      const formattedDate = new Date(post.date).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });

      return {
        id: `wp-live-${post.id}`,
        slug: post.slug || `post-${post.id}`,
        title,
        excerpt: excerpt || paragraphs[0] || 'Read full JEE preparation guide.',
        paragraphs: paragraphs.length > 0 ? paragraphs : [excerpt],
        category: mapCategory(term),
        publishedDate: formattedDate,
        readTime: `${readMinutes} min read`,
        author,
        source: 'wordpress',
        externalUrl: post.link,
      };
    });

    return {
      posts: mapped,
      mode: 'wordpress',
      endpointUsed: endpoint,
      latencyMs: Math.round(performance.now() - startedAt),
      statusMessage: `Synced ${mapped.length} live posts via WordPress REST API v2`,
    };
  } catch (err) {
    window.clearTimeout(timeoutId);
    const reason =
      err instanceof Error
        ? err.name === 'AbortError'
          ? 'Request timed out after 7.5s'
          : err.message
        : 'Unable to reach WordPress REST endpoint';

    return {
      posts: CURATED_STUDY_POSTS,
      mode: 'curated',
      endpointUsed: endpoint,
      latencyMs: Math.round(performance.now() - startedAt),
      statusMessage: 'Fallback active: displaying curated JEE preparation articles',
      error: `${reason}. Check CORS headers or REST API availability on the target WordPress site.`,
    };
  }
}
