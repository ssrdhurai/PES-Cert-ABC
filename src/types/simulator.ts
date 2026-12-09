export type CategoryType = 'PI' | 'ANO';

export type UserRole = 'super_admin' | 'admin';

export interface CadetProfile {
  id?: number;
  regtNo: string;
  name: string;
  instituteName: string;
  unit: string;
  lastActive: string;
}

export interface LastAttemptInfo {
  questionId: string;
  category: CategoryType;
  subject: string;
  chapter: string;
  selectedIndex: number;
  isCorrect: boolean;
}

export interface AttemptedAnswerEntry {
  selectedIndex: number;
  isCorrect: boolean;
}

export interface CadetResumePayload {
  lastAttempt: LastAttemptInfo | null;
  attemptedAnswers: Record<string, AttemptedAnswerEntry>;
}

export interface CadetAuthSession {
  token: string;
  cadet: CadetProfile;
  lastAttempt?: LastAttemptInfo | null;
  attemptedAnswers?: Record<string, AttemptedAnswerEntry>;
}

export interface ProgressMetric {
  attempted: number;
  correct: number;
  accuracy: number;
}

export interface SubjectProgress extends ProgressMetric {
  category: CategoryType;
  subject: string;
}

export interface ChapterProgress extends ProgressMetric {
  category: CategoryType;
  subject: string;
  chapter: string;
}

export interface CadetProgressData {
  cadet: CadetProfile;
  overall: ProgressMetric;
  subjects: SubjectProgress[];
  chapters: ChapterProgress[];
}

export interface AdminCadetProgressRow {
  id: number;
  regtNo: string;
  name: string;
  instituteName: string;
  unit: string;
  lastActive: string;
  overall: ProgressMetric;
  subjects: SubjectProgress[];
  chapters: ChapterProgress[];
}

export interface InstituteProgressGroup {
  instituteName: string;
  totalCadets: number;
  attempted: number;
  correct: number;
  accuracy: number;
  cadets: AdminCadetProgressRow[];
}

export interface AdminUser {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  scope: 'ALL' | CategoryType;
  active: boolean;
  createdAt: string;
}

export interface AuthSession {
  userId: string;
  username: string;
  displayName: string;
  role: UserRole;
  scope: 'ALL' | CategoryType;
  loginAt: number;
}

export type ReportIssueType =
  | 'Typo / OCR Error'
  | 'Wrong Answer Key'
  | 'Unclear Explanation'
  | 'Other';

export interface ErrorReport {
  id: string;
  questionId: string;
  category: CategoryType;
  subject: string;
  chapter: string;
  questionPreview: string;
  issueType: ReportIssueType;
  notes: string;
  status: 'open' | 'resolved';
  createdAt: string;
  resolvedBy?: string | null;
  resolvedAt?: string | null;
  reportedBy?: string | null;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorUsername: string;
  actorRole: UserRole;
  action:
    | 'CREATE_MCQ'
    | 'UPDATE_MCQ'
    | 'DELETE_MCQ'
    | 'RESOLVE_REPORT'
    | 'CREATE_ADMIN'
    | 'TOGGLE_ADMIN'
    | 'DELETE_ADMIN'
    | 'EXPORT_JSON';
  targetId: string;
  details: string;
}

export interface Question {
  id: string;
  category: CategoryType;
  subject: string;
  chapter: string;
  question: string;
  options: string[];
  correctIndex: number;
  correctAnswerText: string;
  explanation: string;
  sourcePage?: number;
  searchBlob?: string;
}

export interface AnswerRecord {
  selectedIndex: number;
  isCorrect: boolean;
  timestamp: number;
}

export interface ChapterMeta {
  name: string;
  count: number;
}

export interface SubjectMeta {
  name: string;
  totalQuestions: number;
  chapters: ChapterMeta[];
}

export type HierarchyMap = Record<CategoryType, SubjectMeta[]>;

export interface SessionStats {
  attempted: number;
  correct: number;
  accuracy: number;
}

export interface SimulatorState {
  category: CategoryType;
  selectedSubject: string;
  selectedChapter: string;
  searchQuery: string;
  currentIndex: number;
  isFlipped: boolean;
  answers: Record<string, AnswerRecord>;
}
