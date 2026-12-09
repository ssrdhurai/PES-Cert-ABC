import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminLogin } from './components/admin/AdminLogin';
import { CadetLogin } from './components/CadetLogin';
import { CadetProgressModal } from './components/CadetProgressModal';
import { FilterSearchBar } from './components/FilterSearchBar';
import { FlashcardStage } from './components/FlashcardStage';
import { Header } from './components/Header';
import { StatsBar } from './components/StatsBar';
import { useSimulatorState } from './hooks/useSimulatorState';
import { pesDataService } from './services/pesDataService';
import { AuthSession, CadetAuthSession } from './types/simulator';

export default function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);
  const [adminSession, setAdminSession] = useState<AuthSession | null>(() =>
    pesDataService.getAdminSession()
  );
  const [cadetSession, setCadetSession] = useState<CadetAuthSession | null>(() =>
    pesDataService.getCadetSession()
  );
  const [showMyProgress, setShowMyProgress] = useState(false);

  const {
    isLoading,
    error,
    reloadDataset,
    questions,
    totalDatasetCount,
    state,
    subjectsForCategory,
    chaptersForSubject,
    isSearchActive,
    activeDeck,
    stats,
    setCategory,
    setSelectedSubject,
    setSelectedChapter,
    setSearchQuery,
    selectOption,
    toggleFlip,
    goToIndex,
    nextCard,
    prevCard,
    resetSession,
    restoreLastAttempt,
  } = useSimulatorState();

  // If cadet returns after leaving the portal (or on another device), resume from backend lastAttempt + attemptedAnswers
  useEffect(() => {
    if (!cadetSession || questions.length === 0) return;
    if (Object.keys(state.answers).length === 0 && state.currentIndex === 0) {
      void pesDataService.getCadetResume().then((payload) => {
        if (payload) {
          restoreLastAttempt(payload.lastAttempt, payload.attemptedAnswers);
        }
      });
    }
  }, [cadetSession?.token, questions.length]);

  const navigate = useCallback((to: string) => {
    if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
      setPathname(to);
    }
  }, []);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Unauthorized URL Access guard: /admin* without valid session -> /admin/login
  useEffect(() => {
    if (pathname.startsWith('/admin') && pathname !== '/admin/login' && !adminSession) {
      navigate('/admin/login');
    }
  }, [pathname, adminSession, navigate]);

  if (pathname === '/admin/login') {
    return (
      <AdminLogin
        onSuccess={(newSession) => {
          setAdminSession(newSession);
          navigate('/admin');
        }}
        onNavigateHome={() => navigate('/')}
      />
    );
  }

  if (pathname.startsWith('/admin') && adminSession) {
    return (
      <AdminDashboard
        session={adminSession}
        questions={questions}
        onRefreshQuestions={reloadDataset}
        onLogout={() => {
          pesDataService.logoutAdmin();
          setAdminSession(null);
          navigate('/admin/login');
        }}
        onNavigateHome={() => navigate('/')}
      />
    );
  }

  // Login Gate on / (Cadet OR Admin/Super Admin can enter the simulator)
  if (!cadetSession && !adminSession) {
    return (
      <CadetLogin
        onSuccess={(session) => {
          resetSession();
          setCadetSession(session);
          if (session.lastAttempt || session.attemptedAnswers) {
            restoreLastAttempt(session.lastAttempt, session.attemptedAnswers);
          }
        }}
        onNavigateAdmin={() => navigate('/admin/login')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F1E6] text-slate-900 flex flex-col">
      {/* Subtle Heritage Bronze & NCC Tri-Color Top Accent Bar */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#D32F2F] via-[#B45309] to-[#0288D1]" />

      {/* Active Cadet or Admin Top Bar */}
      <div className="bg-white/90 backdrop-blur-xs border-b border-[#E5DFD3]">
        <div className="max-w-4xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          {cadetSession ? (
            <>
              <div className="flex items-center gap-2 text-slate-700">
                <UserCheck className="w-4 h-4 text-[#1A237E]" />
                <span className="font-bold text-slate-900">{cadetSession.cadet.name}</span>
                <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono-nums font-semibold text-slate-700">
                  {cadetSession.cadet.regtNo}
                </span>
                <span className="text-slate-600 font-medium">
                  • {cadetSession.cadet.instituteName}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowMyProgress(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-semibold bg-indigo-50 text-[#1A237E] border border-indigo-200 hover:bg-indigo-100 transition-colors cursor-pointer"
                >
                  <Award className="w-3.5 h-3.5" />
                  My Progress
                </button>
                <button
                  type="button"
                  onClick={() => {
                    pesDataService.logoutCadet();
                    resetSession();
                    setCadetSession(null);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold text-slate-600 hover:text-red-700 hover:bg-red-50 border border-slate-200 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Logout
                </button>
              </div>
            </>
          ) : (
            adminSession && (
              <>
                <div className="flex items-center gap-2 text-slate-700">
                  <ShieldCheck className="w-4 h-4 text-[#D32F2F]" />
                  <span className="font-bold text-slate-900">{adminSession.displayName}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                      adminSession.role === 'super_admin'
                        ? 'bg-red-50 text-[#D32F2F] border-red-200'
                        : 'bg-indigo-50 text-[#1A237E] border-indigo-200'
                    }`}
                  >
                    {adminSession.role === 'super_admin' ? 'SUPER ADMIN' : 'ADMIN'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('/admin')}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-semibold bg-indigo-50 text-[#1A237E] border border-indigo-200 hover:bg-indigo-100 transition-colors cursor-pointer"
                  >
                    Admin Portal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      pesDataService.logoutAdmin();
                      resetSession();
                      setAdminSession(null);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold text-slate-600 hover:text-red-700 hover:bg-red-50 border border-slate-200 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Logout
                  </button>
                </div>
              </>
            )
          )}
        </div>
      </div>

      <div className="flex-1 w-full max-w-4xl mx-auto px-4 py-6 sm:py-8 space-y-5">
        <Header totalDatasetCount={totalDatasetCount} />

        {isLoading ? (
          <div className="bg-white border border-[#E5DFD3] rounded-2xl shadow-sm p-10 flex flex-col items-center justify-center gap-3 text-slate-600">
            <Loader2 className="w-8 h-8 animate-spin text-[#1A237E]" />
            <p className="text-sm font-medium">Loading PES Question Bank...</p>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex flex-col items-center text-center gap-3">
            <AlertTriangle className="w-8 h-8 text-red-600" />
            <div>
              <h2 className="text-base font-bold text-red-900">Failed to load question bank</h2>
              <p className="text-sm text-red-700 mt-1">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => void reloadDataset()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-red-600 text-white hover:bg-red-700 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Retry
            </button>
          </div>
        ) : (
          <>
            <StatsBar stats={stats} onReset={resetSession} />

            <FilterSearchBar
              category={state.category}
              selectedSubject={state.selectedSubject}
              selectedChapter={state.selectedChapter}
              searchQuery={state.searchQuery}
              subjects={subjectsForCategory}
              chapters={chaptersForSubject}
              isSearchActive={isSearchActive}
              matchCount={activeDeck.length}
              onCategoryChange={setCategory}
              onSubjectChange={setSelectedSubject}
              onChapterChange={setSelectedChapter}
              onSearchChange={setSearchQuery}
            />

            <FlashcardStage
              deck={activeDeck}
              currentIndex={state.currentIndex}
              isFlipped={state.isFlipped}
              answers={state.answers}
              searchQuery={state.searchQuery}
              onSelectOption={selectOption}
              onToggleFlip={() => toggleFlip()}
              onPrev={prevCard}
              onNext={nextCard}
              onClearSearch={() => setSearchQuery('')}
              onRestartChapter={() => goToIndex(0)}
            />
          </>
        )}
      </div>

      {/* Discreet Footer with Admin Login */}
      <footer className="max-w-4xl w-full mx-auto px-4 py-5 border-t border-[#E5DFD3] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>PadhiOrugallu Exam Simulator • 10 Telangana Bn NCC, Warangal Gp</span>
        <a
          href="/admin/login"
          onClick={(e) => {
            e.preventDefault();
            navigate(adminSession ? '/admin' : '/admin/login');
          }}
          className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 transition-colors"
        >
          <Lock className="w-3 h-3" />
          Admin Login
        </a>
      </footer>

      {showMyProgress && (
        <CadetProgressModal onClose={() => setShowMyProgress(false)} />
      )}
    </div>
  );
}
