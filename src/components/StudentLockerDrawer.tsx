import { useState } from 'react';
import { ArrowUpRight, Bookmark, Download, LogOut, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { StudyMaterial } from '../types';

interface StudentLockerDrawerProps {
  open: boolean;
  onClose: () => void;
  onJumpToMaterial: (material: StudyMaterial) => void;
}

export function StudentLockerDrawer({
  open,
  onClose,
  onJumpToMaterial,
}: StudentLockerDrawerProps) {
  const {
    user,
    studentProfile,
    bookmarks,
    downloads,
    lockerLoading,
    downloadMaterialPdf,
    toggleBookmark,
    deleteDownloadRecord,
    signOutUser,
  } = useAuth();
  const { findMaterialBySlugOrId } = useCatalog();
  const [activeTab, setActiveTab] = useState<'bookmarks' | 'downloads'>('bookmarks');

  if (!open || !user) return null;

  const findMaterial = (materialId: string) => findMaterialBySlugOrId(materialId);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-drawer-title"
      className="fixed inset-0 z-50 bg-stone-950/55 flex justify-end"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-xl bg-white dark:bg-[#1C1714] border-l border-[#FED7AA] dark:border-[#352C26] h-full flex flex-col shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#FED7AA] dark:border-[#352C26] bg-[#FFF7ED] dark:bg-[#261F1B] flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#C2410C] dark:text-[#FB923C]">
              My Account
            </p>
            <h2
              id="account-drawer-title"
              className="font-display text-lg font-bold text-[#1C1917] dark:text-[#F5F0EB]"
            >
              {studentProfile?.displayName || user.displayName || user.email}
            </h2>
            <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">
              {user.email}
              {studentProfile?.studentClass ? ` · Class ${studentProfile.studentClass}` : ''}
              {studentProfile?.city ? ` · ${studentProfile.city}` : ''}
              {studentProfile?.mobileNumber ? ` · ${studentProfile.mobileNumber}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                void signOutUser();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#57534E] dark:text-[#B8ACA3] bg-white dark:bg-[#1C1714] hover:text-[#1C1917] dark:hover:text-[#F5F0EB] border border-[#FED7AA] dark:border-[#352C26] rounded-xl cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Sign Out
            </button>
            <button
              type="button"
              aria-label="Close My Account"
              onClick={onClose}
              className="p-2 text-[#57534E] dark:text-[#B8ACA3] bg-white dark:bg-[#1C1714] hover:text-[#1C1917] dark:hover:text-[#F5F0EB] border border-[#FED7AA] dark:border-[#352C26] rounded-xl cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-6 py-3 border-b border-[#E7E5E4] dark:border-[#352C26] bg-[#FFFBF7] dark:bg-[#17120F]">
          <div
            role="tablist"
            aria-label="Account tabs"
            className="flex items-center gap-1.5 p-1 bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#352C26] rounded-xl w-fit"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'bookmarks'}
              onClick={() => setActiveTab('bookmarks')}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'bookmarks'
                  ? 'bg-[#EA580C] text-white shadow-xs'
                  : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#C2410C] dark:hover:text-[#FB923C]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              Saved ({bookmarks.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'downloads'}
              onClick={() => setActiveTab('downloads')}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'downloads'
                  ? 'bg-[#EA580C] text-white shadow-xs'
                  : 'text-[#57534E] dark:text-[#B8ACA3] hover:text-[#C2410C] dark:hover:text-[#FB923C]'
              }`}
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Downloads ({downloads.length})
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {lockerLoading ? (
            <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">
              Syncing your Supabase student account...
            </p>
          ) : activeTab === 'bookmarks' ? (
            bookmarks.length === 0 ? (
              <div className="p-8 bg-[#FFFBF7] dark:bg-[#17120F] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl text-center">
                <p className="text-sm text-[#57534E] dark:text-[#B8ACA3]">
                  No chapters saved yet. Tap the bookmark button on any PDF card to pin it here.
                </p>
              </div>
            ) : (
              bookmarks.map((bm) => {
                const material = findMaterial(bm.materialId);
                return (
                  <div
                    key={bm.bookmarkId}
                    className="p-4 bg-[#FFFBF7] dark:bg-[#17120F] border border-[#E7E5E4] dark:border-[#352C26] rounded-2xl space-y-3"
                  >
                    <div>
                      <p className="text-xs text-[#57534E] dark:text-[#B8ACA3]">
                        <span className="font-semibold text-[#C2410C] dark:text-[#FB923C]">{bm.subject}</span> ·{' '}
                        {bm.materialType}
                      </p>
                      <h3 className="mt-1 font-display text-sm font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                        {bm.materialTitle}
                      </h3>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E7E5E4] dark:border-[#352C26]">
                      <div className="flex items-center gap-2">
                        {material && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onJumpToMaterial(material);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-[#261F1B] border border-[#FED7AA] dark:border-[#4A3325] hover:bg-[#FFEDD5] rounded-lg cursor-pointer"
                            >
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                              View Card
                            </button>
                            <button
                              type="button"
                              onClick={() => void downloadMaterialPdf(material)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-lg cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" aria-hidden="true" />
                              PDF
                            </button>
                          </>
                        )}
                      </div>

                      {material && (
                        <button
                          type="button"
                          onClick={() => void toggleBookmark(material)}
                          className="text-xs text-[#57534E] dark:text-[#B8ACA3] hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )
          ) : downloads.length === 0 ? (
            <div className="p-8 bg-[#FFFBF7] dark:bg-[#17120F] border border-[#FED7AA] dark:border-[#352C26] rounded-2xl text-center">
              <p className="text-sm text-[#57534E] dark:text-[#B8ACA3]">
                No PDFs downloaded yet. Choose any study pack in the library to save your first PDF.
              </p>
            </div>
          ) : (
            downloads.map((entry) => {
              const material = findMaterial(entry.materialId);
              return (
                <div
                  key={entry.downloadId}
                  className="p-4 bg-[#FFFBF7] dark:bg-[#17120F] border border-[#E7E5E4] dark:border-[#352C26] rounded-2xl space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-3 text-xs text-[#57534E] dark:text-[#B8ACA3]">
                    <span>
                      <strong className="text-[#C2410C] dark:text-[#FB923C]">{entry.subject}</strong> · {entry.materialType}
                    </span>
                    <span className="font-mono tabular-nums">
                      {new Date(entry.downloadedAtMs).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#1C1917] dark:text-[#F5F0EB]">
                    {entry.materialTitle}
                  </h3>
                  <div className="flex items-center justify-between pt-2 border-t border-[#E7E5E4] dark:border-[#352C26]">
                    {material ? (
                      <button
                        type="button"
                        onClick={() => void downloadMaterialPdf(material)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-[#FB923C] hover:underline cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        Download Again
                      </button>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() => void deleteDownloadRecord(entry.downloadId)}
                      className="inline-flex items-center gap-1 text-xs text-[#57534E] dark:text-[#B8ACA3] hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
