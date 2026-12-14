export type MaterialType =
  | 'JEE Books'
  | 'Previous Year Papers'
  | 'Sample Papers'
  | 'Notes'
  | 'Formula Cards';

export type MaterialTypeFilter = 'All' | MaterialType;

export type SubjectType = 'Physics' | 'Chemistry' | 'Mathematics' | 'All';
export type SubjectFilter = 'All' | SubjectType;

export type ExamTrack = 'JEE Main' | 'JEE Advanced' | 'Both';
export type ExamTrackFilter = 'All' | 'JEE Main' | 'JEE Advanced';

export interface PdfPreviewPage {
  pageNumber: number;
  heading: string;
  keyPoints: string[];
  formulas: string[];
  sampleProblem?: {
    prompt: string;
    solution: string;
  };
}

export interface ChapterTableRow {
  volume: string;
  chapters: string;
}

export interface StudyMaterial {
  id: string;
  slug: string;
  title: string;
  authorOrSource: string;
  materialType: MaterialType;
  subject: SubjectType;
  examTrack: ExamTrack;
  tag?: string;
  editionOrYear: string;
  pyqYear?: number;
  pyqSession?: 'January' | 'April' | 'Advanced';
  pyqShiftOrder?: number;
  pageCount: number;
  fileSizeLabel: string;
  summary: string;
  topics: string[];
  highlights?: string[];
  chapterRows?: ChapterTableRow[];
  seoTitle?: string;
  seoDescription?: string;
  dateUploaded?: string;
  externalUrl?: string;
  hasAttachedPdf?: boolean;
  sourceKind?: 'builtin' | 'admin';
  filename: string;
  guideRoute?: string;
  previewPages: PdfPreviewPage[];
}

export interface AdminUserOverview {
  uid: string;
  displayName: string;
  email: string;
  mobileNumber?: string;
  studentClass?: StudentClass;
  city?: string;
  authProvider: 'google' | 'password' | 'google+password';
  passwordConfigured: boolean;
  profileCompleted: boolean;
  createdAtMs?: number;
  lastLoginAtMs?: number;
}

export interface ElectrostaticsWeightageRow {
  subtopic: string;
  questionsPerShift: string;
  jeeMainShare: string;
  jeeAdvancedFocus: string;
  priorityTier: 'Must-Master' | 'High-Yield' | 'Rank-Decider';
}

export interface ElectrostaticsFormulaRow {
  concept: string;
  formulaHtml: string;
  condition: string;
  jeeMainFrequency: string;
  jeeAdvancedTwist: string;
}

export interface ElectrostaticsTrapItem {
  title: string;
  wrongAssumption: string;
  correctPhysicsRule: string;
  examImpact: string;
}

export interface ElectrostaticsShortcutItem {
  title: string;
  rule: string;
  whenToApply: string;
}

export interface ElectrostaticsSolvedPyq {
  id: string;
  examTag: string;
  difficulty: 'JEE Main Numerical' | 'JEE Main MCQ' | 'JEE Advanced';
  question: string;
  givenData: string[];
  steps: string[];
  finalAnswer: string;
  takeaway: string;
}

export interface DownloadRecord {
  downloadId: string;
  userId: string;
  materialId: string;
  materialTitle: string;
  materialType: MaterialType;
  subject: SubjectType;
  examTrack: ExamTrack;
  downloadedAtMs: number;
}

export interface BookmarkRecord {
  bookmarkId: string;
  userId: string;
  materialId: string;
  materialTitle: string;
  materialType: MaterialType;
  subject: SubjectType;
  examTrack: ExamTrack;
  savedAtMs: number;
}

export interface MaterialRequestInput {
  studentName: string;
  email: string;
  materialTitle: string;
  subject: SubjectType;
  examTrack: ExamTrack;
  notes: string;
}

export type StudyBlogCategory =
  | 'All'
  | 'Exam Strategy'
  | 'Physics'
  | 'Chemistry'
  | 'Mathematics';

export interface CmsPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  paragraphs: string[];
  category: Exclude<StudyBlogCategory, 'All'>;
  publishedDate: string;
  readTime: string;
  author: string;
  source: 'wordpress' | 'curated';
  externalUrl?: string;
}

export interface Ga4EventEntry {
  id: string;
  eventName: string;
  params: Record<string, string | number | boolean>;
  timestamp: string;
  measurementId: string;
  dispatchedToGtag: boolean;
}

export interface WebVitalsSnapshot {
  ttfbMs: number | null;
  domReadyMs: number | null;
  lcpMs: number | null;
  clsScore: number;
}

export type StudentClass = '11th' | '12th' | '12th +';

export interface StudentProfile {
  uid: string;
  displayName: string;
  email: string;
  mobileNumber?: string;
  studentClass?: StudentClass;
  city?: string;
  authProvider: 'google' | 'password' | 'google+password';
  passwordConfigured: boolean;
  profileCompleted: boolean;
  photoURL?: string;
}

export interface SeoAuditSnapshot {
  title: string;
  titleLength: number;
  description: string;
  descriptionLength: number;
  canonicalUrl: string;
  robots: string;
  ogTitle: string;
  ogDescription: string;
  twitterCard: string;
  h1Count: number;
  h1Text: string;
  headingCount: number;
  landmarks: { tag: string; count: number }[];
  imagesWithoutAlt: number;
  totalImages: number;
  schemaTypes: string[];
  faqSchemaCount: number;
  learningResourceCount: number;
  hasSearchAction: boolean;
  hasLlmsTxtLink: boolean;
  rawSchemaJson: string;
}

export type FaqCategory = 'All' | 'PYQs & Papers' | 'Books & Notes' | 'Account & PDFs' | 'Exam Syllabus';

export interface FaqItem {
  question: string;
  answer: string;
  supportingDetail: string;
  category: Exclude<FaqCategory, 'All'>;
  keywords: string[];
}
