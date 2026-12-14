import React, { useState } from 'react';
import { BookCheck, CheckCircle2, FileSearch, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ExamTrack, SubjectType } from '../types';

const SUBJECT_OPTIONS: SubjectType[] = ['Physics', 'Chemistry', 'Mathematics'];
const EXAM_OPTIONS: ExamTrack[] = ['JEE Main', 'JEE Advanced', 'Both'];

const HIGHLIGHTS = [
  {
    icon: FileSearch,
    title: 'Instant Verified PDF Downloads',
    desc: 'Inspect full chapter topics and metadata on every card, then download clean A4 PDFs immediately after sign-up.',
  },
  {
    icon: BookCheck,
    title: 'Year-Wise 2024–2026 PYQs (Jan → Apr)',
    desc: 'Every uploaded JEE Main shift and JEE Advanced paper includes verified NTA/IIT solutions.',
  },
  {
    icon: Sparkles,
    title: 'Personalized by Class',
    desc: 'Tailored for Class 11th, 12th, and 12th+ droppers with cloud bookmarks in My Account.',
  },
];

export function FaqAndRequestSection() {
  const { user, submitMaterialRequest } = useAuth();

  const [studentName, setStudentName] = useState('');
  const [email, setEmail] = useState('');
  const [materialTitle, setMaterialTitle] = useState('');
  const [subject, setSubject] = useState<SubjectType>('Physics');
  const [examTrack, setExamTrack] = useState<ExamTrack>('Both');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedState, setSubmittedState] = useState<{
    title: string;
    persistedToCloud: boolean;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (studentName.trim().length < 2) {
      setErrorMsg('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (materialTitle.trim().length < 2) {
      setErrorMsg('Please enter the book, PYQ shift, or note title you need.');
      return;
    }
    if (notes.trim().length < 5) {
      setErrorMsg('Please include chapter details or year/edition notes.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitMaterialRequest({
        studentName: studentName.trim(),
        email: email.trim(),
        materialTitle: materialTitle.trim(),
        subject,
        examTrack,
        notes: notes.trim(),
      });
      setSubmittedState({
        title: materialTitle.trim(),
        persistedToCloud: result.persistedToCloud,
      });
      setMaterialTitle('');
      setNotes('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message.startsWith('{')
          ? 'Could not submit request right now. Please sign out and sign in again.'
          : err instanceof Error
            ? err.message
            : 'Could not submit request.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="request-material"
      aria-labelledby="request-heading"
      className="bg-[#FFF7ED] dark:bg-[#17120F] border-b border-[#FED7AA] dark:border-[#352C26]"
    >
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
        <div className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] mb-2">
              Student-Driven Uploads · Weekly PYQ &amp; Book Drops
            </p>
            <h2 className="font-display text-2xl lg:text-3xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB]">
              Can’t find a chapter book or PYQ shift?
            </h2>
            <p className="mt-3 text-sm text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">
              Tell us which reference workbook, NTA shift paper, or formula sheet you need next. Our academic team prioritizes verified student requests every week.
            </p>

            <div className="mt-8 space-y-4">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-4 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl flex items-start gap-3.5"
                  >
                    <div className="p-2 bg-[#FFF7ED] dark:bg-[#261F1B] text-[#EA580C] dark:text-[#FB923C] rounded-xl shrink-0">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#1C1917] dark:text-[#F5F0EB]">{item.title}</h3>
                      <p className="mt-1 text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <a
            href="#faq"
            className="mt-8 inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline w-fit"
          >
            Read all Frequently Asked Questions ↑
          </a>
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl p-7 lg:p-10 shadow-sm">
          <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] mb-2">
            Library Requests
          </p>
          <h2
            id="request-heading"
            className="font-display text-2xl lg:text-3xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB]"
          >
            Request a missing JEE book, PYQ, or note PDF.
          </h2>
          <p className="mt-2 text-sm text-[#57534E] dark:text-[#B8ACA3]">
            Need a specific chapter workbook, shift paper, or formula sheet? Tell our academic team what to add next.
          </p>

          {submittedState ? (
            <div className="mt-8 p-6 bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] rounded-2xl">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                    Request received for “{submittedState.title}”
                  </h3>
                  <p className="mt-1.5 text-sm text-[#57534E] dark:text-[#B8ACA3]">
                    {submittedState.persistedToCloud
                      ? 'Your request has been saved to Supabase under your student account and logged in GA4.'
                      : 'Your request has been logged locally and tracked in GA4.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedState(null)}
                    className="mt-5 px-4 py-2 text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-xl hover:border-[#EA580C] cursor-pointer"
                  >
                    Request Another PDF
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
              {errorMsg && (
                <div
                  role="alert"
                  className="p-3.5 text-xs font-medium text-red-800 dark:text-red-200 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl break-words [overflow-wrap:anywhere]"
                >
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="req-name"
                    className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
                  >
                    Student Name
                  </label>
                  <input
                    id="req-name"
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder={user?.displayName || 'Aarav Sharma'}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="req-email"
                    className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
                  >
                    Email Address
                  </label>
                  <input
                    id="req-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={user?.email || 'student@example.com'}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <label
                    htmlFor="req-subject"
                    className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
                  >
                    Subject
                  </label>
                  <select
                    id="req-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value as SubjectType)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                  >
                    {SUBJECT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="req-exam"
                    className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
                  >
                    Exam Track
                  </label>
                  <select
                    id="req-exam"
                    value={examTrack}
                    onChange={(e) => setExamTrack(e.target.value as ExamTrack)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                  >
                    {EXAM_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="req-title"
                    className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
                  >
                    Book / Paper Name
                  </label>
                  <input
                    id="req-title"
                    type="text"
                    required
                    value={materialTitle}
                    onChange={(e) => setMaterialTitle(e.target.value)}
                    placeholder="N. Awasthi Physical Chem"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="req-notes"
                  className="block text-xs font-semibold text-[#1C1917] dark:text-[#F5F0EB] mb-1.5"
                >
                  Chapters, Shift Date, or Edition Details
                </label>
                <textarea
                  id="req-notes"
                  rows={3}
                  required
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Specify chapters, year/shift, or solution format needed..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFBF7] dark:bg-[#120F0D] border border-[#FED7AA] dark:border-[#352C26] rounded-xl text-[#1C1917] dark:text-[#F5F0EB] focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">
                  {user
                    ? `Signed in as ${user.email} — request syncs to Supabase`
                    : 'Logs request_material event to GA4'}
                </p>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 text-sm font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl shadow-xs disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit PDF Request'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
