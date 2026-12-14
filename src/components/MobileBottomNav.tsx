import { Atom, Bookmark, BookOpen, Lock, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isStudentAccountComplete } from '../utils/studentAuth';

interface MobileBottomNavProps {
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
  onNavigateHome: (sectionId?: string) => void;
  onNavigateElectrostatics: () => void;
  onOpenAccountOrAuth: () => void;
  onOpenSignUp: () => void;
}

export function MobileBottomNav({
  currentRoute,
  onNavigateHome,
  onNavigateElectrostatics,
  onOpenAccountOrAuth,
  onOpenSignUp,
}: MobileBottomNavProps) {
  const { user, studentProfile, bookmarks } = useAuth();
  const isAccountReady = isStudentAccountComplete(Boolean(user), studentProfile);

  // Hide bottom tab bar on focused signup, download, and admin routes
  if (currentRoute === 'signup' || currentRoute === 'download' || currentRoute === 'admin') {
    return null;
  }

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFBF7]/95 dark:bg-[#1C1714]/95 backdrop-blur-md border-t border-[#FED7AA] dark:border-[#352C26] shadow-lg"
    >
      <div className="grid grid-cols-4 items-center h-14">
        <button
          type="button"
          onClick={() => onNavigateHome('library')}
          className={`min-h-[44px] h-full flex flex-col items-center justify-center gap-1 cursor-pointer ${
            currentRoute === 'home'
              ? 'text-[#EA580C] dark:text-[#FB923C]'
              : 'text-[#57534E] dark:text-[#B8ACA3]'
          }`}
        >
          <BookOpen className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] font-semibold tracking-tight leading-none">
            Library
          </span>
        </button>

        <button
          type="button"
          onClick={onNavigateElectrostatics}
          className={`min-h-[44px] h-full flex flex-col items-center justify-center gap-1 cursor-pointer ${
            currentRoute === 'electrostatics'
              ? 'text-[#EA580C] dark:text-[#FB923C]'
              : 'text-[#57534E] dark:text-[#B8ACA3]'
          }`}
        >
          <Atom className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] font-semibold tracking-tight leading-none">
            Electrostatics
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenAccountOrAuth}
          className="min-h-[44px] h-full flex flex-col items-center justify-center gap-1 text-[#57534E] dark:text-[#B8ACA3] hover:text-[#EA580C] dark:hover:text-[#FB923C] cursor-pointer"
        >
          <Bookmark className="w-5 h-5" aria-hidden="true" />
          <span className="text-[10.5px] font-semibold tracking-tight leading-none">
            My Account{isAccountReady ? ` (${bookmarks.length})` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={isAccountReady ? onOpenAccountOrAuth : onOpenSignUp}
          className="min-h-[44px] h-full flex flex-col items-center justify-center gap-1 text-[#C2410C] dark:text-[#FB923C] cursor-pointer"
        >
          {isAccountReady ? (
            <UserCheck className="w-5 h-5 text-[#EA580C] dark:text-[#FB923C]" aria-hidden="true" />
          ) : (
            <Lock className="w-5 h-5 text-[#EA580C] dark:text-[#FB923C]" aria-hidden="true" />
          )}
          <span className="text-[11px] font-semibold tracking-tight leading-none">
            {isAccountReady ? 'Verified' : user ? 'Step 2' : 'Sign Up'}
          </span>
        </button>
      </div>
    </nav>
  );
}
