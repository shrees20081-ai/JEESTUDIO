import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Loader2,
  RefreshCw,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { apiUrl, getConfiguredApiBaseUrl, isBlogspotRuntimeHost, normalizeApiBaseUrl } from '../utils/apiUrl';
import { buildBloggerAdSensePages } from '../utils/bloggerAdSensePages';
import { buildBloggerThemeXml } from '../utils/blogspotThemeXml';

interface HealthPayload {
  ok?: boolean;
  mode?: string;
  serverOrigin?: string;
  builtAssetsReady?: boolean;
  scriptCount?: number;
  styleCount?: number;
  supabaseConfigured?: boolean;
}

interface AdminBlogspotDeployPanelProps {
  onStatusNotice?: (message: string) => void;
}

export function AdminBlogspotDeployPanel({ onStatusNotice }: AdminBlogspotDeployPanelProps) {
  const runtimeDetectedOrigin = useMemo(() => {
    const configured = getConfiguredApiBaseUrl();
    if (configured) return configured;
    if (typeof window !== 'undefined' && !isBlogspotRuntimeHost()) {
      return window.location.origin;
    }
    return '';
  }, []);

  const [backendOriginInput, setBackendOriginInput] = useState(
    () => runtimeDetectedOrigin || 'https://jeestudio-backend.onrender.com',
  );
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [embedScriptReady, setEmbedScriptReady] = useState<boolean | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copyingXml, setCopyingXml] = useState(false);
  const [blogspotOriginInput, setBlogspotOriginInput] = useState('https://jeestudios.blogspot.com');

  const normalizedTargetOrigin = useMemo(() => {
    const clean = normalizeApiBaseUrl(backendOriginInput);
    return clean || runtimeDetectedOrigin || 'https://jeestudio-backend.onrender.com';
  }, [backendOriginInput, runtimeDetectedOrigin]);

  const normalizedBlogspotOrigin = useMemo(() => {
    const clean = normalizeApiBaseUrl(blogspotOriginInput);
    return clean || 'https://jeestudios.blogspot.com';
  }, [blogspotOriginInput]);

  const liveSitemapUrl = `${normalizedTargetOrigin}/sitemap.xml`;
  const liveRobotsUrl = `${normalizedTargetOrigin}/robots.txt`;
  const blogspotSitemapUrl = `${normalizedBlogspotOrigin}/sitemap.xml`;
  const blogspotPagesSitemapUrl = `${normalizedBlogspotOrigin}/sitemap-pages.xml`;
  const bloggerImportXmlUrl = `${normalizedTargetOrigin}/blogger-seo-import.xml?origin=${encodeURIComponent(normalizedBlogspotOrigin)}`;
  const bloggerCustomRobotsTxt = useMemo(
    () =>
      [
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
        `Sitemap: ${normalizedBlogspotOrigin}/sitemap.xml`,
        `Sitemap: ${normalizedBlogspotOrigin}/sitemap-pages.xml`,
      ].join('\n'),
    [normalizedBlogspotOrigin],
  );

  const embedTag = `<script crossorigin='anonymous' defer='defer' src='${normalizedTargetOrigin}/blogspot-embed.js'></script>`;
  const generatedThemeXml = useMemo(
    () => buildBloggerThemeXml(normalizedTargetOrigin),
    [normalizedTargetOrigin],
  );

  const runHealthCheck = useCallback(
    async (originToTest: string) => {
      const clean = normalizeApiBaseUrl(originToTest);
      if (!clean) {
        setCheckError('Enter a valid https:// backend URL (for example, your Render service URL).');
        setHealth(null);
        setEmbedScriptReady(null);
        return;
      }

      setChecking(true);
      setCheckError(null);
      try {
        const [healthResp, embedResp] = await Promise.all([
          fetch(`${clean}/api/health`),
          fetch(`${clean}/blogspot-embed.js`),
        ]);
        const healthData = (await healthResp.json().catch(() => ({}))) as HealthPayload;
        if (!healthResp.ok || !healthData.ok) {
          throw new Error(`Backend responded with HTTP ${healthResp.status} on /api/health.`);
        }
        const embedText = embedResp.ok ? await embedResp.text() : '';
        const hasScriptUrls = /scriptUrls\s*=\s*\[\s*"[^"]+"/.test(embedText);
        const hasAssets =
          embedResp.ok &&
          embedText.includes('__JEESTUDIO_API_BASE__') &&
          (Boolean(healthData.builtAssetsReady) || hasScriptUrls);

        setHealth(healthData);
        setEmbedScriptReady(hasAssets);
      } catch (err) {
        setHealth(null);
        setEmbedScriptReady(false);
        setCheckError(
          err instanceof Error
            ? `Could not reach ${clean}: ${err.message}`
            : `Unable to verify ${clean}.`,
        );
      } finally {
        setChecking(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (runtimeDetectedOrigin) {
      void runHealthCheck(runtimeDetectedOrigin);
    }
  }, [runtimeDetectedOrigin, runHealthCheck]);

  const copyText = async (
    text: string,
    type: string,
    notice: string,
  ) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(type);
      onStatusNotice?.(notice);
      window.setTimeout(() => setCopiedKey((prev) => (prev === type ? null : prev)), 2500);
    } catch {
      setCheckError('Clipboard permission blocked by browser. Use the download button instead.');
    }
  };

  const handleCopyThemeXml = async () => {
    setCopyingXml(true);
    setCheckError(null);
    try {
      await copyText(
        generatedThemeXml,
        'xml',
        'Copied valid Blogger Theme XML (starts with <?xml version="1.0"?>) to clipboard.',
      );
    } catch (err) {
      setCheckError(err instanceof Error ? err.message : 'Unable to generate Blogger Theme XML.');
    } finally {
      setCopyingXml(false);
    }
  };

  const handleDownloadThemeXml = () => {
    setCheckError(null);
    const blob = new Blob([generatedThemeXml], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'jeestudios-blogspot-theme.xml';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 2500);
    onStatusNotice?.('Downloaded valid jeestudios-blogspot-theme.xml for Blogger Theme Restore / Edit HTML.');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Backend URL & Live Verification */}
        <div className="lg:col-span-5 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="border-b border-[#E7E5E4] dark:border-[#352C26] pb-4 space-y-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
              <Server className="w-3.5 h-3.5" aria-hidden="true" />
              Backend Origin (Render / Cloud Run)
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#1C1917] dark:text-[#F5F0EB]">
              Connect Blogspot to Backend
            </h2>
            <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
              Blogspot loads the full interactive JEESTUDIO app dynamically from{' '}
              <span className="font-mono text-[#C2410C] dark:text-[#FB923C]">/blogspot-embed.js</span>.
              Once your backend (Render or Cloud Run) deploys new code, Blogspot picks up updates automatically.
            </p>
          </div>

          <div className="space-y-3">
            <label
              htmlFor="blogspot-backend-origin"
              className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB]"
            >
              Active Backend URL
            </label>
            <input
              id="blogspot-backend-origin"
              type="url"
              value={backendOriginInput}
              onChange={(e) => setBackendOriginInput(e.target.value)}
              placeholder="https://jeestudio-backend.onrender.com"
              className="w-full min-h-[42px] px-3.5 py-2 font-mono text-xs bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FDBA74] dark:border-[#4A3325] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
            />

            <div className="flex flex-wrap gap-2">
              {runtimeDetectedOrigin && (
                <button
                  type="button"
                  onClick={() => {
                    setBackendOriginInput(runtimeDetectedOrigin);
                    void runHealthCheck(runtimeDetectedOrigin);
                  }}
                  className="min-h-[34px] px-3 py-1 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] rounded-lg hover:bg-[#FFEDD5] dark:hover:bg-[#352C26] cursor-pointer"
                >
                  Use Current Server
                </button>
              )}
              <button
                type="button"
                onClick={() => setBackendOriginInput('https://jeestudio-backend.onrender.com')}
                className="min-h-[34px] px-3 py-1 text-xs font-semibold text-[#57534E] dark:text-[#B8ACA3] bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-lg hover:text-[#1C1917] dark:hover:text-[#F5F0EB] cursor-pointer"
              >
                Render Default URL
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={checking}
            onClick={() => void runHealthCheck(backendOriginInput)}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-2xl disabled:opacity-60 transition-colors cursor-pointer"
          >
            {checking ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Checking Backend &amp; Embed Bundle...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                Verify Backend &amp; Embed Bundle
              </>
            )}
          </button>

          {checkError && (
            <div
              role="alert"
              className="p-3.5 text-xs font-medium text-red-800 dark:text-red-200 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl flex items-start gap-2 break-words [overflow-wrap:anywhere]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{checkError}</span>
            </div>
          )}

          {health && (
            <div className="p-4 bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] rounded-2xl space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#1C1917] dark:text-[#F5F0EB]">
                  Backend Status
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Online ({health.mode || 'live'})
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#57534E] dark:text-[#B8ACA3]">Built Frontend Bundle</span>
                <span
                  className={`font-semibold ${
                    embedScriptReady
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {embedScriptReady
                    ? `Ready (${health.scriptCount || 1} JS · ${health.styleCount || 1} CSS)`
                    : 'Run npm run build on backend'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#57534E] dark:text-[#B8ACA3]">Blogspot CORS</span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  *.blogspot.com Allowed
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#57534E] dark:text-[#B8ACA3]">Auth &amp; Database</span>
                <span
                  className={`font-semibold ${
                    health.supabaseConfigured
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {health.supabaseConfigured ? 'Supabase Auth + DB' : 'Local SQLite Fallback'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right: Blogger Theme XML, Script Snippet & Render Checklist */}
        <div className="lg:col-span-7 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="border-b border-[#E7E5E4] dark:border-[#352C26] pb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                Blogspot + Render Deployment
              </div>
              <h3 className="mt-1 font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                Deploy Latest Changes to Blogspot &amp; Render
              </h3>
            </div>

            <button
              type="button"
              onClick={handleDownloadThemeXml}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Download Blogger XML
            </button>
          </div>

          {/* Embed Script Tag */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB]">
                Blogspot Embed Loader Tag
              </span>
              <button
                type="button"
                onClick={() =>
                  void copyText(embedTag, 'script', 'Copied Blogspot embed script tag to clipboard.')
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                {copiedKey === 'script' ? 'Copied' : 'Copy Script Tag'}
              </button>
            </div>
            <pre className="p-3.5 rounded-2xl bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] font-mono text-xs text-[#1C1917] dark:text-[#F5F0EB] overflow-x-auto">
              <code>{embedTag}</code>
            </pre>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={copyingXml}
                onClick={() => void handleCopyThemeXml()}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] hover:bg-[#FFEDD5] dark:hover:bg-[#352C26] rounded-xl cursor-pointer disabled:opacity-60"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                {copyingXml
                  ? 'Preparing XML...'
                  : copiedKey === 'xml'
                    ? 'Copied Full XML'
                    : 'Copy Full Blogger Theme XML'}
              </button>
              <a
                href={`${normalizedTargetOrigin}/blogspot-embed.js`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]"
              >
                Inspect /blogspot-embed.js
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Step-by-Step Checklist */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                <Cloud className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                Step 1: Deploy Backend on Render
              </div>
              <ol className="text-xs text-[#57534E] dark:text-[#B8ACA3] space-y-1.5 list-decimal pl-4 leading-relaxed">
                <li>
                  In Render → <strong className="text-[#1C1917] dark:text-[#F5F0EB]">Settings</strong>, set <strong className="text-[#1C1917] dark:text-[#F5F0EB]">Language = Node</strong> (never Go), Build Command <span className="font-mono">npm install --legacy-peer-deps &amp;&amp; npm run build</span>, and Start Command <span className="font-mono">npm start</span> (or deploy using Blueprint <span className="font-mono">render.yaml</span>).
                </li>
                <li>
                  In Render Environment Variables, add <span className="font-mono">SUPABASE_URL</span>, <span className="font-mono">SUPABASE_ANON_KEY</span>, <span className="font-mono">SUPABASE_SERVICE_ROLE_KEY</span>, <span className="font-mono">GEMINI_API_KEY</span> / <span className="font-mono">GEMINI_API_KEYS</span>, plus <span className="font-mono">ADMIN_USERNAME</span> and <span className="font-mono">ADMIN_PASSWORD</span>.
                </li>
              </ol>
            </div>

            <div className="p-4 rounded-2xl bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                <Globe className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                Step 2: Update Blogspot Subdomain
              </div>
              <ol className="text-xs text-[#57534E] dark:text-[#B8ACA3] space-y-1.5 list-decimal pl-4 leading-relaxed">
                <li>If your Blogger theme already points to your Render URL&apos;s <span className="font-mono">/blogspot-embed.js</span>, your Blogspot site updates automatically right after Step 1.</li>
                <li>If connecting a new backend URL, open Blogger → Theme → Edit HTML (or Restore) and paste/upload the downloaded Theme XML above.</li>
              </ol>
            </div>
          </div>

          <div className="p-3.5 bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] rounded-2xl flex items-start gap-2.5 text-xs text-[#57534E] dark:text-[#B8ACA3]">
            <ShieldCheck className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Notice for Google Sign-In on Blogspot: add{' '}
              <span className="font-mono">https://jeestudios.blogspot.com/**</span> and{' '}
              <span className="font-mono">https://jeestudio-backend.onrender.com/**</span> under Supabase Dashboard →
              Authentication → URL Configuration → Redirect URLs, and run{' '}
              <span className="font-mono">supabase/schema.sql</span> once in Supabase SQL Editor. Admin Panel
              sign-in and Gemini AI autofill work immediately via CORS.
            </span>
          </div>
        </div>
      </div>

      {/* Google Search Console & AdSense SEO Kit for jeestudios.blogspot.com */}
      <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="border-b border-[#E7E5E4] dark:border-[#352C26] pb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              Blogspot SEO + Google Search Console + AdSense Kit
            </div>
            <h3 className="mt-1 font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]">
              Rank &amp; Index Your Site as <span className="text-[#EA580C]">jeestudios.blogspot.com</span>
            </h3>
          </div>

          <a
            href={bloggerImportXmlUrl}
            download="jeestudios-blogger-seo-import.xml"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl shadow-xs whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download Blogger SEO Content Pack (.xml)
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="blogspot-public-origin"
                className="block text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB]"
              >
                Your Blogspot SEO Domain
              </label>
              <input
                id="blogspot-public-origin"
                type="url"
                value={blogspotOriginInput}
                onChange={(e) => setBlogspotOriginInput(e.target.value)}
                placeholder="https://jeestudios.blogspot.com"
                className="w-full min-h-[42px] px-3.5 py-2 font-mono text-xs bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FDBA74] dark:border-[#4A3325] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            <div className="space-y-2.5">
              <div className="p-3.5 rounded-2xl bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold tracking-wider uppercase text-[#57534E] dark:text-[#B8ACA3]">
                    Blogspot Posts Sitemap (Submit in Search Console)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        blogspotSitemapUrl,
                        'blogspot-sitemap',
                        'Copied Blogspot Posts Sitemap URL for Google Search Console.',
                      )
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    {copiedKey === 'blogspot-sitemap' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="font-mono text-xs text-[#1C1917] dark:text-[#F5F0EB] break-all">
                  {blogspotSitemapUrl}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold tracking-wider uppercase text-[#57534E] dark:text-[#B8ACA3]">
                    Blogspot Pages Sitemap (Submit in Search Console)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        blogspotPagesSitemapUrl,
                        'blogspot-pages-sitemap',
                        'Copied Blogspot Pages Sitemap URL for Google Search Console.',
                      )
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    {copiedKey === 'blogspot-pages-sitemap' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="font-mono text-xs text-[#1C1917] dark:text-[#F5F0EB] break-all">
                  {blogspotPagesSitemapUrl}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB]">
                  Custom robots.txt for Blogger Settings
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void copyText(
                      bloggerCustomRobotsTxt,
                      'blogspot-robots',
                      'Copied custom Blogger robots.txt (Mediapartners-Google + Blogspot sitemaps).',
                    )
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  {copiedKey === 'blogspot-robots' ? 'Copied' : 'Copy robots.txt'}
                </button>
              </div>
              <pre className="p-2.5 rounded-xl bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] font-mono text-[11px] text-[#57534E] dark:text-[#B8ACA3] overflow-x-auto leading-relaxed">
                <code>{bloggerCustomRobotsTxt}</code>
              </pre>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="p-4 rounded-2xl bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                How to Make <span className="font-mono">jeestudios.blogspot.com</span> Rank &amp; Pass AdSense
              </div>
              <ol className="text-xs text-[#57534E] dark:text-[#B8ACA3] space-y-2 list-decimal pl-4 leading-relaxed">
                <li>
                  Download <strong className="text-[#1C1917] dark:text-[#F5F0EB]">jeestudios-blogger-seo-import.xml</strong> above, then open <strong className="text-[#1C1917] dark:text-[#F5F0EB]">Blogger → Settings → Manage blog → Import content</strong> and upload it. This creates native HTML posts for every JEE book/PYQ/note plus all 6 AdSense policy pages directly on <span className="font-mono">{normalizedBlogspotOrigin}</span>.
                </li>
                <li>
                  In <strong className="text-[#1C1917] dark:text-[#F5F0EB]">Blogger → Settings → Crawlers and indexing</strong>, enable <strong className="text-[#1C1917] dark:text-[#F5F0EB]">Custom robots.txt</strong> and paste the snippet on the left so <span className="font-mono">Mediapartners-Google</span> (AdSense) and <span className="font-mono">Googlebot</span> crawl cleanly.
                </li>
                <li>
                  In <strong className="text-[#1C1917] dark:text-[#F5F0EB]">Google Search Console</strong> for <span className="font-mono">{normalizedBlogspotOrigin}/</span> → <strong className="text-[#1C1917] dark:text-[#F5F0EB]">Indexing → Sitemaps</strong>, submit both <span className="font-mono">sitemap.xml</span> and <span className="font-mono">sitemap-pages.xml</span>.
                </li>
                <li>
                  Keep the updated <span className="font-mono">jeestudios-blogspot-theme.xml</span> installed in Blogger—it already sets homepage Schema.org metadata and <span className="font-mono">?view=</span> canonicals pointing to <span className="font-mono">{normalizedBlogspotOrigin}</span>.
                </li>
              </ol>
            </div>

            <div className="p-4 rounded-2xl bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#E7E5E4] dark:border-[#352C26] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold tracking-wider uppercase text-[#1C1917] dark:text-[#F5F0EB]">
                  Backend XML Sitemap (For Render / Custom Domain)
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        liveSitemapUrl,
                        'sitemap',
                        'Copied backend Sitemap URL to clipboard.',
                      )
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline cursor-pointer"
                  >
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    {copiedKey === 'sitemap' ? 'Copied' : 'Copy'}
                  </button>
                  <a
                    href={liveSitemapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline"
                  >
                    Open
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                  <a
                    href={`${liveSitemapUrl}?download=1`}
                    download="sitemap.xml"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline"
                  >
                    Download
                    <Download className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
              <p className="font-mono text-xs text-[#57534E] dark:text-[#B8ACA3] break-all">
                {liveSitemapUrl}
              </p>
              <a
                href={liveRobotsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline"
              >
                Verify Backend /robots.txt
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Troubleshooting Blogger Import Permission Error + 1-Click Manual Pages */}
        <div className="p-4 rounded-2xl bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#1C1917] dark:text-[#F5F0EB]">
              <AlertCircle className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
              If Blogger shows &ldquo;You are not allowed to import content to this blog&rdquo;
            </div>
          </div>
          <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
            That error happens when Chrome has multiple Google accounts signed in at once (or on a brand-new Blogger blog).
            First, open <strong className="text-[#1C1917] dark:text-[#F5F0EB]">Chrome Incognito</strong>, sign in with <strong className="text-[#1C1917] dark:text-[#F5F0EB]">only</strong> the blog owner Google account, and retry <strong className="text-[#1C1917] dark:text-[#F5F0EB]">Import content</strong>. If Blogger still restricts bulk import on a new blog, create the 6 AdSense pages in 60 seconds using <strong className="text-[#1C1917] dark:text-[#F5F0EB]">Blogger → Pages → + New Page (HTML view)</strong>:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {buildBloggerAdSensePages(normalizedBlogspotOrigin).map((pageItem) => (
              <button
                key={pageItem.id}
                type="button"
                onClick={() =>
                  void copyText(
                    pageItem.html,
                    `manual-${pageItem.id}`,
                    `Copied HTML for "${pageItem.title}" — paste into Blogger → Pages → New Page (HTML view).`,
                  )
                }
                className="flex items-center justify-between gap-2 px-3 py-2 text-left text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] hover:border-[#EA580C] rounded-xl cursor-pointer"
              >
                <span className="truncate">{pageItem.title}</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C2410C] dark:text-[#FB923C] shrink-0">
                  <Copy className="w-3 h-3" aria-hidden="true" />
                  {copiedKey === `manual-${pageItem.id}` ? 'Copied' : 'Copy HTML'}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
