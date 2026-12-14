import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, ExternalLink, RefreshCw, Trash2, X } from 'lucide-react';
import {
  clearGa4EventLog,
  getMeasurementId,
  isLiveExternalGa4Id,
  isValidGa4Id,
  observeWebVitals,
  setMeasurementId,
  subscribeGa4Events,
  trackGa4Event,
} from '../services/ga4';
import { captureSeoAuditSnapshot } from '../services/seoHead';
import { Ga4EventEntry, SeoAuditSnapshot, WebVitalsSnapshot } from '../types';
import { apiUrl, isBlogspotRuntimeHost } from '../utils/apiUrl';

interface SeoAnalyticsInspectorProps {
  open: boolean;
  onClose: () => void;
}

type InspectorTab = 'seo' | 'ga4' | 'vitals';

export function SeoAnalyticsInspector({ open, onClose }: SeoAnalyticsInspectorProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>('seo');
  const [seoSnapshot, setSeoSnapshot] = useState<SeoAuditSnapshot | null>(null);
  const [events, setEvents] = useState<Ga4EventEntry[]>([]);
  const [measurementId, setCurrentMeasurementId] = useState(() => getMeasurementId());
  const [idInput, setIdInput] = useState(() => getMeasurementId());
  const [idMessage, setIdMessage] = useState<string | null>(null);
  const [copiedSitemap, setCopiedSitemap] = useState(false);
  const [vitals, setVitals] = useState<WebVitalsSnapshot>({
    ttfbMs: null,
    domReadyMs: null,
    lcpMs: null,
    clsScore: 0,
  });

  useEffect(() => {
    const unsubEvents = subscribeGa4Events((nextEvents, activeId) => {
      setEvents(nextEvents);
      setCurrentMeasurementId(activeId);
    });
    const unsubVitals = observeWebVitals((nextVitals) => {
      setVitals(nextVitals);
    });
    return () => {
      unsubEvents();
      unsubVitals();
    };
  }, []);

  useEffect(() => {
    if (open) {
      setSeoSnapshot(captureSeoAuditSnapshot());
      trackGa4Event('seo_inspector_open', { tab: activeTab });
    }
  }, [open, activeTab]);

  if (!open) return null;

  const handleSaveMeasurementId = (e: React.FormEvent) => {
    e.preventDefault();
    setIdMessage(null);
    if (!isValidGa4Id(idInput)) {
      setIdMessage('Enter a valid GA4 Measurement ID formatted like G-XXXXXXXXXX.');
      return;
    }
    setMeasurementId(idInput);
    setIdMessage(
      isLiveExternalGa4Id(idInput)
        ? `Live gtag.js script configured for ${idInput.trim().toUpperCase()}.`
        : 'Using built-in dataLayer sandbox ID.',
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspector-title"
      className="fixed inset-0 z-50 bg-[#1C1917]/50 dark:bg-black/70 backdrop-blur-[2px] flex justify-end"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-2xl bg-[#FFFBF7] dark:bg-[#161210] border-l border-[#FED7AA] dark:border-[#352C26] h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#FED7AA] dark:border-[#352C26] bg-[#FFF7ED] dark:bg-[#1C1714] flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
              JEESTUDIO SEO &amp; Analytics
            </p>
            <h2
              id="inspector-title"
              className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]"
            >
              Live SEO, Schema.org &amp; GA4 Inspector
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close inspector"
            onClick={onClose}
            className="p-2 text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB] bg-white dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] hover:border-[#EA580C] rounded-xl cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-[#FED7AA] dark:border-[#352C26] bg-white dark:bg-[#1C1714] flex items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-[#FFF7ED] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-xl">
            {(
              [
                ['seo', 'SEO & Schema'],
                ['ga4', `GA4 Events (${events.length})`],
                ['vitals', 'Web Vitals'],
              ] as const
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                onClick={() => setActiveTab(tabId)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tabId
                    ? 'bg-[#EA580C] text-white shadow-xs'
                    : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSeoSnapshot(captureSeoAuditSnapshot())}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:text-[#EA580C] hover:underline cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Re-scan DOM
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'seo' && seoSnapshot && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-3.5 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-xl">
                  <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">Title Length</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
                    {seoSnapshot.titleLength} chars
                  </p>
                </div>
                <div className="p-3.5 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-xl">
                  <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">Meta Desc</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
                    {seoSnapshot.descriptionLength} chars
                  </p>
                </div>
                <div className="p-3.5 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-xl">
                  <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">H1 / Headings</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
                    {seoSnapshot.h1Count} / {seoSnapshot.headingCount}
                  </p>
                </div>
                <div className="p-3.5 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-xl">
                  <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">Missing Alt</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
                    {seoSnapshot.imagesWithoutAlt} / {seoSnapshot.totalImages}
                  </p>
                </div>
              </div>

              <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl divide-y divide-[#FED7AA] dark:divide-[#352C26] text-xs">
                <div className="p-3.5">
                  <span className="font-semibold text-[#57534E] dark:text-[#B8ACA3]">Document Title: </span>
                  <span className="text-[#1C1917] dark:text-[#F5F0EB]">{seoSnapshot.title}</span>
                </div>
                <div className="p-3.5">
                  <span className="font-semibold text-[#57534E] dark:text-[#B8ACA3]">Meta Description: </span>
                  <span className="text-[#1C1917] dark:text-[#F5F0EB]">{seoSnapshot.description}</span>
                </div>
                <div className="p-3.5">
                  <span className="font-semibold text-[#57534E] dark:text-[#B8ACA3]">Canonical URL: </span>
                  <span className="font-mono text-[#1C1917] dark:text-[#F5F0EB] break-all">
                    {seoSnapshot.canonicalUrl}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="font-semibold text-[#57534E] dark:text-[#B8ACA3]">OpenGraph &amp; Twitter: </span>
                  <span className="text-[#1C1917] dark:text-[#F5F0EB]">
                    {seoSnapshot.ogTitle} · twitter:card={seoSnapshot.twitterCard}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="font-semibold text-[#57534E] dark:text-[#B8ACA3]">Semantic Landmarks: </span>
                  <span className="font-mono text-[#1C1917] dark:text-[#F5F0EB]">
                    {seoSnapshot.landmarks.map((l) => `<${l.tag}>(${l.count})`).join(' · ')}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="font-semibold text-[#57534E] dark:text-[#B8ACA3]">Schema.org Entities: </span>
                  <span className="font-mono text-[#C2410C] dark:text-[#FB923C]">
                    {seoSnapshot.schemaTypes.join(' · ')}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="font-semibold text-[#57534E] dark:text-[#B8ACA3]">GEO / AEO Readiness: </span>
                  <span className="font-mono text-[#1C1917] dark:text-[#F5F0EB]">
                    LearningResources({seoSnapshot.learningResourceCount}) · FAQPage Q&amp;As({seoSnapshot.faqSchemaCount}) · SearchAction({seoSnapshot.hasSearchAction ? 'Active' : 'Missing'}) · llms.txt({seoSnapshot.hasLlmsTxtLink ? 'Linked' : 'Missing'})
                  </span>
                </div>
                <div className="p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#57534E] dark:text-[#B8ACA3]">
                      Google Search Console Sitemap URL:
                    </span>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          const sitemapHref = `${window.location.origin}/sitemap.xml`;
                          void navigator.clipboard.writeText(sitemapHref).then(() => {
                            setCopiedSitemap(true);
                            window.setTimeout(() => setCopiedSitemap(false), 2000);
                          });
                        }}
                        className="inline-flex items-center gap-1 font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline cursor-pointer"
                      >
                        {copiedSitemap ? (
                          <Check className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3 h-3" aria-hidden="true" />
                        )}
                        {copiedSitemap ? 'Copied' : 'Copy URL'}
                      </button>
                      <a
                        href="/sitemap.xml"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline"
                      >
                        Open
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                      <a
                        href={apiUrl(
                          isBlogspotRuntimeHost()
                            ? `/sitemap.xml?origin=${encodeURIComponent(window.location.origin)}&mode=blogspot&download=1`
                            : '/sitemap.xml?download=1',
                        )}
                        download="sitemap.xml"
                        className="inline-flex items-center gap-1 font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline"
                      >
                        Download
                        <Download className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                  <p className="font-mono text-[#1C1917] dark:text-[#F5F0EB] break-all">
                    {typeof window !== 'undefined' ? `${window.location.origin}/sitemap.xml` : '/sitemap.xml'}
                  </p>
                  {isBlogspotRuntimeHost() && (
                    <p className="font-mono text-[#57534E] dark:text-[#B8ACA3] break-all">
                      Pages Sitemap: {window.location.origin}/sitemap-pages.xml
                    </p>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-2">
                  Active JSON-LD Structured Data
                </h3>
                <pre className="p-4 bg-[#1C1917] dark:bg-[#0D0B0A] text-[#FFFBF7] border border-transparent dark:border-[#352C26] rounded-2xl font-mono text-xs overflow-x-auto leading-relaxed max-h-72">
                  {seoSnapshot.rawSchemaJson}
                </pre>
              </div>
            </>
          )}

          {activeTab === 'ga4' && (
            <>
              <form
                onSubmit={handleSaveMeasurementId}
                className="p-4 bg-[#FFF7ED] dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                  <div className="flex-1">
                    <label
                      htmlFor="ga4-id-input"
                      className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
                    >
                      GA4 Measurement ID (injects real gtag.js when live G-ID provided)
                    </label>
                    <input
                      id="ga4-id-input"
                      type="text"
                      value={idInput}
                      onChange={(e) => setIdInput(e.target.value)}
                      placeholder="G-XXXXXXXXXX"
                      className="w-full px-3 py-2 font-mono text-xs bg-white dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl whitespace-nowrap cursor-pointer"
                  >
                    Apply GA4 ID
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs text-[#57534E] dark:text-[#B8ACA3]">
                  <span>
                    Active ID: <strong className="font-mono text-[#1C1917] dark:text-[#F5F0EB]">{measurementId}</strong>{' '}
                    ({isLiveExternalGa4Id(measurementId) ? 'External gtag.js active' : 'Local dataLayer mode'})
                  </span>
                  <button
                    type="button"
                    onClick={clearGa4EventLog}
                    className="inline-flex items-center gap-1 text-xs text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB] cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    Clear Log
                  </button>
                </div>

                {idMessage && (
                  <p className="text-xs font-medium text-[#C2410C] dark:text-[#FB923C]">{idMessage}</p>
                )}
              </form>

              <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl divide-y divide-[#FED7AA] dark:divide-[#352C26]">
                {events.length === 0 ? (
                  <p className="p-6 text-xs text-[#57534E] dark:text-[#B8ACA3]">
                    Interact with navigation, subject filters, My Account, downloads, or the request form to observe live GA4 events.
                  </p>
                ) : (
                  events.map((ev) => (
                    <div key={ev.id} className="p-4 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-mono font-semibold text-[#C2410C] dark:text-[#FB923C]">
                          {ev.eventName}
                        </span>
                        <span className="font-mono text-[#57534E] dark:text-[#B8ACA3] tabular-nums">
                          {ev.timestamp}
                        </span>
                      </div>
                      <pre className="font-mono text-[11px] text-[#57534E] dark:text-[#B8ACA3] overflow-x-auto">
                        {JSON.stringify(ev.params)}
                      </pre>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {activeTab === 'vitals' && (
            <div className="space-y-6">
              <p className="text-sm text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                Real-time browser performance measurements captured from the active document via the PerformanceNavigationTiming and PerformanceObserver APIs.
              </p>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-5 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl">
                  <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">Time to First Byte (TTFB)</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
                    {vitals.ttfbMs !== null ? `${vitals.ttfbMs} ms` : 'Measuring...'}
                  </p>
                </div>

                <div className="p-5 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl">
                  <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">DOM Content Ready</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
                    {vitals.domReadyMs !== null ? `${vitals.domReadyMs} ms` : 'Measuring...'}
                  </p>
                </div>

                <div className="p-5 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl">
                  <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">Largest Contentful Paint (LCP)</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
                    {vitals.lcpMs !== null ? `${vitals.lcpMs} ms` : 'Pending paint'}
                  </p>
                </div>

                <div className="p-5 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl">
                  <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">Cumulative Layout Shift (CLS)</p>
                  <p className="mt-2 font-mono text-2xl font-semibold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
                    {vitals.clsScore.toFixed(3)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
