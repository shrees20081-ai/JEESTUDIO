import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Atom,
  BookOpen,
  Calculator,
  Download,
  FlaskConical,
  Lock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { trackGa4Event } from '../services/ga4';
import { StudyMaterial, SubjectFilter } from '../types';
import { isStudentAccountComplete } from '../utils/studentAuth';

interface SubjectNotesSectionProps {
  onOpenDownloadPage: (material: StudyMaterial) => void;
  onOpenGuideRoute?: (route: string) => void;
  onJumpToMaterial?: (material: StudyMaterial) => void;
}

const NOTE_SUBJECT_TABS: SubjectFilter[] = ['All', 'Physics', 'Chemistry', 'Mathematics'];

function getSubjectIcon(subject: string) {
  if (subject === 'Physics') return Atom;
  if (subject === 'Chemistry') return FlaskConical;
  if (subject === 'Mathematics') return Calculator;
  return BookOpen;
}

export function SubjectNotesSection({
  onOpenDownloadPage,
  onOpenGuideRoute,
  onJumpToMaterial,
}: SubjectNotesSectionProps) {
  const { user, studentProfile } = useAuth();
  const { materials } = useCatalog();
  const isAccountReady = isStudentAccountComplete(Boolean(user), studentProfile);
  const [activeSubject, setActiveSubject] = useState<SubjectFilter>('All');

  const noteMaterials = useMemo(() => {
    return materials.filter((item) => {
      if (item.materialType !== 'Notes') return false;
      if (activeSubject !== 'All' && item.subject !== 'All' && item.subject !== activeSubject) {
        return false;
      }
      return true;
    });
  }, [activeSubject, materials]);

  const handleOpenNote = (material: StudyMaterial) => {
    trackGa4Event('select_content', {
      content_type: 'subject_notes_card',
      item_id: material.id,
      subject: material.subject,
    });
    if (onOpenDownloadPage) {
      onOpenDownloadPage(material);
    } else if (onJumpToMaterial) {
      onJumpToMaterial(material);
    }
  };

  return (
    <section
      id="notes-section"
      aria-labelledby="notes-section-heading"
      className="bg-[#FFF7ED] dark:bg-[#17120F] border-b border-[#FED7AA] dark:border-[#352C26]"
    >
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-14 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] mb-2">
              Subject-Wise JEE Revision Notes (PCM)
            </p>
            <h2
              id="notes-section-heading"
              className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-[#1C1917] dark:text-[#F5F0EB]"
            >
              Structured Physics, Chemistry &amp; Maths Notes
            </h2>
            <p className="mt-2.5 text-sm text-[#57534E] dark:text-[#B8ACA3] max-w-2xl">
              Select any subject-wise chapter note card to view full syllabus topics, key formulas, and download the verified PDF alongside your student account.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter JEE Notes by subject"
            className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl w-fit shrink-0"
          >
            {NOTE_SUBJECT_TABS.map((subj) => {
              const active = activeSubject === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveSubject(subj);
                    trackGa4Event('filter_materials', {
                      filter_group: 'notes_subject',
                      value: subj,
                    });
                  }}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#EA580C] text-white shadow-xs'
                      : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#C2410C] dark:hover:text-[#FB923C]'
                  }`}
                >
                  {subj === 'All' ? 'All Subjects' : subj}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {noteMaterials.map((note) => {
            const SubjectIcon = getSubjectIcon(note.subject);
            return (
              <article
                key={note.id}
                role="link"
                tabIndex={0}
                onClick={() => handleOpenNote(note)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenNote(note);
                  }
                }}
                aria-label={`Open ${note.title} Notes Page`}
                className="group bg-white dark:bg-[#1C1714] border border-[#FED7AA] dark:border-[#352C26] hover:border-[#EA580C] rounded-3xl p-6 shadow-xs hover:shadow-md transition-all duration-150 hover:-translate-y-0.5 flex flex-col justify-between gap-5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] flex items-center justify-center shrink-0">
                        <SubjectIcon
                          className="w-4 h-4 text-[#EA580C] dark:text-[#FB923C]"
                          aria-hidden="true"
                        />
                      </span>
                      <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] truncate">
                        <span className="font-semibold text-[#C2410C] dark:text-[#FB923C]">
                          {note.subject}
                        </span>{' '}
                        · {note.examTrack === 'Both' ? 'Main & Adv' : note.examTrack}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-medium text-[#57534E] dark:text-[#B8ACA3] tabular-nums shrink-0">
                      {note.pageCount} pp · {note.fileSizeLabel}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB] group-hover:text-[#EA580C] dark:group-hover:text-[#FB923C] transition-colors leading-snug">
                    {note.title}
                  </h3>

                  <p className="text-xs text-[#57534E] dark:text-[#B8ACA3] leading-relaxed line-clamp-2">
                    {note.summary}
                  </p>

                  <ul className="space-y-1.5 pt-2 border-t border-[#E7E5E4] dark:border-[#352C26] text-xs text-[#1C1917] dark:text-[#E7E5E4]">
                    {note.topics.slice(0, 3).map((topic) => (
                      <li key={topic} className="flex items-start gap-2">
                        <span className="text-[#EA580C] font-bold" aria-hidden="true">
                          •
                        </span>
                        <span className="line-clamp-1">{topic}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-3 border-t border-[#E7E5E4] dark:border-[#352C26] flex flex-wrap items-center justify-between gap-2.5">
                  {note.guideRoute && onOpenGuideRoute ? (
                    <a
                      href={note.guideRoute}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onOpenGuideRoute(note.guideRoute!);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline"
                    >
                      Interactive Guide
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-[11px] font-medium text-[#57534E] dark:text-[#B8ACA3]">
                      {note.editionOrYear}
                    </span>
                  )}

                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#EA580C] group-hover:bg-[#C2410C] rounded-xl transition-colors whitespace-nowrap">
                    {isAccountReady ? (
                      <>
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        Open &amp; Download
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        Open Notes Page
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </>
                    )}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export { SubjectNotesSection as FormulaAndPyqSpotlight };
