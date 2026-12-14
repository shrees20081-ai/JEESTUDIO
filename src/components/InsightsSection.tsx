import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, RefreshCw, Server, X } from 'lucide-react';
import { CURATED_STUDY_POSTS } from '../data/jeeMaterialsData';
import { trackGa4Event } from '../services/ga4';
import { updateDocumentSeoContext } from '../services/seoHead';
import {
  fetchWordPressPosts,
  getSavedWordPressEndpoint,
  saveWordPressEndpoint,
  WpSyncResult,
} from '../services/wordpress';
import { CmsPost, StudyBlogCategory } from '../types';

const BLOG_CATEGORIES: StudyBlogCategory[] = [
  'All',
  'Exam Strategy',
  'Physics',
  'Chemistry',
  'Mathematics',
];

export function InsightsSection() {
  const [activeCategory, setActiveCategory] = useState<StudyBlogCategory>('All');
  const [wpConfigOpen, setWpConfigOpen] = useState(false);
  const [endpointInput, setEndpointInput] = useState(() => getSavedWordPressEndpoint());
  const [syncResult, setSyncResult] = useState<WpSyncResult>({
    posts: CURATED_STUDY_POSTS,
    mode: 'curated',
    endpointUsed: null,
    latencyMs: 0,
    statusMessage: 'Using curated JEESTUDIO JEE preparation dataset',
  });
  const [loading, setLoading] = useState(false);
  const [selectedPost, setSelectedPost] = useState<CmsPost | null>(null);

  useEffect(() => {
    const saved = getSavedWordPressEndpoint();
    if (!saved) return;
    let active = true;
    setLoading(true);
    fetchWordPressPosts(saved).then((res) => {
      if (active) {
        setSyncResult(res);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const filteredPosts = useMemo(() => {
    if (activeCategory === 'All') return syncResult.posts;
    return syncResult.posts.filter((post) => post.category === activeCategory);
  }, [activeCategory, syncResult.posts]);

  const handleCategoryChange = (category: StudyBlogCategory) => {
    setActiveCategory(category);
    trackGa4Event('filter_content', {
      section: 'headless_wp_study_blog',
      category,
    });
  };

  const handleConnectWordPress = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    saveWordPressEndpoint(endpointInput);
    const result = await fetchWordPressPosts(endpointInput);
    setSyncResult(result);
    setLoading(false);
    trackGa4Event('wp_cms_connect', {
      mode: result.mode,
      post_count: result.posts.length,
      latency_ms: result.latencyMs,
      has_error: Boolean(result.error),
    });
  };

  const handleResetCurated = async () => {
    setEndpointInput('');
    saveWordPressEndpoint('');
    setLoading(true);
    const result = await fetchWordPressPosts('');
    setSyncResult(result);
    setLoading(false);
    trackGa4Event('wp_cms_connect', { mode: 'curated', post_count: result.posts.length });
  };

  const handleOpenPost = (post: CmsPost) => {
    setSelectedPost(post);
    trackGa4Event('view_item', {
      item_id: post.slug,
      item_name: post.title,
      item_category: post.category,
      cms_source: post.source,
    });
    updateDocumentSeoContext({
      title: `${post.title} — JEESTUDIO Study Blog`,
      description: post.excerpt,
      articleHeadline: post.title,
      articleAuthor: post.author,
    });
  };

  const handleClosePost = () => {
    setSelectedPost(null);
    updateDocumentSeoContext();
  };

  return (
    <section
      id="study-blog"
      aria-labelledby="study-blog-heading"
      className="bg-white dark:bg-[#120F0D] border-b border-[#FED7AA] dark:border-[#352C26]"
    >
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-14 lg:py-20">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-7 border-b border-[#FED7AA] dark:border-[#352C26]">
          <div>
            <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] mb-2">
              Headless WordPress CMS · Exam Strategy &amp; Weightage Updates
            </p>
            <h2
              id="study-blog-heading"
              className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB]"
            >
              JEE Study Blog &amp; Chapter Guides
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-[#57534E] dark:text-[#B8ACA3]">
              Source:{' '}
              <strong className="font-semibold text-[#1C1917] dark:text-[#F5F0EB]">
                {syncResult.mode === 'wordpress' ? 'Live WP REST v2' : 'Curated Study Guides'}
              </strong>
              {syncResult.latencyMs > 0 ? (
                <span className="font-mono tabular-nums"> · {syncResult.latencyMs}ms</span>
              ) : null}
            </span>
            <button
              type="button"
              onClick={() => setWpConfigOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] bg-[#FFF7ED] dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] hover:border-[#EA580C] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Server className="w-3.5 h-3.5 text-[#C2410C] dark:text-[#FB923C]" aria-hidden="true" />
              {wpConfigOpen ? 'Hide WP Endpoint' : 'Configure WordPress CMS'}
            </button>
          </div>
        </div>

        {wpConfigOpen && (
          <div className="mt-6 p-6 bg-[#FFF7ED] dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl">
            <form
              onSubmit={handleConnectWordPress}
              className="flex flex-col md:flex-row items-stretch md:items-end gap-4"
            >
              <div className="flex-1">
                <label
                  htmlFor="wp-endpoint-input"
                  className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-2"
                >
                  WordPress CMS Base URL (fetches <span className="font-mono">/wp-json/wp/v2/posts?_embed</span>)
                </label>
                <input
                  id="wp-endpoint-input"
                  type="text"
                  value={endpointInput}
                  onChange={(e) => setEndpointInput(e.target.value)}
                  placeholder="https://your-wordpress-cms.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  {loading ? 'Fetching...' : 'Connect & Fetch'}
                </button>
                <button
                  type="button"
                  onClick={handleResetCurated}
                  className="px-4 py-2.5 text-xs font-semibold text-[#57534E] dark:text-[#B8ACA3] bg-white dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] rounded-xl hover:text-[#1C1917] dark:hover:text-[#F5F0EB] hover:border-[#EA580C] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Use Curated Guides
                </button>
              </div>
            </form>

            <div className="mt-4 text-xs text-[#57534E] dark:text-[#B8ACA3] space-y-1">
              <p>
                Status: <span className="font-semibold text-[#1C1917] dark:text-[#F5F0EB]">{syncResult.statusMessage}</span>
              </p>
              {syncResult.error && (
                <p className="text-[#9A3412] dark:text-[#FDBA74] bg-[#FFEDD5] dark:bg-[#2E2118] border border-[#FED7AA] dark:border-[#6B3E21] rounded-xl px-3 py-2 mt-2">
                  Fallback notice: {syncResult.error}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Directly Readable PCM Subject Mastery Overview */}
        <div className="mt-7 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="p-5 bg-[#FFFBF7] dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl space-y-2">
            <p className="text-xs font-bold tracking-wide uppercase text-[#C2410C] dark:text-[#FB923C]">
              Physics Strategy
            </p>
            <h3 className="font-display text-base font-bold text-[#1C1917] dark:text-[#F5F0EB]">
              Free-Body &amp; Conservation First
            </h3>
            <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
              Before memorizing edge-case formulas, isolate conservative forces, Gaussian symmetry, and
              Kirchhoff loops. Pair Modern Physics and Electrostatics notes with 2024–2026 numerical
              PYQs to lock in 80+ accuracy in 55 minutes.
            </p>
          </div>
          <div className="p-5 bg-[#FFFBF7] dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl space-y-2">
            <p className="text-xs font-bold tracking-wide uppercase text-[#C2410C] dark:text-[#FB923C]">
              Chemistry Strategy
            </p>
            <h3 className="font-display text-base font-bold text-[#1C1917] dark:text-[#F5F0EB]">
              NCERT Tables &amp; Electron Flow
            </h3>
            <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
              Anchor Inorganic Chemistry directly to NCERT color, magnetic moment, and hybridization
              tables. For Organic, trace nucleophile vs base competition and carbocation stability to
              complete all 25 Chemistry questions inside 45 minutes.
            </p>
          </div>
          <div className="p-5 bg-[#FFFBF7] dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl space-y-2">
            <p className="text-xs font-bold tracking-wide uppercase text-[#C2410C] dark:text-[#FB923C]">
              Mathematics Strategy
            </p>
            <h3 className="font-display text-base font-bold text-[#1C1917] dark:text-[#F5F0EB]">
              Symmetry, Vectors &amp; Question Triage
            </h3>
            <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
              Target Matrices, Determinants, Vector 3D shortest distance, and Definite Integral King’s
              Property in Round 1. Skip heavy coordinate algebra traps early and return with your
              45-minute Chemistry time buffer.
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Filter study guides"
          className="mt-7 flex flex-wrap items-center gap-1.5 p-1 bg-[#FFF7ED] dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-xl w-fit"
        >
          {BLOG_CATEGORIES.map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleCategoryChange(category)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#EA580C] text-white shadow-xs'
                    : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="mt-7 grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredPosts.map((post) => (
            <article
              key={post.id}
              role="button"
              tabIndex={0}
              onClick={() => handleOpenPost(post)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleOpenPost(post);
                }
              }}
              className="group p-7 bg-[#FFFBF7] dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl flex flex-col justify-between hover:bg-white dark:hover:bg-[#261F1B] hover:border-[#EA580C] hover:shadow-md active:scale-[0.995] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] dark:text-[#B8ACA3]">
                  <span className="font-semibold text-[#C2410C] dark:text-[#FB923C]">{post.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{post.publishedDate}</span>
                  <span aria-hidden="true">·</span>
                  <span>{post.readTime}</span>
                </div>

                <h3 className="mt-3 font-display text-xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB] group-hover:text-[#EA580C] dark:group-hover:text-[#FB923C] transition-colors">
                  {post.title}
                </h3>

                <p className="mt-2.5 text-sm text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                  {post.excerpt}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-[#FED7AA] dark:border-[#352C26] flex items-center justify-between gap-4">
                <span className="text-xs text-[#57534E] dark:text-[#B8ACA3]">{post.author}</span>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] group-hover:text-[#EA580C] group-hover:underline whitespace-nowrap shrink-0">
                  Read Study Guide
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>

      {selectedPost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="study-article-title"
          className="fixed inset-0 z-50 bg-[#1C1917]/65 backdrop-blur-[2px] flex items-center justify-center p-4 lg:p-8"
          onClick={handleClosePost}
        >
          <article
            className="bg-[#FFFBF7] dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-7 lg:p-10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-6 pb-5 border-b border-[#FED7AA] dark:border-[#352C26]">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] dark:text-[#B8ACA3]">
                  <span className="font-semibold text-[#C2410C] dark:text-[#FB923C]">{selectedPost.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedPost.publishedDate}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedPost.readTime}</span>
                </div>
                <h3
                  id="study-article-title"
                  className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB]"
                >
                  {selectedPost.title}
                </h3>
                <p className="mt-2 text-xs text-[#57534E] dark:text-[#B8ACA3]">
                  By {selectedPost.author}
                </p>
              </div>

              <button
                type="button"
                aria-label="Close study guide"
                onClick={handleClosePost}
                className="p-2 text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB] bg-white dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] hover:border-[#EA580C] rounded-xl cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-6 space-y-4">
              {selectedPost.paragraphs.map((paragraph, i) => (
                <p key={i} className="text-[15px] text-[#1C1917]/90 dark:text-[#E7E5E4] leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
