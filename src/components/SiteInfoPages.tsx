import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Mail,
  Send,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { trackGa4Event } from '../services/ga4';
import { apiUrl } from '../utils/apiUrl';

export const CONTACT_EMAIL = 'webpro.devolopers@gmail.com';

export type InfoPageId = 'about' | 'editorial' | 'contact' | 'privacy' | 'terms' | 'disclaimer';

interface InfoSubNavProps {
  activePage: InfoPageId;
  onNavigateHome: (sectionId?: string) => void;
  onNavigateAbout: () => void;
  onNavigateEditorial?: () => void;
  onNavigateContact: () => void;
  onNavigatePrivacy: () => void;
  onNavigateTerms?: () => void;
  onNavigateDisclaimer?: () => void;
}

function InfoPageHeaderBar({
  activePage,
  onNavigateHome,
  onNavigateAbout,
  onNavigateEditorial,
  onNavigateContact,
  onNavigatePrivacy,
  onNavigateTerms,
  onNavigateDisclaimer,
}: InfoSubNavProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E7E5E4] dark:border-[#352C26]">
      <button
        type="button"
        onClick={() => onNavigateHome('library')}
        className="inline-flex items-center gap-2 min-h-[44px] px-3 py-2 -ml-3 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:text-[#EA580C] hover:underline cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to Study Library
      </button>

      <nav aria-label="Information and policy pages" className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-medium">
        <a
          href="/about"
          onClick={(e) => {
            e.preventDefault();
            onNavigateAbout();
          }}
          aria-current={activePage === 'about' ? 'page' : undefined}
          className={`py-2 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 ${
            activePage === 'about'
              ? 'font-semibold text-[#C2410C] dark:text-[#FB923C] underline'
              : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#EA580C] dark:hover:text-[#FB923C]'
          }`}
        >
          About
        </a>
        {onNavigateEditorial && (
          <a
            href="/editorial-policy"
            onClick={(e) => {
              e.preventDefault();
              onNavigateEditorial();
            }}
            aria-current={activePage === 'editorial' ? 'page' : undefined}
            className={`py-2 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 ${
              activePage === 'editorial'
                ? 'font-semibold text-[#C2410C] dark:text-[#FB923C] underline'
                : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#EA580C] dark:hover:text-[#FB923C]'
            }`}
          >
            Editorial Policy
          </a>
        )}
        <a
          href="/contact"
          onClick={(e) => {
            e.preventDefault();
            onNavigateContact();
          }}
          aria-current={activePage === 'contact' ? 'page' : undefined}
          className={`py-2 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 ${
            activePage === 'contact'
              ? 'font-semibold text-[#C2410C] dark:text-[#FB923C] underline'
              : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#EA580C] dark:hover:text-[#FB923C]'
          }`}
        >
          Contact
        </a>
        <a
          href="/privacy-policy"
          onClick={(e) => {
            e.preventDefault();
            onNavigatePrivacy();
          }}
          aria-current={activePage === 'privacy' ? 'page' : undefined}
          className={`py-2 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 ${
            activePage === 'privacy'
              ? 'font-semibold text-[#C2410C] dark:text-[#FB923C] underline'
              : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#EA580C] dark:hover:text-[#FB923C]'
          }`}
        >
          Privacy Policy
        </a>
        {onNavigateTerms && (
          <a
            href="/terms"
            onClick={(e) => {
              e.preventDefault();
              onNavigateTerms();
            }}
            aria-current={activePage === 'terms' ? 'page' : undefined}
            className={`py-2 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 ${
              activePage === 'terms'
                ? 'font-semibold text-[#C2410C] dark:text-[#FB923C] underline'
                : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#EA580C] dark:hover:text-[#FB923C]'
            }`}
          >
            Terms
          </a>
        )}
        {onNavigateDisclaimer && (
          <a
            href="/disclaimer"
            onClick={(e) => {
              e.preventDefault();
              onNavigateDisclaimer();
            }}
            aria-current={activePage === 'disclaimer' ? 'page' : undefined}
            className={`py-2 underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 ${
              activePage === 'disclaimer'
                ? 'font-semibold text-[#C2410C] dark:text-[#FB923C] underline'
                : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#EA580C] dark:hover:text-[#FB923C]'
            }`}
          >
            Disclaimer &amp; DMCA
          </a>
        )}
      </nav>
    </div>
  );
}

