import { ELECTROSTATICS_ROUTE } from '../data/electrostaticsData';
import { PYQ_SESSION_PAGES, PyqSessionPageConfig } from '../data/pyqSessionPages';
import { isBlogspotRuntimeHost } from '../utils/apiUrl';

interface FooterProps {
  onNavigateHome: (sectionId?: string) => void;
  onNavigateElectrostatics: () => void;
  onOpenPyqSession?: (session: PyqSessionPageConfig) => void;
  onNavigateAbout: () => void;
  onNavigateEditorial: () => void;
  onNavigateContact: () => void;
  onNavigatePrivacy: () => void;
  onNavigateTerms: () => void;
  onNavigateDisclaimer: () => void;
  onNavigateAdmin: () => void;
  onOpenInspector: () => void;
  onOpenAccountOrAuth: () => void;
}

export function Footer({
  onNavigateHome,
  onNavigateElectrostatics,
  onOpenPyqSession,
  onNavigateAbout,
  onNavigateEditorial,
  onNavigateContact,
  onNavigatePrivacy,
  onNavigateTerms,
  onNavigateDisclaimer,
  onNavigateAdmin,
  onOpenInspector,
  onOpenAccountOrAuth,
}: FooterProps) {
  const isBlogspot = isBlogspotRuntimeHost();
  const featuredSessions = PYQ_SESSION_PAGES.slice(0, 3);
  return (
    <footer className="bg-[#FFFBF7] dark:bg-[#120F0D] border-t border-[#FED7AA]/70 dark:border-[#352C26] py-10 pb-24 md:pb-10">
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
            className="font-display text-base font-extrabold tracking-tight text-[#1C1917] dark:text-[#F5F0EB]"
          >
            JEE<span className="text-[#EA580C] dark:text-[#FB923C]">STUDIO</span>
          </a>
          <p className="mt-1.5 text-xs text-[#57534E] dark:text-[#B8ACA3]">
            Independent JEE Main &amp; Advanced Study Library · Books · PYQs · Sample Papers · Notes · Formula Cards
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs text-[#57534E] dark:text-[#B8ACA3]">
          <a
            href="/#library"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome('library');
            }}
            className="hover:text-[#C2410C] dark:hover:text-[#FB923C] transition-colors"
          >
            Explore PDFs
          </a>
          <a
            href={ELECTROSTATICS_ROUTE}
            onClick={(e) => {
              e.preventDefault();
              onNavigateElectrostatics();
            }}
            className="hover:text-[#C2410C] dark:hover:text-[#FB923C] transition-colors"
          >
            Electrostatics Guide
          </a>
          {featuredSessions.map((cfg) => (
            <a
              key={cfg.id}
              href={isBlogspot ? `/?view=${cfg.blogspotView}` : cfg.routePath}
              onClick={(e) => {
                if (onOpenPyqSession) {
                  e.preventDefault();
                  onOpenPyqSession(cfg);
                }
              }}
              className="hover:text-[#C2410C] dark:hover:text-[#FB923C] transition-colors"
            >
              {cfg.shortLabel}
            </a>
          ))}
          <a
            href="/#study-blog"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome('study-blog');
            }}
            className="hover:text-[#C2410C] dark:hover:text-[#FB923C] transition-colors"
          >
            Study Blog
          </a>
          <a
            href="/#faq"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome('faq');
            }}
            className="hover:text-[#C2410C] dark:hover:text-[#FB923C] transition-colors"
          >
            FAQ
          </a>
          <a
            href="/about"
            onClick={(e) => {
              e.preventDefault();
              onNavigateAbout();
            }}
            className="hover:text-[#C2410C] dark:hover:text-[#FB923C] transition-colors"
          >
            About
          </a>
          <a
            href="/editorial-policy"
            onClick={(e) => {
              e.preventDefault();
              onNavigateEditorial();
            }}
            className="hover:text-[#C2410C] dark:hover:text-[#FB923C] transition-colors"
          >
            Editorial Policy
          </a>
          <a
            href="/contact"
            onClick={(e) => {
              e.preventDefault();
              onNavigateContact();
            }}
            className="hover:text-[#C2410C] dark:hover:text-[#FB923C] transition-colors"
          >
            Contact
          </a>
          <a
            href="/privacy-policy"
            onClick={(e) => {
              e.preventDefault();
              onNavigatePrivacy();
            }}
            className="hover:text-[#C2410C] dark:hover:text-[#FB923C] transition-colors"
          >
            Privacy Policy
          </a>
          <a
            href="/terms"
            onClick={(e) => {
              e.preventDefault();
              onNavigateTerms();
            }}
            className="hover:text-[#C2410C] dark:hover:text-[#FB923C] transition-colors"
          >
            Terms
          </a>
          <a
            href="/disclaimer"
            onClick={(e) => {
              e.preventDefault();
              onNavigateDisclaimer();
            }}
            className="hover:text-[#C2410C] dark:hover:text-[#FB923C] transition-colors"
          >
            Disclaimer &amp; DMCA
          </a>
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#C2410C] dark:hover:text-[#FB923C] transition-colors"
          >
            Sitemap XML
          </a>
          <a
            href="mailto:webpro.devolopers@gmail.com"
            className="hover:text-[#C2410C] dark:hover:text-[#FB923C] transition-colors"
          >
            webpro.devolopers@gmail.com
          </a>
          <button
            type="button"
            onClick={onOpenAccountOrAuth}
            className="hover:text-[#C2410C] dark:hover:text-[#FB923C] transition-colors cursor-pointer"
          >
            My Account
          </button>
          <a
            href="/admin"
            onClick={(e) => {
              e.preventDefault();
              onNavigateAdmin();
            }}
            className="hover:text-[#C2410C] dark:hover:text-[#FB923C] transition-colors"
          >
            Admin Panel
          </a>
          <button
            type="button"
            onClick={onOpenInspector}
            className="font-semibold text-[#C2410C] dark:text-[#FB923C] hover:text-[#EA580C] hover:underline cursor-pointer"
          >
            SEO, GEO &amp; GA4 Inspector
          </button>
          <span className="tabular-nums">© {new Date().getFullYear()} JEESTUDIO</span>
        </div>
      </div>
    </footer>
  );
}
