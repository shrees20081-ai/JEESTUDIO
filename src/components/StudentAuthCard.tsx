import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { StudentClass, StudyMaterial } from '../types';
import { isStudentAccountComplete } from '../utils/studentAuth';

interface StudentAuthCardProps {
  resolvedMaterial?: StudyMaterial;
  compact?: boolean;
  headingAs?: 'h1' | 'h2';
}

const CLASS_OPTIONS: StudentClass[] = ['11th', '12th', '12th +'];

export function StudentAuthCard({
  resolvedMaterial,
  compact = false,
  headingAs = 'h2',
}: StudentAuthCardProps) {
  const {
    user,
    studentProfile,
    signInStep,
    signInWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    completeGoogleOnboarding,
    signOutUser,
    clearAuthError,
    authBusy,
    authError,
    pendingAction,
  } = useAuth();

  const effectiveMaterial = resolvedMaterial || pendingAction?.material;
  const isStep2 =
    signInStep === 'complete-google-profile' ||
    Boolean(user && !isStudentAccountComplete(true, studentProfile));

  const [authTab, setAuthTab] = useState<'signup' | 'login'>('signup');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [studentClass, setStudentClass] = useState<StudentClass>('12th');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [googlePhone, setGooglePhone] = useState('');
  const [googleClass, setGoogleClass] = useState<StudentClass>('12th');
  const [googleCity, setGoogleCity] = useState('');

  useEffect(() => {
    setShowPassword(false);
    setLocalError(null);
    if (studentProfile?.mobileNumber) setGooglePhone(studentProfile.mobileNumber);
    if (studentProfile?.studentClass) setGoogleClass(studentProfile.studentClass);
    if (studentProfile?.city) setGoogleCity(studentProfile.city);
  }, [studentProfile, isStep2]);

  const activeError = localError || authError;
  const HeadingTag = headingAs;
  const idPrefix = compact ? 'panel' : 'page';

  const handleEmailSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (password !== confirmPassword) {
      setLocalError('Password and Confirm Password do not match.');
      return;
    }
    await signUpWithEmail({
      name,
      email,
      mobileNumber,
      studentClass,
      city,
      password,
    });
  };

  const handleEmailLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    await signInWithEmail(loginEmail, loginPassword);
  };

  const handleGoogleCompletionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    await completeGoogleOnboarding({
      mobileNumber: googlePhone,
      studentClass: googleClass,
      city: googleCity,
    });
  };

  return (
    <div
      className={`bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-3xl shadow-sm ${
        compact ? 'p-5 sm:p-6' : 'p-5 sm:p-8'
      }`}
    >
      <div className="pb-4 border-b border-[#FED7AA]/70 dark:border-[#352C26]">
        <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
          {isStep2
            ? 'Step 2 of 2 · Complete Student Details'
            : 'Free Student Sign Up · Instant PDF Unlock'}
        </p>
        <HeadingTag
          id={headingAs === 'h1' ? 'signup-page-heading' : 'material-signup-heading'}
          className={`mt-1 font-display font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB] ${
            compact ? 'text-xl' : 'text-2xl'
          }`}
        >
          {isStep2
            ? 'Enter Mobile Number & Class'
            : effectiveMaterial
              ? 'Sign up free to download this PDF'
              : 'Sign up free to download JEE PDFs'}
        </HeadingTag>
        <p className="mt-1 text-xs text-[#57534E] dark:text-[#B8ACA3]">
          {isStep2
            ? 'Save your mobile number and class to complete your Google account setup and unlock the PDF download.'
            : 'Continue with Google in one tap or register with your student details below.'}
        </p>
      </div>

      {activeError && (
        <div
          role="alert"
          className="mt-4 p-3.5 text-xs font-medium text-red-800 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl break-words [overflow-wrap:anywhere]"
        >
          {activeError}
        </div>
      )}

      {isStep2 ? (
        <form onSubmit={handleGoogleCompletionSubmit} className="mt-5 space-y-4">
          <div className="p-3.5 bg-[#FFF7ED] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] text-[#EA580C] dark:text-[#FB923C] rounded-xl shrink-0">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] truncate">
                  Google Verified: {user?.displayName || studentProfile?.displayName}
                </p>
                <p className="text-[11px] text-[#57534E] dark:text-[#B8ACA3] truncate">{user?.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="text-[11px] font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline shrink-0 cursor-pointer"
            >
              Switch Account
            </button>
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-google-phone`}
              className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
            >
              Mobile Number
            </label>
            <div className="relative">
              <Phone
                className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id={`${idPrefix}-google-phone`}
                type="tel"
                inputMode="tel"
                required
                value={googlePhone}
                onChange={(e) => setGooglePhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 text-sm bg-[#FFFBF7] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#78716C] focus:outline-none focus:border-[#EA580C]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <span className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1.5">
                Class / Batch
              </span>
              <div className="grid grid-cols-3 gap-2">
                {CLASS_OPTIONS.map((cls) => {
                  const active = googleClass === cls;
                  return (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setGoogleClass(cls)}
                      className={`min-h-[44px] text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#EA580C] text-white border-[#EA580C]'
                          : 'bg-[#FFFBF7] dark:bg-[#241E1A] text-[#57534E] dark:text-[#B8ACA3] border-[#FED7AA] dark:border-[#352C26] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                      }`}
                    >
                      {cls}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-google-city`}
                className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
              >
                City (Optional)
              </label>
              <input
                id={`${idPrefix}-google-city`}
                type="text"
                value={googleCity}
                onChange={(e) => setGoogleCity(e.target.value)}
                placeholder="Kota, Delhi, Pune..."
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#FFFBF7] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#78716C] focus:outline-none focus:border-[#EA580C]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={authBusy}
            className="w-full min-h-[48px] flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-2xl shadow-sm disabled:opacity-60 transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            {authBusy
              ? 'Saving Account & Unlocking PDF...'
              : effectiveMaterial
                ? 'Save & Download PDF Now'
                : 'Complete Sign Up'}
          </button>
        </form>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="p-4 rounded-2xl bg-gradient-to-br from-[#FFF7ED] via-[#FFEDD5]/70 to-[#FFF7ED] dark:from-[#2B1D14] dark:via-[#211813] dark:to-[#1C1714] border border-[#FDBA74] dark:border-[#EA580C]/55 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#C2410C] dark:text-[#FB923C]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Fastest 1-Tap Sign In
              </span>
              <span className="text-[11px] text-[#57534E] dark:text-[#D6CCC2]">
                No password needed
              </span>
            </div>

            <button
              type="button"
              disabled={authBusy}
              onClick={signInWithGoogle}
              className="group w-full min-h-[50px] flex items-center justify-center gap-3 px-4 py-3 text-sm font-bold text-[#1C1917] bg-white hover:bg-[#FFFBF7] border-2 border-[#EA580C]/80 dark:border-white rounded-2xl shadow-[0_6px_22px_-6px_rgba(234,88,12,0.35)] hover:-translate-y-0.5 active:scale-[0.99] disabled:opacity-60 transition-all duration-150 cursor-pointer"
            >
              <span className="w-6 h-6 rounded-full bg-[#FFFBF7] border border-[#E7E5E4] flex items-center justify-center shrink-0">
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
              </span>
              <span>{authBusy ? 'Connecting Google...' : 'Continue with Google'}</span>
            </button>
          </div>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-[#E7E5E4] dark:border-[#352C26] w-full" />
            <span className="px-3 bg-white dark:bg-[#1C1714] text-[11px] font-medium text-[#57534E] dark:text-[#B8ACA3] whitespace-nowrap">
              or register manually
            </span>
            <div className="border-t border-[#E7E5E4] dark:border-[#352C26] w-full" />
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#FFF7ED] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-xl">
            <button
              type="button"
              onClick={() => {
                setAuthTab('signup');
                setLocalError(null);
                clearAuthError();
              }}
              className={`min-h-[40px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                authTab === 'signup'
                  ? 'bg-[#EA580C] text-white shadow-xs'
                  : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                setLocalError(null);
                clearAuthError();
              }}
              className={`min-h-[40px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                authTab === 'login'
                  ? 'bg-[#EA580C] text-white shadow-xs'
                  : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
              }`}
            >
              Existing Student Log In
            </button>
          </div>

          {authTab === 'signup' ? (
            <form onSubmit={handleEmailSignUpSubmit} noValidate className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor={`${idPrefix}-signup-name`}
                    className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1"
                  >
                    Full Name
                  </label>
                  <input
                    id={`${idPrefix}-signup-name`}
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#FFFBF7] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#78716C] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`${idPrefix}-signup-email`}
                    className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1"
                  >
                    Email Address
                  </label>
                  <input
                    id={`${idPrefix}-signup-email`}
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="aarav@example.com"
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#FFFBF7] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#78716C] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor={`${idPrefix}-signup-mobile`}
                    className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1"
                  >
                    Mobile Number
                  </label>
                  <input
                    id={`${idPrefix}-signup-mobile`}
                    type="tel"
                    inputMode="tel"
                    required
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#FFFBF7] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#78716C] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`${idPrefix}-signup-city`}
                    className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1"
                  >
                    City
                  </label>
                  <input
                    id={`${idPrefix}-signup-city`}
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Kota, Jaipur, Delhi..."
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#FFFBF7] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#78716C] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1.5">
                  Class / Batch
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {CLASS_OPTIONS.map((cls) => {
                    const active = studentClass === cls;
                    return (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => setStudentClass(cls)}
                        className={`min-h-[40px] text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#EA580C] text-white border-[#EA580C]'
                            : 'bg-[#FFFBF7] dark:bg-[#241E1A] text-[#57534E] dark:text-[#B8ACA3] border-[#FED7AA] dark:border-[#352C26] hover:text-[#1C1917] dark:hover:text-[#F5F0EB]'
                        }`}
                      >
                        {cls}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor={`${idPrefix}-signup-password`}
                    className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id={`${idPrefix}-signup-password`}
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 6 chars"
                      className="w-full min-h-[42px] pl-3 pr-9 py-2 text-sm bg-[#FFFBF7] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#78716C] focus:outline-none focus:border-[#EA580C]"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[32px] min-h-[32px] flex items-center justify-center text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor={`${idPrefix}-signup-confirm-password`}
                    className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1"
                  >
                    Confirm Password
                  </label>
                  <input
                    id={`${idPrefix}-signup-confirm-password`}
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#FFFBF7] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#78716C] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="w-full min-h-[46px] flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-2xl shadow-sm disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4" aria-hidden="true" />
                {authBusy
                  ? 'Creating Account...'
                  : effectiveMaterial
                    ? 'Sign Up & Download PDF'
                    : 'Create Free Account'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleEmailLoginSubmit} noValidate className="space-y-3.5">
              <div>
                <label
                  htmlFor={`${idPrefix}-login-email`}
                  className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1"
                >
                  Email Address
                </label>
                <input
                  id={`${idPrefix}-login-email`}
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="aarav@example.com"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#FFFBF7] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#78716C] focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div>
                <label
                  htmlFor={`${idPrefix}-login-password`}
                  className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id={`${idPrefix}-login-password`}
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full min-h-[44px] pl-3.5 pr-10 py-2 text-sm bg-[#FFFBF7] dark:bg-[#241E1A] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] placeholder:text-[#78716C] focus:outline-none focus:border-[#EA580C]"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[34px] min-h-[34px] flex items-center justify-center text-[#57534E] dark:text-[#B8ACA3] hover:text-[#1C1917] dark:hover:text-[#F5F0EB] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="w-full min-h-[46px] flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-2xl shadow-sm disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4" aria-hidden="true" />
                {authBusy
                  ? 'Signing In...'
                  : effectiveMaterial
                    ? 'Log In & Unlock PDF'
                    : 'Log In to My Account'}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