interface AboutPageProps {
  onNavigateHome: (sectionId?: string) => void;
  onNavigateAbout: () => void;
  onNavigateEditorial?: () => void;
  onNavigateContact: () => void;
  onNavigatePrivacy: () => void;
  onNavigateTerms?: () => void;
  onNavigateDisclaimer?: () => void;
  onNavigateElectrostatics: () => void;
}

const ABOUT_PILLARS = [
  {
    number: '01',
    title: 'Curated Physics, Chemistry & Mathematics Archive',
    body: 'Every resource is organized by exam track (JEE Main & JEE Advanced), subject, and format—covering standard textbooks, subject-wise chapter notes, solved 2024–2026 January & April PYQs, sample papers, and high-yield formula sheets.',
  },
  {
    number: '02',
    title: 'Subject-Wise Revision Notes & Interactive Guides',
    body: 'Key chapters such as Electrostatics combine concise concept breakdowns, worked PYQ walkthroughs, and dedicated subject-wise notes cards so students spend time solving rather than hunting across broken links.',
  },
  {
    number: '03',
    title: 'Synced Student Locker Across Devices',
    body: 'Once signed in, aspirants can bookmark important packs and revisit download history from mobile or desktop without losing track of what they have already practiced.',
  },
  {
    number: '04',
    title: 'Student-Driven Material Requests',
    body: 'Missing a specific shift paper, coaching revision booklet, or topic sheet? Students can submit direct requests or email our curation team so the library keeps pace with the latest NTA syllabus.',
  },
];

