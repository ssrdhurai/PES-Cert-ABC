import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  Flag,
  History,
  Image as ImageIcon,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { pesDataService } from '../../services/pesDataService';
import {
  AdminUser,
  AuditLogEntry,
  AuthSession,
  CategoryType,
  ErrorReport,
  InstituteProgressGroup,
  Question,
} from '../../types/simulator';
import { McqEditorModal } from './McqEditorModal';

interface AdminDashboardProps {
  session: AuthSession;
  questions: Question[];
  onRefreshQuestions: () => Promise<void>;
  onLogout: () => void;
  onNavigateHome: () => void;
}

type AdminTab = 'overview' | 'progress' | 'curriculum' | 'reports' | 'branding' | 'admins' | 'audit';

function accuracyBadge(attempted: number, accuracy: number): string {
  if (attempted === 0) return 'bg-slate-100 text-slate-600 border-slate-200';
  if (accuracy >= 75) return 'bg-green-100 text-green-800 border-green-300';
  if (accuracy >= 50) return 'bg-amber-100 text-amber-800 border-amber-300';
  return 'bg-red-100 text-red-800 border-red-300';
}

export function AdminDashboard({
  session,
  questions,
  onRefreshQuestions,
  onLogout,
  onNavigateHome,
}: AdminDashboardProps) {
  const isSuperAdmin = session.role === 'super_admin';
  const [activeTab, setActiveTab] = useState<AdminTab>(
    isSuperAdmin ? 'overview' : 'progress'
  );

  const [reports, setReports] = useState<ErrorReport[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  // Cadet Progress tab state (grouped by Institute)
  const [instituteGroups, setInstituteGroups] = useState<InstituteProgressGroup[]>([]);
  const [expandedInstitutes, setExpandedInstitutes] = useState<Record<string, boolean>>({});
  const [progressLoading, setProgressLoading] = useState(false);
  const [progressSearch, setProgressSearch] = useState('');
  const [progressCat, setProgressCat] = useState<'ALL' | CategoryType>('ALL');
  const [progressSubj, setProgressSubj] = useState('ALL');
  const [progressChap, setProgressChap] = useState('ALL');
  const [expandedCadetId, setExpandedCadetId] = useState<number | null>(null);

  // Curriculum filters
  const [catFilter, setCatFilter] = useState<CategoryType>('PI');
  const [subjFilter, setSubjFilter] = useState<string>('ALL');
  const [searchText, setSearchText] = useState('');

  // Modal state
  const [editingQuestion, setEditingQuestion] = useState<Question | undefined>(undefined);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [resolvingReportId, setResolvingReportId] = useState<string | null>(null);

  // Create Admin form state
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminUser, setNewAdminUser] = useState('');
  const [newAdminPass, setNewAdminPass] = useState('');
  const [adminMsg, setAdminMsg] = useState<string | null>(null);

  // Center Logo branding state
  const [centerLogoUrl, setCenterLogoUrl] = useState<string>('/assets/logo.png');
  const [pendingLogoData, setPendingLogoData] = useState<string | null>(null);
  const [logoStatus, setLogoStatus] = useState<string | null>(null);
  const [logoSaving, setLogoSaving] = useState(false);

  const reloadAdminMeta = useCallback(async () => {
    try {
      const [rpts, logo] = await Promise.all([
        pesDataService.getErrorReports(),
        pesDataService.getCenterLogo(),
      ]);
      setReports(rpts);
      setCenterLogoUrl(logo);
      if (isSuperAdmin) {
        const [adms, logs] = await Promise.all([
          pesDataService.getAdminUsers(),
          pesDataService.getAuditLogs(),
        ]);
        setAdmins(adms);
        setAuditLogs(logs);
      }
    } catch {
      // Non-fatal
    }
  }, [isSuperAdmin]);

  const loadCadetProgress = useCallback(async () => {
    setProgressLoading(true);
    try {
      const res = await pesDataService.getAdminCadetProgress({
        search: progressSearch.trim(),
        category: progressCat,
        subject: progressSubj,
        chapter: progressChap,
      });
      const groups = res.institutes ?? [];
      setInstituteGroups(groups);
      // Auto-expand first institute if none expanded yet
      setExpandedInstitutes((prev) => {
        if (Object.keys(prev).length > 0 || groups.length === 0) return prev;
        return { [groups[0].instituteName]: true };
      });
    } catch {
      // Non-fatal
    } finally {
      setProgressLoading(false);
    }
  }, [progressSearch, progressCat, progressSubj, progressChap]);

  useEffect(() => {
    void reloadAdminMeta();
  }, [reloadAdminMeta]);

  useEffect(() => {
    if (activeTab === 'progress') {
      void loadCadetProgress();
    }
  }, [activeTab, loadCadetProgress]);

  // Scope enforcement
  const scopedQuestions = useMemo(() => {
    if (session.scope === 'ALL') return questions;
    return questions.filter((q) => q.category === session.scope);
  }, [questions, session.scope]);

  const scopedReports = useMemo(() => {
    if (session.scope === 'ALL') return reports;
    return reports.filter((r) => r.category === session.scope);
  }, [reports, session.scope]);

  const openReportCount = scopedReports.filter((r) => r.status === 'open').length;

  const existingSubjectsByCat = useMemo(() => {
    const pi = new Set<string>();
    const ano = new Set<string>();
    for (const q of questions) {
      if (q.category === 'PI') pi.add(q.subject);
      else ano.add(q.subject);
    }
    return { PI: Array.from(pi), ANO: Array.from(ano) };
  }, [questions]);

  const scopedSubjectOptions = useMemo(() => {
    if (progressCat === 'PI') return existingSubjectsByCat.PI;
    if (progressCat === 'ANO') return existingSubjectsByCat.ANO;
    return Array.from(new Set([...existingSubjectsByCat.PI, ...existingSubjectsByCat.ANO]));
  }, [progressCat, existingSubjectsByCat]);

  const scopedChapterOptions = useMemo(() => {
    const set = new Set<string>();
    for (const q of scopedQuestions) {
      if (
        (progressCat === 'ALL' || q.category === progressCat) &&
        (progressSubj === 'ALL' || q.subject === progressSubj)
      ) {
        set.add(q.chapter);
      }
    }
    return Array.from(set);
  }, [scopedQuestions, progressCat, progressSubj]);

  const filteredQuestions = useMemo(() => {
    const effectiveCat = session.scope === 'ALL' ? catFilter : session.scope;
    const qLower = searchText.trim().toLowerCase();
    return scopedQuestions.filter((q) => {
      if (q.category !== effectiveCat) return false;
      if (subjFilter !== 'ALL' && q.subject !== subjFilter) return false;
      if (
        qLower &&
        !`${q.id} ${q.question} ${q.chapter} ${q.subject}`.toLowerCase().includes(qLower)
      ) {
        return false;
      }
      return true;
    });
  }, [scopedQuestions, session.scope, catFilter, subjFilter, searchText]);

  const handleSaveMcq = async (saved: Question, isNew: boolean) => {
    await pesDataService.upsertQuestion(saved, isNew);
    if (resolvingReportId) {
      await pesDataService.resolveErrorReport(resolvingReportId);
      setResolvingReportId(null);
    }
    setIsEditorOpen(false);
    setEditingQuestion(undefined);
    await onRefreshQuestions();
    await reloadAdminMeta();
  };

  const handleDeleteMcq = async (q: Question) => {
    await pesDataService.deleteQuestion(q);
    await onRefreshQuestions();
    await reloadAdminMeta();
  };

  const handleResolveReportOnly = async (reportId: string) => {
    await pesDataService.resolveErrorReport(reportId);
    await reloadAdminMeta();
  };

  const handleEditFromReport = (report: ErrorReport) => {
    const target = scopedQuestions.find((q) => q.id === report.questionId);
    if (!target) return;
    setEditingQuestion(target);
    setResolvingReportId(report.id);
    setIsEditorOpen(true);
  };

  const handleExportJson = () => {
    const exportPayload = questions.map(({ searchBlob: _sb, ...rest }) => rest);
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'questions.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminMsg(null);
    try {
      const created = await pesDataService.createAdminUser({
        displayName: newAdminName,
        username: newAdminUser,
        password: newAdminPass,
      });
      setNewAdminName('');
      setNewAdminUser('');
      setNewAdminPass('');
      setAdminMsg(`Created Admin @${created.username}`);
      await reloadAdminMeta();
    } catch (err) {
      setAdminMsg(err instanceof Error ? err.message : 'Failed to create admin.');
    }
  };

  const piCount = questions.filter((q) => q.category === 'PI').length;
  const anoCount = questions.filter((q) => q.category === 'ANO').length;

  return (
    <div className="min-h-screen bg-[#F5F1E6] text-slate-900">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#D32F2F] via-[#B45309] to-[#0288D1]" />

      {/* Top Navigation */}
      <header className="bg-white border-b border-[#E5DFD3] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img src="/assets/logo.png" alt="10T Logo" className="h-10 w-auto object-contain" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900">
                  PES Admin Portal
                </h1>
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                    isSuperAdmin
                      ? 'bg-red-50 text-[#D32F2F] border-red-200'
                      : 'bg-indigo-50 text-[#1A237E] border-indigo-200'
                  }`}
                >
                  {isSuperAdmin ? 'SUPER ADMIN' : 'ADMIN (PI + ANO)'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Signed in as <strong>{session.displayName}</strong> (@{session.username})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Cadet Simulator
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>

        {/* Role Tabs */}
        <div className="max-w-6xl mx-auto px-4 flex items-center gap-1 overflow-x-auto">
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'overview'
                  ? 'border-[#D32F2F] text-[#D32F2F]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Overview &amp; Export
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('progress')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'progress'
                ? 'border-[#1A237E] text-[#1A237E]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Award className="w-4 h-4" />
            Cadet Progress
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('curriculum')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'curriculum'
                ? 'border-[#1A237E] text-[#1A237E]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Curriculum &amp; MCQs ({scopedQuestions.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'reports'
                ? 'border-amber-600 text-amber-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Flag className="w-4 h-4" />
            Flagged Questions
            {openReportCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                {openReportCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('branding')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'branding'
                ? 'border-[#1A237E] text-[#1A237E]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            Center Logo
          </button>
          {isSuperAdmin && (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('admins')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'admins'
                    ? 'border-[#1A237E] text-[#1A237E]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Users className="w-4 h-4" />
                Admin Accounts ({admins.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('audit')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'audit'
                    ? 'border-[#1A237E] text-[#1A237E]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <History className="w-4 h-4" />
                Audit Logs ({auditLogs.length})
              </button>
            </>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* SUPER ADMIN OVERVIEW */}
        {activeTab === 'overview' && isSuperAdmin && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-[#E5DFD3] rounded-xl p-4">
                <div className="text-xs font-semibold text-slate-500 uppercase">Total MCQs</div>
                <div className="mt-1 text-2xl font-extrabold font-mono-nums text-slate-900">
                  {questions.length.toLocaleString()}
                </div>
              </div>
              <div className="bg-white border border-[#E5DFD3] rounded-xl p-4">
                <div className="text-xs font-semibold text-[#1A237E] uppercase">PI Subjects</div>
                <div className="mt-1 text-2xl font-extrabold font-mono-nums text-slate-900">
                  {piCount.toLocaleString()}
                </div>
              </div>
              <div className="bg-white border border-[#E5DFD3] rounded-xl p-4">
                <div className="text-xs font-semibold text-[#0288D1] uppercase">ANO Subjects</div>
                <div className="mt-1 text-2xl font-extrabold font-mono-nums text-slate-900">
                  {anoCount.toLocaleString()}
                </div>
              </div>
              <div className="bg-white border border-[#E5DFD3] rounded-xl p-4">
                <div className="text-xs font-semibold text-amber-700 uppercase">Open Reports</div>
                <div className="mt-1 text-2xl font-extrabold font-mono-nums text-slate-900">
                  {openReportCount}
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E5DFD3] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Export Live Question Bank
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Download the merged <code>questions.json</code> including all Admin edits and new MCQs.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#1A237E] text-white hover:bg-indigo-950 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Export questions.json
              </button>
            </div>
          </div>
        )}

        {/* CADET PROGRESS TAB */}
        {activeTab === 'progress' && (
          <div className="space-y-4">
            <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 flex-1">
                <div className="relative flex-1 min-w-[210px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={progressSearch}
                    onChange={(e) => setProgressSearch(e.target.value)}
                    placeholder="Search Name, Regt No., or Institute..."
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <select
                  value={progressCat}
                  onChange={(e) => {
                    setProgressCat(e.target.value as 'ALL' | CategoryType);
                    setProgressSubj('ALL');
                    setProgressChap('ALL');
                  }}
                  aria-label="Filter progress by Category"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-semibold"
                >
                  <option value="ALL">All (PI &amp; ANO)</option>
                  <option value="PI">PI Subjects</option>
                  <option value="ANO">ANO Subjects</option>
                </select>

                <select
                  value={progressSubj}
                  onChange={(e) => {
                    setProgressSubj(e.target.value);
                    setProgressChap('ALL');
                  }}
                  aria-label="Filter progress by Subject"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="ALL">All Subjects</option>
                  {scopedSubjectOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                <select
                  value={progressChap}
                  onChange={(e) => setProgressChap(e.target.value)}
                  aria-label="Filter progress by Chapter"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white max-w-[220px]"
                >
                  <option value="ALL">All Chapters</option>
                  {scopedChapterOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void loadCadetProgress()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${progressLoading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void pesDataService.exportAdminProgressCsv({
                      search: progressSearch.trim(),
                      category: progressCat,
                      subject: progressSubj,
                      chapter: progressChap,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#1A237E] text-white hover:bg-indigo-950 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Progress (CSV)
                </button>
                {isSuperAdmin && instituteGroups.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          !window.confirm(
                            'Reset practice progress for ALL cadets while keeping their accounts and login credentials?'
                          )
                        ) {
                          return;
                        }
                        void pesDataService
                          .clearAllCadetProgress('progress_only')
                          .then(() => Promise.all([loadCadetProgress(), reloadAdminMeta()]));
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset All Progress
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          !window.confirm(
                            'Permanently delete ALL cadet accounts, credentials, and progress? This cannot be undone.'
                          )
                        ) {
                          return;
                        }
                        void pesDataService
                          .clearAllCadetProgress('full_accounts')
                          .then(() => Promise.all([loadCadetProgress(), reloadAdminMeta()]));
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-red-300 bg-red-50 text-red-700 hover:bg-red-100 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete All Accounts
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Institute-Wise Grouped Progress */}
            {instituteGroups.length === 0 ? (
              <div className="bg-white border border-[#E5DFD3] rounded-xl p-8 text-center text-sm text-slate-500">
                No cadet progress records match the current filter.
              </div>
            ) : (
              <div className="space-y-3.5">
                {instituteGroups.map((group) => {
                  const isInstExpanded = Boolean(expandedInstitutes[group.instituteName]);
                  return (
                    <div
                      key={group.instituteName}
                      className="bg-white border border-[#E5DFD3] rounded-xl overflow-hidden shadow-xs"
                    >
                      {/* Institute Accordion Header */}
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedInstitutes((prev) => ({
                            ...prev,
                            [group.instituteName]: !prev[group.instituteName],
                          }))
                        }
                        className="w-full px-4 py-3.5 bg-slate-50/80 hover:bg-slate-100/80 flex flex-wrap items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {isInstExpanded ? (
                            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                          )}
                          <Building2 className="w-4 h-4 text-[#1A237E] shrink-0" />
                          <span className="text-sm sm:text-base font-bold text-slate-900 truncate">
                            {group.instituteName}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-[#1A237E] border border-indigo-200 shrink-0">
                            {group.totalCadets} Cadet{group.totalCadets === 1 ? '' : 's'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs font-mono-nums">
                          <span className="text-slate-600">
                            Attempted: <strong className="text-slate-900">{group.attempted}</strong>
                          </span>
                          <span className="text-green-700">
                            Correct: <strong>{group.correct}</strong>
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-md font-bold border ${accuracyBadge(
                              group.attempted,
                              group.accuracy
                            )}`}
                          >
                            Avg Accuracy: {group.accuracy.toFixed(group.attempted === 0 ? 0 : 1)}%
                          </span>
                        </div>
                      </button>

                      {/* Cadets inside this Institute */}
                      {isInstExpanded && (
                        <div className="overflow-x-auto border-t border-slate-200">
                          <table className="w-full text-left text-xs sm:text-sm">
                            <thead className="bg-slate-50/60 border-b border-slate-200 text-slate-600">
                              <tr>
                                <th className="px-4 py-2.5 font-semibold w-8"></th>
                                <th className="px-4 py-2.5 font-semibold">Cadet Name</th>
                                <th className="px-4 py-2.5 font-semibold">Regt No.</th>
                                <th className="px-4 py-2.5 font-semibold text-right">Attempted</th>
                                <th className="px-4 py-2.5 font-semibold text-right">Correct</th>
                                <th className="px-4 py-2.5 font-semibold text-right">Accuracy %</th>
                                <th className="px-4 py-2.5 font-semibold text-right">Last Practiced</th>
                                <th className="px-4 py-2.5 font-semibold text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {group.cadets.map((c) => {
                                const isExpanded = expandedCadetId === c.id;
                                return (
                                  <Fragment key={c.id}>
                                    <tr
                                      onClick={() => setExpandedCadetId(isExpanded ? null : c.id)}
                                      className="hover:bg-slate-50/80 cursor-pointer"
                                    >
                                      <td className="px-4 py-3 text-slate-400">
                                        {isExpanded ? (
                                          <ChevronDown className="w-4 h-4" />
                                        ) : (
                                          <ChevronRight className="w-4 h-4" />
                                        )}
                                      </td>
                                      <td className="px-4 py-3 font-semibold text-slate-900">
                                        {c.name}
                                        <div className="text-[11px] font-normal text-slate-500">
                                          {c.unit}
                                        </div>
                                      </td>
                                      <td className="px-4 py-3 font-mono-nums font-bold text-slate-700">
                                        {c.regtNo}
                                      </td>
                                      <td className="px-4 py-3 text-right font-mono-nums">
                                        {c.overall.attempted}
                                      </td>
                                      <td className="px-4 py-3 text-right font-mono-nums text-green-700 font-semibold">
                                        {c.overall.correct}
                                      </td>
                                      <td className="px-4 py-3 text-right">
                                        <span
                                          className={`inline-block px-2 py-0.5 rounded-md text-xs font-bold font-mono-nums border ${accuracyBadge(
                                            c.overall.attempted,
                                            c.overall.accuracy
                                          )}`}
                                        >
                                          {c.overall.accuracy.toFixed(
                                            c.overall.attempted === 0 ? 0 : 1
                                          )}
                                          %
                                        </span>
                                      </td>
                                      <td className="px-4 py-3 text-right text-xs text-slate-500 font-mono-nums">
                                        {new Date(c.lastActive).toLocaleString()}
                                      </td>
                                      <td
                                        className="px-4 py-3 text-right whitespace-nowrap"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <div className="inline-flex items-center gap-1.5">
                                          <button
                                            type="button"
                                            title="Delete only this cadet's progress (keep account & PIN)"
                                            onClick={() => {
                                              if (
                                                !window.confirm(
                                                  `Delete only the practice progress for ${c.name} (${c.regtNo})? Their account and PIN will be retained.`
                                                )
                                              ) {
                                                return;
                                              }
                                              void pesDataService
                                                .clearSingleCadet(c.id, 'progress_only')
                                                .then(() =>
                                                  Promise.all([loadCadetProgress(), reloadAdminMeta()])
                                                );
                                            }}
                                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 cursor-pointer"
                                          >
                                            <RotateCcw className="w-3 h-3" />
                                            Reset Progress
                                          </button>
                                          <button
                                            type="button"
                                            title="Delete this cadet's account and progress"
                                            onClick={() => {
                                              if (
                                                !window.confirm(
                                                  `Permanently delete ${c.name} (${c.regtNo}) account and all progress?`
                                                )
                                              ) {
                                                return;
                                              }
                                              void pesDataService
                                                .clearSingleCadet(c.id, 'full_account')
                                                .then(() =>
                                                  Promise.all([loadCadetProgress(), reloadAdminMeta()])
                                                );
                                            }}
                                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 cursor-pointer"
                                          >
                                            <Trash2 className="w-3 h-3" />
                                            Delete
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                    {isExpanded && (
                                      <tr key={`${c.id}-detail`} className="bg-slate-50/70">
                                        <td colSpan={8} className="px-6 py-4 space-y-4">
                                          {c.overall.attempted === 0 ? (
                                            <p className="text-xs text-slate-500">
                                              No attempts recorded yet for this cadet.
                                            </p>
                                          ) : (
                                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                                                <div className="px-3 py-2 bg-slate-100 text-xs font-bold text-slate-700">
                                                  Subject-wise Breakdown (PI &amp; ANO)
                                                </div>
                                                <div className="divide-y divide-slate-100 text-xs">
                                                  {c.subjects.map((s) => (
                                                    <div
                                                      key={`${s.category}-${s.subject}`}
                                                      className="px-3 py-2 flex items-center justify-between gap-2"
                                                    >
                                                      <span>
                                                        <strong className="text-slate-700">
                                                          {s.category}
                                                        </strong>{' '}
                                                        • {s.subject}
                                                      </span>
                                                      <span className="font-mono-nums">
                                                        {s.correct}/{s.attempted} (
                                                        <strong>{s.accuracy.toFixed(1)}%</strong>)
                                                      </span>
                                                    </div>
                                                  ))}
                                                </div>
                                              </div>

                                              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                                                <div className="px-3 py-2 bg-slate-100 text-xs font-bold text-slate-700">
                                                  Chapter-wise Breakdown
                                                </div>
                                                <div className="divide-y divide-slate-100 text-xs max-h-60 overflow-y-auto">
                                                  {c.chapters.map((ch) => (
                                                    <div
                                                      key={`${ch.category}-${ch.subject}-${ch.chapter}`}
                                                      className="px-3 py-2 flex items-center justify-between gap-2"
                                                    >
                                                      <span className="truncate" title={ch.chapter}>
                                                        {ch.chapter}
                                                      </span>
                                                      <span className="font-mono-nums shrink-0">
                                                        {ch.correct}/{ch.attempted} (
                                                        <strong>{ch.accuracy.toFixed(1)}%</strong>)
                                                      </span>
                                                    </div>
                                                  ))}
                                                </div>
                                              </div>
                                            </div>
                                          )}
                                        </td>
                                      </tr>
                                    )}
                                  </Fragment>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* CURRICULUM & MCQS */}
        {activeTab === 'curriculum' && (
          <div className="space-y-4">
            <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 flex-1">
                {session.scope === 'ALL' && (
                  <select
                    value={catFilter}
                    onChange={(e) => {
                      setCatFilter(e.target.value as CategoryType);
                      setSubjFilter('ALL');
                    }}
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-semibold"
                  >
                    <option value="PI">PI Subjects</option>
                    <option value="ANO">ANO Subjects</option>
                  </select>
                )}

                <select
                  value={subjFilter}
                  onChange={(e) => setSubjFilter(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="ALL">All Subjects</option>
                  {(existingSubjectsByCat[session.scope === 'ALL' ? catFilter : session.scope] ?? []).map(
                    (s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    )
                  )}
                </select>

                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder="Filter by ID, question, or chapter..."
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              {isSuperAdmin ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingQuestion(undefined);
                    setResolvingReportId(null);
                    setIsEditorOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-[#1A237E] text-white hover:bg-indigo-950 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add MCQ
                </button>
              ) : (
                <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                  View Only
                </span>
              )}
            </div>

            <div className="text-xs text-slate-500">
              Showing <strong className="font-mono-nums">{Math.min(filteredQuestions.length, 50)}</strong> of{' '}
              <strong className="font-mono-nums">{filteredQuestions.length}</strong> matching MCQs
            </div>

            <div className="space-y-2.5">
              {filteredQuestions.slice(0, 50).map((q) => (
                <div
                  key={q.id}
                  className="bg-white border border-[#E5DFD3] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono-nums font-bold text-slate-700">{q.id}</span>
                      <span className="text-slate-400">•</span>
                      <span className="font-semibold text-slate-600">{q.subject}</span>
                      <span className="text-slate-400">•</span>
                      <span className="text-slate-500 truncate">{q.chapter}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">{q.question}</p>
                    <p className="text-xs text-green-700 font-medium">
                      Answer: {q.correctAnswerText}
                    </p>
                  </div>

                  {isSuperAdmin && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingQuestion(q);
                          setResolvingReportId(null);
                          setIsEditorOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteMcq(q)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* FLAGGED QUESTIONS */}
        {activeTab === 'reports' && (
          <div className="space-y-3">
            {scopedReports.length === 0 ? (
              <div className="bg-white border border-[#E5DFD3] rounded-xl p-8 text-center text-sm text-slate-500">
                No cadet error reports in your scope yet.
              </div>
            ) : (
              scopedReports.map((r) => (
                <div
                  key={r.id}
                  className="bg-white border border-[#E5DFD3] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          r.status === 'open'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-green-100 text-green-800'
                        }`}
                      >
                        {r.status.toUpperCase()}
                      </span>
                      <span className="font-mono-nums font-bold text-slate-700">
                        {r.questionId}
                      </span>
                      <span className="font-semibold text-slate-600">{r.issueType}</span>
                      <span className="text-slate-400">•</span>
                      <span className="text-slate-500">
                        {r.category} / {r.subject}
                      </span>
                      {r.reportedBy && (
                        <span className="text-slate-400 font-mono-nums">by {r.reportedBy}</span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-slate-900">{r.questionPreview}</p>
                    {r.notes && (
                      <p className="text-xs text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded border border-slate-200">
                        Cadet note: {r.notes}
                      </p>
                    )}
                    {r.resolvedBy && (
                      <p className="text-[11px] text-green-700">
                        Resolved by @{r.resolvedBy}
                      </p>
                    )}
                  </div>

                  {r.status === 'open' &&
                    (isSuperAdmin ? (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditFromReport(r)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#1A237E] text-white hover:bg-indigo-950 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit MCQ &amp; Resolve
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleResolveReportOnly(r.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-green-300 text-green-700 hover:bg-green-50 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark Resolved
                        </button>
                      </div>
                    ) : (
                      <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                        View Only
                      </span>
                    ))}
                </div>
              ))
            )}
          </div>
        )}

        {/* CENTER LOGO BRANDING */}
        {activeTab === 'branding' && (
          <div className="bg-white border border-[#E5DFD3] rounded-xl p-6 space-y-6">
            <div>
              <h2 className="text-base font-bold text-slate-900">Portal Center Logo</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Update the main center emblem displayed above PadhiOrugallu Exam Simulator. The smaller top-left 10T emblem remains permanently fixed.
              </p>
            </div>

            {logoStatus && (
              <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-xs font-semibold text-sky-900">
                {logoStatus}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="p-4 rounded-xl bg-[#F5F1E6] border border-[#E5DFD3] flex flex-col items-center justify-center gap-2 text-center">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Fixed Top-Left Emblem (Locked)
                </span>
                <img
                  src="/assets/logo.png"
                  alt="Fixed 10T Emblem"
                  className="h-14 w-auto object-contain"
                />
              </div>

              <div className="p-4 rounded-xl bg-[#F5F1E6] border border-[#E5DFD3] flex flex-col items-center justify-center gap-2 text-center">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#1A237E]">
                  Active Center Logo Preview
                </span>
                <img
                  src={pendingLogoData ?? centerLogoUrl}
                  alt="Center Logo Preview"
                  className="h-24 w-auto object-contain"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer">
                <Upload className="w-4 h-4" />
                Choose Image (PNG/JPEG/WebP)
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 2 * 1024 * 1024) {
                      setLogoStatus('Image must be smaller than 2 MB.');
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') {
                        setPendingLogoData(reader.result);
                        setLogoStatus('Preview ready. Click "Save Center Logo" to publish.');
                      }
                    };
                    reader.readAsDataURL(file);
                  }}
                />
              </label>

              <button
                type="button"
                disabled={!pendingLogoData || logoSaving}
                onClick={() => {
                  if (!pendingLogoData) return;
                  setLogoSaving(true);
                  void pesDataService
                    .updateCenterLogo(pendingLogoData)
                    .then((savedUrl) => {
                      setCenterLogoUrl(savedUrl);
                      setPendingLogoData(null);
                      setLogoStatus('Center logo updated and published live!');
                      return reloadAdminMeta();
                    })
                    .catch((err) => {
                      setLogoStatus(err instanceof Error ? err.message : 'Failed to update logo.');
                    })
                    .finally(() => setLogoSaving(false));
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-[#1A237E] text-white hover:bg-indigo-950 disabled:opacity-50 cursor-pointer"
              >
                Save Center Logo
              </button>

              <button
                type="button"
                disabled={logoSaving}
                onClick={() => {
                  setLogoSaving(true);
                  void pesDataService
                    .updateCenterLogo('')
                    .then((savedUrl) => {
                      setCenterLogoUrl(savedUrl);
                      setPendingLogoData(null);
                      setLogoStatus('Center logo reset to default 10T emblem.');
                      return reloadAdminMeta();
                    })
                    .finally(() => setLogoSaving(false));
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reset to Default
              </button>
            </div>
          </div>
        )}

        {/* SUPER ADMIN: ADMIN ACCOUNTS */}
        {activeTab === 'admins' && isSuperAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={(e) => void handleCreateAdmin(e)}
              className="lg:col-span-5 bg-white border border-[#E5DFD3] rounded-xl p-5 space-y-3.5 h-fit"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <UserPlus className="w-4 h-4 text-[#1A237E]" />
                Provision New Admin
              </div>
              {adminMsg && (
                <div className="p-2.5 rounded-lg bg-sky-50 border border-sky-200 text-xs font-semibold text-sky-900">
                  {adminMsg}
                </div>
              )}
              <input
                type="text"
                required
                value={newAdminName}
                onChange={(e) => setNewAdminName(e.target.value)}
                placeholder="Display Name (e.g., Maj. Sharma)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                required
                value={newAdminUser}
                onChange={(e) => setNewAdminUser(e.target.value)}
                placeholder="Username (e.g., ano_sharma)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="password"
                required
                value={newAdminPass}
                onChange={(e) => setNewAdminPass(e.target.value)}
                placeholder="Initial Password"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="w-full py-2 px-4 rounded-xl text-sm font-semibold bg-[#1A237E] text-white hover:bg-indigo-950 cursor-pointer"
              >
                Create Admin Account
              </button>
            </form>

            <div className="lg:col-span-7 space-y-2.5">
              {admins.map((adm) => (
                <div
                  key={adm.id}
                  className="bg-white border border-[#E5DFD3] rounded-xl p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-slate-500" />
                      <span className="text-sm font-bold text-slate-900">{adm.displayName}</span>
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-700">
                        {adm.role === 'super_admin' ? 'SUPER ADMIN' : 'ADMIN (PI + ANO)'}
                      </span>
                      {!adm.active && (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-red-100 text-red-700">
                          DEACTIVATED
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 font-mono-nums mt-0.5">
                      @{adm.username}
                    </div>
                  </div>

                  {adm.role !== 'super_admin' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          void pesDataService.toggleAdminActive(adm.id).then(reloadAdminMeta);
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        {adm.active ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void pesDataService.deleteAdminUser(adm.id).then(reloadAdminMeta);
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SUPER ADMIN: AUDIT LOGS */}
        {activeTab === 'audit' && isSuperAdmin && (
          <div className="bg-white border border-[#E5DFD3] rounded-xl overflow-hidden">
            {auditLogs.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No admin actions recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded font-bold bg-slate-100 text-slate-700">
                          {log.action}
                        </span>
                        <span className="font-semibold text-slate-900">@{log.actorUsername}</span>
                        <span className="text-slate-400">•</span>
                        <span className="font-mono-nums text-slate-600">{log.targetId}</span>
                      </div>
                      <p className="text-slate-600">{log.details}</p>
                    </div>
                    <span className="font-mono-nums text-slate-400">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {isSuperAdmin && isEditorOpen && (
        <McqEditorModal
          initialQuestion={editingQuestion}
          allowedScope={session.scope}
          existingSubjectsByCat={existingSubjectsByCat}
          onClose={() => {
            setIsEditorOpen(false);
            setEditingQuestion(undefined);
            setResolvingReportId(null);
          }}
          onSave={(q, isNew) => void handleSaveMcq(q, isNew)}
        />
      )}
    </div>
  );
}
