import { Bookmark, Lock, Moon, ShieldCheck, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ELECTROSTATICS_ROUTE } from '../data/electrostaticsData';
import { trackGa4Event } from '../services/ga4';
import { isStudentAccountComplete } from '../utils/studentAuth';

interface HeaderProps {
  currentRoute:
    | 'home'
    | 'electrostatics'
    | 'pyq-session'
    | 'signup'
    | 'download'
    | 'admin'
    | 'about'
    | 'editorial'
    | 'contact'
    | 'privacy'
    | 'terms'
    | 'disclaimer';
  isPyqsActive?: boolean;
  onNavigateHome: (sectionId?: string) => void;
  onNavigateLibrary?: () => void;
  onNavigateElectrostatics: () => void;
  onNavigatePyqs: () => void;
  onNavigateAdmin: () => void;
  onOpenAccount: () => void;
  onOpenSignIn?: () => void;
}

export function Header({
  currentRoute,
  isPyqsActive = false,
  onNavigateHome,
  onNavigateLibrary,
  onNavigateElectrostatics,
  onNavigatePyqs,
  onNavigateAdmin,
  onOpenAccount,
  onOpenSignIn,
}: HeaderProps) {
  const { user, studentProfile, authReady, isAdmin, bookmarks, openSignInModal } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  const handleSignInTrigger = () => {
    if (onOpenSignIn) {
      onOpenSignIn();
    } else {
      openSignInModal();
    }
  };

  const isAccountComplete = isStudentAccountComplete(Boolean(user), studentProfile);

  return (
    <header className="sticky top-0 z-30 bg-[#FFFBF7]/90 dark:bg-[#120F0D]/90 backdrop-blur-md border-b border-[#FED7AA]/70 dark:border-[#352C26]">
      <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-10 h-14 md:h-16 flex items-center justify-between gap-2 sm:gap-3 lg:gap-5">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            trackGa4Event('navigation_click', { link_label: 'JEESTUDIO', target_anchor: '/' });
            onNavigateHome();
          }}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EA580C]"
        >
          JEE<span className="text-[#EA580C] dark:text-[#FB923C]">STUDIO</span>
        </a>

        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex flex-1 min-w-0 justify-center items-center gap-3 lg:gap-5 xl:gap-6 text-xs lg:text-[13px] xl:text-sm font-medium text-[#57534E] dark:text-[#B8ACA3] overflow-x-auto"
        >
          <a
            href="/#library"
            onClick={(e) => {
              e.preventDefault();
              trackGa4Event('navigation_click', { link_label: 'Study Library', target_anchor: '#library' });
              if (onNavigateLibrary) {
                onNavigateLibrary();
              } else {
                onNavigateHome('library');
              }
            }}
            className="hover:text-[#EA580C] dark:hover:text-[#FB923C] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EA580C]"
          >
            Study Library
          </a>
          <a
            href={ELECTROSTATICS_ROUTE}
            onClick={(e) => {
              e.preventDefault();
              trackGa4Event('navigation_click', {
                link_label: 'Electrostatics',
                target_anchor: ELECTROSTATICS_ROUTE,
              });
              onNavigateElectrostatics();
            }}
            aria-current={currentRoute === 'electrostatics' ? 'page' : undefined}
            className={`underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EA580C] ${
              currentRoute === 'electrostatics'
                ? 'text-[#C2410C] dark:text-[#FB923C] font-semibold underline'
                : 'hover:text-[#EA580C] dark:hover:text-[#FB923C]'
            }`}
          >
            Electrostatics
          </a>
          <a
            href="/#notes-section"
            onClick={(e) => {
              e.preventDefault();
              trackGa4Event('navigation_click', { link_label: 'Notes', target_anchor: '#notes-section' });
              onNavigateHome('notes-section');
            }}
            className="hover:text-[#EA580C] dark:hover:text-[#FB923C] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EA580C]"
          >
            Notes
          </a>
          <a
            href="/#pyq-archive"
            onClick={(e) => {
              e.preventDefault();
              trackGa4Event('navigation_click', {
                link_label: 'Previous Year Papers',
                target_anchor: '#pyq-archive',
              });
              onNavigatePyqs();
            }}
            aria-current={isPyqsActive ? 'page' : undefined}
            className={`underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EA580C] ${
              isPyqsActive
                ? 'text-[#C2410C] dark:text-[#FB923C] font-semibold underline'
                : 'hover:text-[#EA580C] dark:hover:text-[#FB923C]'
            }`}
          >
            Previous Year Papers
          </a>
          <a
            href="/#faq"
            onClick={(e) => {
              e.preventDefault();
              trackGa4Event('navigation_click', { link_label: 'FAQ', target_anchor: '#faq' });
              onNavigateHome('faq');
            }}
            className="hover:text-[#EA580C] dark:hover:text-[#FB923C] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EA580C]"
          >
            FAQ
          </a>
          <a
            href="/#request-material"
            onClick={(e) => {
              e.preventDefault();
              trackGa4Event('navigation_click', { link_label: 'Request PDF', target_anchor: '#request-material' });
              onNavigateHome('request-material');
            }}
            className="hover:text-[#EA580C] dark:hover:text-[#FB923C] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EA580C]"
          >
            Request PDF
          </a>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={onNavigateAdmin}
              aria-current={currentRoute === 'admin' ? 'page' : undefined}
              className={`hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentRoute === 'admin'
                  ? 'bg-[#EA580C] border-[#EA580C] text-white'
                  : 'bg-[#FFF7ED] dark:bg-[#1C1714] border-[#FED7AA] dark:border-[#352C26] text-[#C2410C] dark:text-[#FB923C] hover:bg-[#FFEDD5] dark:hover:bg-[#261F1B]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Admin
            </button>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light warm orange mode' : 'Switch to dark night study mode'}
            aria-pressed={isDark}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border border-[#FED7AA] dark:border-[#352C26] bg-[#FFF7ED] dark:bg-[#1C1714] text-[#C2410C] dark:text-[#FB923C] hover:bg-[#FFEDD5] dark:hover:bg-[#261F1B] transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
          >
            {isDark ? (
              <Sun className="w-4 h-4 transition-transform duration-200 rotate-0" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 transition-transform duration-200 rotate-0" aria-hidden="true" />
            )}
          </button>

          {authReady && isAccountComplete ? (
            <button
              type="button"
              onClick={onOpenAccount}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 sm:px-3.5 py-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-[#1C1714] border border-[#FDBA74] dark:border-[#4A3325] rounded-xl hover:bg-[#FFEDD5] dark:hover:bg-[#261F1B] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
            >
              <Bookmark className="w-3.5 h-3.5 text-[#EA580C] dark:text-[#FB923C]" aria-hidden="true" />
              My Account ({bookmarks.length})
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSignInTrigger}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 sm:px-3.5 py-2 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              {user && !isAccountComplete ? 'Finish Setup' : 'Sign In'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