export function AboutPage({
  onNavigateHome,
  onNavigateAbout,
  onNavigateEditorial,
  onNavigateContact,
  onNavigatePrivacy,
  onNavigateTerms,
  onNavigateDisclaimer,
  onNavigateElectrostatics,
}: AboutPageProps) {
  return (
    <section
      aria-labelledby="about-page-heading"
      className="bg-[#FFFBF7] dark:bg-[#120F0D] py-8 sm:py-12 px-4 sm:px-6 lg:px-10"
    >
      <div className="max-w-5xl mx-auto space-y-10">
        <InfoPageHeaderBar
          activePage="about"
          onNavigateHome={onNavigateHome}
          onNavigateAbout={onNavigateAbout}
          onNavigateEditorial={onNavigateEditorial}
          onNavigateContact={onNavigateContact}
          onNavigatePrivacy={onNavigatePrivacy}
          onNavigateTerms={onNavigateTerms}
          onNavigateDisclaimer={onNavigateDisclaimer}
        />

        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-medium text-[#C2410C] dark:text-[#FB923C]">
            About JEESTUDIO · JEE Main &amp; Advanced Study Library
          </p>
          <h1
            id="about-page-heading"
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB] text-balance"
          >
            Organized JEE books, solved PYQs, and formula sheets in one place
          </h1>
          <p className="text-base text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
            JEESTUDIO was built for Class 11, Class 12, and dropper JEE aspirants who want clean,
            reliably indexed PDF study packs instead of scattered folders and dead mirror links.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-6 border-y border-[#E7E5E4] dark:border-[#352C26]">
          <div>
            <p className="font-display text-2xl font-bold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
              3 Subjects
            </p>
            <p className="mt-1 text-xs text-[#57534E] dark:text-[#B8ACA3]">
              Physics, Chemistry, and Mathematics coverage
            </p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
              2024–2026
            </p>
            <p className="mt-1 text-xs text-[#57534E] dark:text-[#B8ACA3]">
              Solved Jan &amp; Apr JEE Main + Advanced PYQ archives
            </p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
              5 Formats
            </p>
            <p className="mt-1 text-xs text-[#57534E] dark:text-[#B8ACA3]">
              Books, PYQs, Sample Papers, Notes &amp; Formula Cards
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#E7E5E4] dark:divide-[#352C26] border-b border-[#E7E5E4] dark:border-[#352C26]">
          {ABOUT_PILLARS.map((pillar) => (
            <div
              key={pillar.number}
              className="py-6 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-8 items-start"
            >
              <div className="md:col-span-5 flex items-baseline gap-3">
                <span className="font-mono text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] tabular-nums">
                  {pillar.number}.
                </span>
                <h2 className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                  {pillar.title}
                </h2>
              </div>
              <p className="md:col-span-7 text-sm text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                {pillar.body}
              </p>
            </div>
          ))}
        </div>

        <div className="bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-bold text-[#1C1917] dark:text-[#F5F0EB]">
              Ready to jump back into revision?
            </h2>
            <p className="text-sm text-[#57534E] dark:text-[#B8ACA3]">
              Explore the full library, read the Electrostatics guide, or write to us at{' '}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline"
              >
                {CONTACT_EMAIL}
              </a>
              .
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateHome('library')}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Browse Study Library
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onNavigateElectrostatics}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] hover:bg-[#FFEDD5] dark:hover:bg-[#352C26] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Electrostatics Guide
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

interface ContactPageProps {
  onNavigateHome: (sectionId?: string) => void;
  onNavigateAbout: () => void;
  onNavigateEditorial?: () => void;
  onNavigateContact: () => void;
  onNavigatePrivacy: () => void;
  onNavigateTerms?: () => void;
  onNavigateDisclaimer?: () => void;
}

const INQUIRY_TOPICS = [
  'General Support & Account Help',
  'Report Broken Link or PDF Issue',
  'Request JEE Book / PYQ Paper',
  'Copyright / Content Removal',
  'Academic Collaboration',
] as const;

export function ContactPage({
  onNavigateHome,
  onNavigateAbout,
  onNavigateEditorial,
  onNavigateContact,
  onNavigatePrivacy,
  onNavigateTerms,
  onNavigateDisclaimer,
}: ContactPageProps) {
  const { user, studentProfile } = useAuth();

  const [name, setName] = useState(studentProfile?.displayName || user?.displayName || '');
  const [email, setEmail] = useState(studentProfile?.email || user?.email || '');
  const [topic, setTopic] = useState<string>(INQUIRY_TOPICS[0]);
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback: open mail client if clipboard unavailable
      window.location.href = `mailto:${CONTACT_EMAIL}`;
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitted(false);

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2) {
      setFormError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError('Please enter a valid email address so we can reply.');
      return;
    }
    if (cleanMessage.length < 5) {
      setFormError('Please write a brief message (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (user) {
        try {
          const token = await user.getIdToken();
          headers.Authorization = `Bearer ${token}`;
        } catch {
          // Submit unauthenticated contact inquiry cleanly
        }
      }

      const resp = await fetch(apiUrl('/api/students/requests'), {
        method: 'POST',
        headers,
        body: JSON.stringify({
          studentName: cleanName,
          email: cleanEmail,
          materialTitle: `Contact: ${topic}`,
          subject: 'Physics',
          examTrack: 'Both',
          notes: cleanMessage,
        }),
      });

      if (!resp.ok) {
        const data = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || 'Unable to send your message right now.');
      }

      trackGa4Event('contact_submit', { topic });
      setSubmitted(true);
      setMessage('');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : `Unable to submit form. Please email ${CONTACT_EMAIL}.`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="contact-page-heading"
      className="bg-[#FFFBF7] dark:bg-[#120F0D] py-8 sm:py-12 px-4 sm:px-6 lg:px-10"
    >
      <div className="max-w-5xl mx-auto space-y-10">
        <InfoPageHeaderBar
          activePage="contact"
          onNavigateHome={onNavigateHome}
          onNavigateAbout={onNavigateAbout}
          onNavigateEditorial={onNavigateEditorial}
          onNavigateContact={onNavigateContact}
          onNavigatePrivacy={onNavigatePrivacy}
          onNavigateTerms={onNavigateTerms}
          onNavigateDisclaimer={onNavigateDisclaimer}
        />

        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-medium text-[#C2410C] dark:text-[#FB923C]">
            Contact JEESTUDIO · Student &amp; Academic Support
          </p>
          <h1
            id="contact-page-heading"
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB] text-balance"
          >
            Questions, PDF feedback, or support
          </h1>
          <p className="text-base text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
            Reach our team directly by email or submit a quick note below for missing JEE papers,
            account questions, or content removal requests.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-6 space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                  Direct Support Email
                </p>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="block font-mono text-sm sm:text-base font-semibold text-[#1C1917] dark:text-[#F5F0EB] hover:text-[#EA580C] dark:hover:text-[#FB923C] break-all transition-colors"
                >
                  {CONTACT_EMAIL}
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('JEESTUDIO Support Inquiry')}`}
                  className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  Email Us Directly
                </a>

                <button
                  type="button"
                  onClick={() => void handleCopyEmail()}
                  className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] hover:bg-[#FFEDD5] dark:hover:bg-[#352C26] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Email Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      Copy Address
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-4 pt-2 border-t border-[#E7E5E4] dark:border-[#352C26] text-sm">
              <div>
                <h2 className="font-display font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                  Typical response time
                </h2>
                <p className="mt-1 text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                  Messages sent to {CONTACT_EMAIL} are reviewed daily and typically answered within
                  24–48 hours.
                </p>
              </div>

              <div>
                <h2 className="font-display font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                  When writing about a PDF
                </h2>
                <p className="mt-1 text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                  Please include the material title or page URL so our team can verify and update the
                  document quickly.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-2xl p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-[#1C1917] dark:text-[#F5F0EB]">
              Send a message
            </h2>
            <p className="mt-1 text-xs text-[#57534E] dark:text-[#B8ACA3]">
              Your inquiry is logged for our team and routed to {CONTACT_EMAIL}.
            </p>

            {formError && (
              <div
                role="alert"
                className="mt-4 p-3.5 text-xs font-medium text-red-800 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl"
              >
                {formError}
              </div>
            )}

            {submitted && (
              <div
                role="status"
                className="mt-4 p-4 bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FDBA74] dark:border-[#6B3E21] rounded-xl space-y-1.5"
              >
                <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] inline-flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Message received by JEESTUDIO
                </p>
                <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">
                  Thank you for reaching out. For urgent follow-ups, you can also email{' '}
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="font-semibold text-[#C2410C] dark:text-[#FB923C] underline"
                  >
                    {CONTACT_EMAIL}
                  </a>
                  .
                </p>
              </div>
            )}

            <form onSubmit={handleContactSubmit} noValidate className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
                  >
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#FFFBF7] dark:bg-[#241E1A] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#78716C] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
                  >
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#FFFBF7] dark:bg-[#241E1A] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#78716C] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-topic"
                  className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
                >
                  Topic
                </label>
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#FFFBF7] dark:bg-[#241E1A] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                >
                  {INQUIRY_TOPICS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share details about your question, missing JEE material, or feedback..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] dark:bg-[#241E1A] border border-[#E7E5E4] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#78716C] focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl transition-colors disabled:opacity-60 cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                {submitting ? 'Sending Message...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

interface PrivacyPolicyPageProps {
  onNavigateHome: (sectionId?: string) => void;
  onNavigateAbout: () => void;
  onNavigateEditorial?: () => void;
  onNavigateContact: () => void;
  onNavigatePrivacy: () => void;
  onNavigateTerms?: () => void;
  onNavigateDisclaimer?: () => void;
}

const PRIVACY_SECTIONS = [
  {
    number: '01',
    title: 'Information We Collect',
    paragraphs: [
      'When you create or complete a JEESTUDIO student account, we collect the details you provide: your name, email address, mobile number, academic class/batch (11th, 12th, or 12th +), and optional city.',
      'If you sign in with Google, we receive your verified display name, email address, and profile avatar URL from Google Authentication. We also record your saved bookmarks, PDF download history, and any material requests or contact messages you submit.',
    ],
  },
  {
    number: '02',
    title: 'How We Use Student Data',
    paragraphs: [
      'We use your information strictly to authenticate your student account, unlock PDF downloads, sync bookmarks and recent study materials across sessions, respond to material or support requests, and protect the platform against automated scraping or abuse.',
      'JEESTUDIO does not sell, rent, or trade student emails, mobile numbers, or personal study histories to data brokers.',
    ],
  },
  {
    number: '03',
    title: 'Authentication & Security Practices',
    paragraphs: [
      'Google Sign-In is handled over encrypted OAuth 2.0 tokens via Supabase Authentication. For email-based accounts, passwords are hashed using modern cryptographic key derivation and are never stored in plain text or returned in API responses.',
      'Cloud records in Supabase PostgreSQL enforce Row Level Security (RLS) access policies so each signed-in student can access only their own profile, bookmarks, and download history.',
    ],
  },
  {
    number: '04',
    title: 'Local Storage, Preferences & Analytics',
    paragraphs: [
      'We use browser storage and essential cookies to remember your light/dark reading theme preference, active sign-in session state, and pending material redirect after login.',
      'Aggregated traffic and search analytics (such as Google Analytics 4) help us understand which JEE chapters, books, and solved PYQ sets students search for most so we can prioritize missing study resources.',
    ],
  },
  {
    number: '05',
    title: 'Advertising, Third-Party Cookies & Google AdSense',
    paragraphs: [
      'To keep JEESTUDIO study resources, interactive chapter guides, and PDF packs free for students, we may display contextual or personalized advertisements served by Google AdSense and its certified ad partners.',
      'Third-party vendors, including Google, use cookies to serve ads based on a visitor’s prior visits to JEESTUDIO or other educational websites on the internet. Google’s use of advertising cookies enables it and its partners to serve relevant ads to visitors.',
      'Users may opt out of personalized advertising at any time by visiting Google Ads Settings (https://adssettings.google.com) or by visiting www.aboutads.info/choices to manage third-party vendor cookies.',
    ],
  },
  {
    number: '06',
    title: 'External PDF Links & Third-Party Services',
    paragraphs: [
      'Some library entries link to publicly accessible PDF files hosted on external platforms. When you open an external resource, that provider’s own privacy and security policies apply.',
    ],
  },
  {
    number: '07',
    title: 'Data Retention, Access & Deletion Rights',
    paragraphs: [
      'You can remove individual entries from your download history or clear bookmarks directly inside My Account at any time.',
      `If you would like to export, update, or permanently delete your JEESTUDIO student account and associated records, email ${CONTACT_EMAIL} from your registered address.`,
    ],
  },
  {
    number: '08',
    title: 'Policy Updates & Contact',
    paragraphs: [
      'We may revise this Privacy Policy when new study tools, advertising partners, or account capabilities are introduced. Any material updates will be reflected by the revision date shown at the top of this page.',
      `For privacy questions, cookie inquiries, or takedown requests, contact ${CONTACT_EMAIL}.`,
    ],
  },
];

export function PrivacyPolicyPage({
  onNavigateHome,
  onNavigateAbout,
  onNavigateEditorial,
  onNavigateContact,
  onNavigatePrivacy,
  onNavigateTerms,
  onNavigateDisclaimer,
}: PrivacyPolicyPageProps) {
  return (
    <section
      aria-labelledby="privacy-page-heading"
      className="bg-[#FFFBF7] dark:bg-[#120F0D] py-8 sm:py-12 px-4 sm:px-6 lg:px-10"
    >
      <div className="max-w-4xl mx-auto space-y-10">
        <InfoPageHeaderBar
          activePage="privacy"
          onNavigateHome={onNavigateHome}
          onNavigateAbout={onNavigateAbout}
          onNavigateEditorial={onNavigateEditorial}
          onNavigateContact={onNavigateContact}
          onNavigatePrivacy={onNavigatePrivacy}
          onNavigateTerms={onNavigateTerms}
          onNavigateDisclaimer={onNavigateDisclaimer}
        />

        <div className="space-y-3">
          <p className="text-xs font-medium text-[#C2410C] dark:text-[#FB923C]">
            Privacy Policy · Updated December 2026
          </p>
          <h1
            id="privacy-page-heading"
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB] text-balance"
          >
            How JEESTUDIO collects, protects, and uses student information
          </h1>
          <p className="text-base text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
            This policy explains what information is stored when you browse JEE study PDFs, create a
            student account, interact with Google AdSense advertisements, or contact our team.
          </p>
        </div>

        <div className="divide-y divide-[#E7E5E4] dark:divide-[#352C26] border-y border-[#E7E5E4] dark:border-[#352C26]">
          {PRIVACY_SECTIONS.map((sec) => (
            <article key={sec.number} className="py-6 space-y-2.5">
              <h2 className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB] flex items-baseline gap-2.5">
                <span className="font-mono text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] tabular-nums">
                  {sec.number}.
                </span>
                <span>{sec.title}</span>
              </h2>
              <div className="space-y-2.5 pl-0 sm:pl-7 max-w-[70ch]">
                {sec.paragraphs.map((p, idx) => (
                  <p
                    key={idx}
                    className="text-sm text-[#57534E] dark:text-[#B8ACA3] leading-relaxed"
                  >
                    {p}
                  </p>
                ))}
              </div>
            </article>
          ))}
        </div>

        <div className="bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#1C1917] dark:text-[#F5F0EB]">
              Need help with your account data?
            </h2>
            <p className="mt-1 text-xs text-[#57534E] dark:text-[#B8ACA3]">
              Write directly to{' '}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline"
              >
                {CONTACT_EMAIL}
              </a>{' '}
              or open our Contact page.
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateContact}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Go to Contact Page
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}

interface SharedPolicyPageProps {
  onNavigateHome: (sectionId?: string) => void;
  onNavigateAbout: () => void;
  onNavigateEditorial: () => void;
  onNavigateContact: () => void;
  onNavigatePrivacy: () => void;
  onNavigateTerms: () => void;
  onNavigateDisclaimer: () => void;
}

const EDITORIAL_SECTIONS = [
  {
    number: '01',
    title: 'NTA 2026 Syllabus Alignment & Topic Filtering',
    paragraphs: [
      'Every study guide, formula sheet, and chapter note published on JEESTUDIO is audited against the latest NTA JEE Main and JEE Advanced information bulletins. Deleted subtopics are explicitly flagged or removed so aspirants do not spend limited preparation hours on non-tested material.',
      'For multi-concept reference workbooks, our editorial team pairs each resource with topic-level summaries, key derivations, and practical exam-hall checkpoints.',
    ],
  },
  {
    number: '02',
    title: 'Previous Year Paper (PYQ) Verification Process',
    paragraphs: [
      'All 2024, 2025, and 2026 January and April shift PYQ entries are ordered chronologically by year, session (January before April), and shift so students can track difficulty shifts accurately.',
      'Numerical answers and final options are cross-checked against official NTA final answer keys and IIT organizing-institute releases before publication. When official bonus questions or dropped keys are announced, annotations are updated in the catalog notes.',
    ],
  },
  {
    number: '03',
    title: 'Original Explanations, Formula Sheets & Study Methodology',
    paragraphs: [
      'Beyond downloadable PDF packs, JEESTUDIO publishes original instructional explanations, error-prevention checklists, and chapter weightage breakdowns written by Physics, Chemistry, and Mathematics mentors.',
      'Each study pack page displays syllabus context, core formulas, sample solved problems, and practical study recommendations directly on the page before download.',
    ],
  },
  {
    number: '04',
    title: 'Corrections, Student Feedback & Periodic Audits',
    paragraphs: [
      'We welcome errata reports from students, teachers, and coaching mentors. If you spot a typographical error in a derivation, unit conversion, or shift label, report it via our Contact page or email our editorial desk.',
      `Verified corrections are prioritized within 48 hours. Reach the JEESTUDIO Editorial Desk anytime at ${CONTACT_EMAIL}.`,
    ],
  },
];

export function EditorialPolicyPage(props: SharedPolicyPageProps) {
  return (
    <section
      aria-labelledby="editorial-page-heading"
      className="bg-[#FFFBF7] dark:bg-[#120F0D] py-8 sm:py-12 px-4 sm:px-6 lg:px-10"
    >
      <div className="max-w-4xl mx-auto space-y-10">
        <InfoPageHeaderBar activePage="editorial" {...props} />

        <div className="space-y-3">
          <p className="text-xs font-medium text-[#C2410C] dark:text-[#FB923C]">
            Editorial Policy · Academic Curation &amp; Accuracy Standards
          </p>
          <h1
            id="editorial-page-heading"
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB] text-balance"
          >
            How JEESTUDIO authors, verifies, and maintains JEE study content
          </h1>
          <p className="text-base text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
            Our editorial workflow ensures every chapter note, formula card, and PYQ archive reflects
            current NTA exam patterns and verified conceptual solutions.
          </p>
        </div>

        <div className="divide-y divide-[#E7E5E4] dark:divide-[#352C26] border-y border-[#E7E5E4] dark:border-[#352C26]">
          {EDITORIAL_SECTIONS.map((sec) => (
            <article key={sec.number} className="py-6 space-y-2.5">
              <h2 className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB] flex items-baseline gap-2.5">
                <span className="font-mono text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] tabular-nums">
                  {sec.number}.
                </span>
                <span>{sec.title}</span>
              </h2>
              <div className="space-y-2.5 pl-0 sm:pl-7 max-w-[70ch]">
                {sec.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-sm text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                    {p}
                  </p>
                ))}
              </div>
            </article>
          ))}
        </div>

        <div className="bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#1C1917] dark:text-[#F5F0EB]">
              Spot an errata or want to request a chapter note?
            </h2>
            <p className="mt-1 text-xs text-[#57534E] dark:text-[#B8ACA3]">
              Send syllabus updates or correction notes directly to {CONTACT_EMAIL}.
            </p>
          </div>
          <button
            type="button"
            onClick={props.onNavigateContact}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Contact Editorial Team
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}

const TERMS_SECTIONS = [
  {
    number: '01',
    title: 'Acceptance of Terms',
    paragraphs: [
      'By accessing or using JEESTUDIO, browsing study guides, or creating a student account, you agree to comply with these Terms & Conditions and all applicable laws and regulations.',
      'If you do not agree with any part of these terms, please discontinue use of the website.',
    ],
  },
  {
    number: '02',
    title: 'Permitted Personal & Educational Use',
    paragraphs: [
      'All interactive study guides, formula summaries, notes, and downloadable PDF materials on JEESTUDIO are provided strictly for personal, non-commercial exam preparation by students and educators.',
      'You may not bulk-scrape, mirror, resell, repackage, or commercially redistribute JEESTUDIO PDFs, metadata, or site content without prior written consent.',
    ],
  },
  {
    number: '03',
    title: 'Student Accounts & Acceptable Conduct',
    paragraphs: [
      'When creating an account, you agree to provide accurate registration details and keep your sign-in credentials secure. Automated bot traffic, abusive request submissions, or attempts to bypass download protections are prohibited.',
      'We reserve the right to suspend accounts engaged in automated scraping, spam submissions, or unauthorized redistribution.',
    ],
  },
  {
    number: '04',
    title: 'Third-Party Links & External PDF Hosts',
    paragraphs: [
      'JEESTUDIO indexes both locally hosted study summaries and publicly linked third-party PDF resources. We do not control the availability, uptime, or privacy policies of external hosting providers.',
    ],
  },
  {
    number: '05',
    title: 'Limitation of Liability & Updates',
    paragraphs: [
      'All study content is provided on an "as-is" and "as-available" basis for educational practice. JEESTUDIO is not liable for exam outcomes, temporary service interruptions, or typographical variations.',
      `We may update these Terms periodically. Questions regarding permitted use can be directed to ${CONTACT_EMAIL}.`,
    ],
  },
];

export function TermsPage(props: SharedPolicyPageProps) {
  return (
    <section
      aria-labelledby="terms-page-heading"
      className="bg-[#FFFBF7] dark:bg-[#120F0D] py-8 sm:py-12 px-4 sm:px-6 lg:px-10"
    >
      <div className="max-w-4xl mx-auto space-y-10">
        <InfoPageHeaderBar activePage="terms" {...props} />

        <div className="space-y-3">
          <p className="text-xs font-medium text-[#C2410C] dark:text-[#FB923C]">
            Terms &amp; Conditions · Effective December 2026
          </p>
          <h1
            id="terms-page-heading"
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB] text-balance"
          >
            Terms and Conditions of Educational Use
          </h1>
          <p className="text-base text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
            These terms outline responsible student access, intellectual property respect, and service
            guidelines for JEESTUDIO.
          </p>
        </div>

        <div className="divide-y divide-[#E7E5E4] dark:divide-[#352C26] border-y border-[#E7E5E4] dark:border-[#352C26]">
          {TERMS_SECTIONS.map((sec) => (
            <article key={sec.number} className="py-6 space-y-2.5">
              <h2 className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB] flex items-baseline gap-2.5">
                <span className="font-mono text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] tabular-nums">
                  {sec.number}.
                </span>
                <span>{sec.title}</span>
              </h2>
              <div className="space-y-2.5 pl-0 sm:pl-7 max-w-[70ch]">
                {sec.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-sm text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                    {p}
                  </p>
                ))}
              </div>
            </article>
          ))}
        </div>

        <div className="bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#1C1917] dark:text-[#F5F0EB]">
              Questions about licensing or educational access?
            </h2>
            <p className="mt-1 text-xs text-[#57534E] dark:text-[#B8ACA3]">
              Review our Disclaimer &amp; DMCA policy or reach our team at {CONTACT_EMAIL}.
            </p>
          </div>
          <button
            type="button"
            onClick={props.onNavigateDisclaimer}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            View Disclaimer &amp; DMCA
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}

const DISCLAIMER_SECTIONS = [
  {
    number: '01',
    title: 'Independent Educational Platform (No Official Affiliation)',
    paragraphs: [
      'JEESTUDIO is an independent student study resource portal. We are not affiliated with, endorsed by, sponsored by, or officially connected to the National Testing Agency (NTA), the Joint Entrance Examination (JEE) Apex Board, the Indian Institutes of Technology (IITs), NITs, or any government examination authority.',
      'All exam names, syllabus references, and textbook titles mentioned on this site belong to their respective owners and are referenced strictly for academic identification and study guidance.',
    ],
  },
  {
    number: '02',
    title: 'Academic Accuracy & Official Notification Verification',
    paragraphs: [
      'While our academic desk carefully reviews formulas, solved derivations, and 2024–2026 shift PYQs against released keys, aspirants should always verify official exam dates, eligibility rules, and final scorecards directly on official NTA (jeemain.nta.nic.in) and JEE Advanced (jeeadv.ac.in) portals.',
    ],
  },
  {
    number: '03',
    title: 'Copyright & DMCA Content Removal Procedure',
    paragraphs: [
      'JEESTUDIO respects the intellectual property rights of authors, publishers, and coaching institutes. Many entries provide original study summaries or point to publicly accessible academic links.',
      `If you are a copyright owner or authorized representative and believe any document or external link indexed on JEESTUDIO infringes your copyright, please email ${CONTACT_EMAIL} with the subject line "DMCA Takedown Request", including the exact URL on JEESTUDIO, identification of the copyrighted work, and proof of ownership or authorization.`,
      'Upon verification, our team removes or disables access to the reported resource promptly—typically within 24 to 48 hours.',
    ],
  },
];

export function DisclaimerPage(props: SharedPolicyPageProps) {
  return (
    <section
      aria-labelledby="disclaimer-page-heading"
      className="bg-[#FFFBF7] dark:bg-[#120F0D] py-8 sm:py-12 px-4 sm:px-6 lg:px-10"
    >
      <div className="max-w-4xl mx-auto space-y-10">
        <InfoPageHeaderBar activePage="disclaimer" {...props} />

        <div className="space-y-3">
          <p className="text-xs font-medium text-[#C2410C] dark:text-[#FB923C]">
            Disclaimer &amp; DMCA Policy · Independent Educational Notice
          </p>
          <h1
            id="disclaimer-page-heading"
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB] text-balance"
          >
            Educational Disclaimer, Non-Affiliation &amp; DMCA Removal Notice
          </h1>
          <p className="text-base text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
            Clear disclosure regarding examination non-affiliation, study material verification, and
            rapid copyright/DMCA takedown handling.
          </p>
        </div>

        <div className="divide-y divide-[#E7E5E4] dark:divide-[#352C26] border-y border-[#E7E5E4] dark:border-[#352C26]">
          {DISCLAIMER_SECTIONS.map((sec) => (
            <article key={sec.number} className="py-6 space-y-2.5">
              <h2 className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB] flex items-baseline gap-2.5">
                <span className="font-mono text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] tabular-nums">
                  {sec.number}.
                </span>
                <span>{sec.title}</span>
              </h2>
              <div className="space-y-2.5 pl-0 sm:pl-7 max-w-[70ch]">
                {sec.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-sm text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                    {p}
                  </p>
                ))}
              </div>
            </article>
          ))}
        </div>

        <div className="bg-white dark:bg-[#1C1714] border border-[#E7E5E4] dark:border-[#352C26] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#1C1917] dark:text-[#F5F0EB]">
              Submit a Copyright / DMCA or Content Inquiry
            </h2>
            <p className="mt-1 text-xs text-[#57534E] dark:text-[#B8ACA3]">
              Write directly to{' '}
              <a
                href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('DMCA / Copyright Inquiry')}`}
                className="font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline"
              >
                {CONTACT_EMAIL}
              </a>{' '}
              or use our Contact form.
            </p>
          </div>
          <button
            type="button"
            onClick={props.onNavigateContact}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Contact Form
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
