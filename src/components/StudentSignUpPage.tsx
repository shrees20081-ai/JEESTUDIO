import { ArrowLeft, BookOpen, FileCheck2, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { StudyMaterial } from '../types';
import { isStudentAccountComplete } from '../utils/studentAuth';
import { StudentAuthCard } from './StudentAuthCard';

interface StudentSignUpPageProps {
  targetMaterial?: StudyMaterial;
  onNavigateHome: (sectionId?: string) => void;
}

export function StudentSignUpPage({
  targetMaterial,
  onNavigateHome,
}: StudentSignUpPageProps) {
  const {
    user,
    studentProfile,
    signInStep,
    pendingAction,
  } = useAuth();

  const resolvedMaterial = targetMaterial || pendingAction?.material;
  const isStep2 =
    signInStep === 'complete-google-profile' ||
    Boolean(user && !isStudentAccountComplete(true, studentProfile));

  return (
    <section
      aria-labelledby="signup-page-heading"
      className="min-h-[calc(100vh-8rem)] bg-gradient-to-b from-[#FFF7ED] via-[#FFFBF7] to-[#FFFBF7] dark:from-[#1A130F] dark:via-[#120F0D] dark:to-[#120F0D] py-6 sm:py-10 px-4 sm:px-6 lg:px-10 transition-colors"
    >
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigateHome('library')}
            className="inline-flex items-center gap-2 min-h-[44px] px-3 py-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:text-[#EA580C] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Study Library
          </button>

          <span className="text-xs font-medium text-[#57534E] dark:text-[#B8ACA3]">
            Free JEE Student Access
          </span>
        </div>

        <div
          aria-label="Sign up progress"
          className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-4 sm:p-5 shadow-xs"
        >
          <ol className="grid grid-cols-3 gap-2 sm:gap-4 items-center text-xs">
            <li className="flex items-center gap-2.5">
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center font-mono text-xs font-bold shrink-0 ${
                  isStep2
                    ? 'bg-[#FFF7ED] dark:bg-[#2A201B] border border-[#EA580C] text-[#EA580C] dark:text-[#FB923C]'
                    : 'bg-[#EA580C] text-white'
                }`}
              >
                {isStep2 ? '✓' : '1'}
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-[#1C1917] dark:text-[#F5F0EB] truncate">Account</p>
                <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3] hidden sm:block truncate">
                  Google or Email
                </p>
              </div>
            </li>

            <li className="flex items-center gap-2.5">
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center font-mono text-xs font-bold shrink-0 ${
                  isStep2
                    ? 'bg-[#EA580C] text-white'
                    : 'bg-[#FFF7ED] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] text-[#57534E] dark:text-[#B8ACA3]'
                }`}
              >
                2
              </span>
              <div className="min-w-0">
                <p
                  className={`font-semibold truncate ${
                    isStep2
                      ? 'text-[#C2410C] dark:text-[#FB923C]'
                      : 'text-[#57534E] dark:text-[#B8ACA3]'
                  }`}
                >
                  Student Details
                </p>
                <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3] hidden sm:block truncate">
                  Mobile &amp; Class Info
                </p>
              </div>
            </li>

            <li className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-[#FFF7ED] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] text-[#57534E] dark:text-[#B8ACA3] flex items-center justify-center font-mono text-xs font-bold shrink-0">
                3
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-[#57534E] dark:text-[#B8ACA3] truncate">Download Page</p>
                <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3] hidden sm:block truncate">
                  Instant Verified PDF
                </p>
              </div>
            </li>
          </ol>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4">
            {resolvedMaterial ? (
              <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                  <BookOpen className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C]" aria-hidden="true" />
                  Selected Material Ready to Unlock
                </div>

                <div>
                  <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">
                    {resolvedMaterial.subject} · {resolvedMaterial.materialType} ·{' '}
                    {resolvedMaterial.examTrack === 'Both'
                      ? 'JEE Main & Adv'
                      : resolvedMaterial.examTrack}
                  </p>
                  <h2 className="mt-1.5 font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB] leading-snug">
                    {resolvedMaterial.title}
                  </h2>
                </div>

                <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                  {resolvedMaterial.summary}
                </p>

                <div className="pt-3 border-t border-[#FED7AA]/70 dark:border-[#352C26] flex items-center justify-between text-xs font-mono text-[#1C1917] dark:text-[#F5F0EB] tabular-nums">
                  <span>{resolvedMaterial.pageCount} Pages</span>
                  <span>{resolvedMaterial.fileSizeLabel} PDF</span>
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl p-5 sm:p-6 shadow-xs space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
                  <Sparkles className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C]" aria-hidden="true" />
                  JEESTUDIO Student Account
                </div>
                <h2 className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                  Access All JEE Books, PYQs, Notes &amp; Formula Cards
                </h2>
                <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
                  Sign up once free to download verified Physics, Chemistry, and Mathematics PDFs and keep your bookmarks synced across mobile and desktop.
                </p>
              </div>
            )}

            <div className="hidden lg:block bg-[#FFF7ED] dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-5 space-y-2.5 text-xs text-[#57534E] dark:text-[#B8ACA3]">
              <p className="font-semibold text-[#1C1917] dark:text-[#F5F0EB] flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C]" aria-hidden="true" />
                Why students register once
              </p>
              <ul className="space-y-1.5">
                <li>• Instant access to dedicated JEE study material pages &amp; PDFs</li>
                <li>• Mobile number &amp; class saved securely to your account</li>
                <li>• Cloud My Account bookmarks across 11th, 12th &amp; 12th+</li>
              </ul>
            </div>
          </div>

          <div className="lg:col-span-7">
            <StudentAuthCard resolvedMaterial={resolvedMaterial} headingAs="h1" />
          </div>
        </div>
      </div>
    </section>
  );
}
