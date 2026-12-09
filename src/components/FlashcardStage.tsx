import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, SearchX } from 'lucide-react';
import { AnswerRecord, Question, ReportIssueType } from '../types/simulator';
import { pesDataService } from '../services/pesDataService';
import { Flashcard } from './Flashcard';
import { ReportIssueModal } from './ReportIssueModal';

interface FlashcardStageProps {
  deck: Question[];
  currentIndex: number;
  isFlipped: boolean;
  answers: Record<string, AnswerRecord>;
  searchQuery: string;
  onSelectOption: (questionId: string, optionIndex: number) => void;
  onToggleFlip: () => void;
  onPrev: () => void;
  onNext: () => void;
  onClearSearch: () => void;
  onRestartChapter: () => void;
}

export function FlashcardStage({
  deck,
  currentIndex,
  isFlipped,
  answers,
  searchQuery,
  onSelectOption,
  onToggleFlip,
  onPrev,
  onNext,
  onClearSearch,
  onRestartChapter,
}: FlashcardStageProps) {
  const [reportingQuestion, setReportingQuestion] = useState<Question | null>(null);
  const [reportToast, setReportToast] = useState(false);

  const currentQuestion = deck[currentIndex] ?? null;
  const totalCards = deck.length;
  const progressPercent = totalCards > 0 ? Math.round(((currentIndex + 1) / totalCards) * 100) : 0;

  const handleReportSubmit = async (issueType: ReportIssueType, notes: string) => {
    if (!reportingQuestion) return;
    await pesDataService.submitErrorReport(reportingQuestion, issueType, notes);
    setReportingQuestion(null);
    setReportToast(true);
    window.setTimeout(() => setReportToast(false), 2600);
  };

  // Keyboard shortcuts: 1-4 / A-D to pick option, Space to flip, Left/Right to navigate
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') {
        return;
      }

      if (!currentQuestion) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onPrev();
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        onNext();
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (answers[currentQuestion.id]) {
          onToggleFlip();
        }
        return;
      }

      const keyLower = e.key.toLowerCase();
      let optionIdx: number | null = null;
      if (['1', '2', '3', '4', '5'].includes(keyLower)) {
        optionIdx = Number(keyLower) - 1;
      } else if (['a', 'b', 'c', 'd', 'e'].includes(keyLower)) {
        optionIdx = keyLower.charCodeAt(0) - 97;
      }

      if (optionIdx !== null && optionIdx < currentQuestion.options.length) {
        onSelectOption(currentQuestion.id, optionIdx);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentQuestion, answers, onNext, onPrev, onSelectOption, onToggleFlip]);

  if (totalCards === 0) {
    return (
      <main className="bg-white border border-slate-200 rounded-2xl shadow-xs p-8 sm:p-12 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
          <SearchX className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-slate-900">
            No questions matched &ldquo;{searchQuery.trim()}&rdquo;
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Try shorter keywords like &ldquo;Compass&rdquo;, &ldquo;INSAS&rdquo;, &ldquo;Kargil&rdquo;, or &ldquo;DGCA&rdquo;.
          </p>
        </div>
        <button
          type="button"
          onClick={onClearSearch}
          className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#1A237E] text-white hover:bg-indigo-950 transition-colors cursor-pointer"
        >
          Clear Search &amp; Return to Chapter
        </button>
      </main>
    );
  }

  if (!currentQuestion) return null;

  const isFirst = currentIndex === 0;
  const isLast = currentIndex === totalCards - 1;

  return (
    <main className="space-y-4">
      {/* Chapter Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
          <span>Deck Progress</span>
          <span className="font-mono-nums text-slate-700">
            Card {currentIndex + 1} of {totalCards} ({progressPercent}%)
          </span>
        </div>
        <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#1A237E] to-[#0288D1] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* 3D Flip Card */}
      <Flashcard
        question={currentQuestion}
        cardNumber={currentIndex + 1}
        totalCards={totalCards}
        answer={answers[currentQuestion.id]}
        isFlipped={isFlipped}
        hasNext={!isLast}
        onSelectOption={(optIdx) => onSelectOption(currentQuestion.id, optIdx)}
        onToggleFlip={onToggleFlip}
        onNext={onNext}
        onReportIssue={() => setReportingQuestion(currentQuestion)}
      />

      {reportToast && (
        <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-medium text-center">
          Issue reported — thank you! Our PI/ANO staff will review it.
        </div>
      )}

      {reportingQuestion && (
        <ReportIssueModal
          question={reportingQuestion}
          onClose={() => setReportingQuestion(null)}
          onSubmit={(t, n) => void handleReportSubmit(t, n)}
        />
      )}

      {/* Bottom Navigation Controls */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={onPrev}
          disabled={isFirst}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          Previous
        </button>

        {isLast ? (
          <button
            type="button"
            onClick={onRestartChapter}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#B45309] text-white hover:bg-amber-800 transition-colors cursor-pointer"
          >
            Restart Deck
          </button>
        ) : (
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#1A237E] text-white hover:bg-indigo-950 transition-colors cursor-pointer"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Desktop Keyboard Shortcuts Hint */}
      <div className="hidden md:flex items-center justify-center gap-4 pt-1 text-[11px] text-slate-400">
        <span>
          <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono-nums text-slate-500">
            A–D
          </kbd>{' '}
          or{' '}
          <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono-nums text-slate-500">
            1–4
          </kbd>{' '}
          Select Option
        </span>
        <span>•</span>
        <span>
          <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono-nums text-slate-500">
            Space
          </kbd>{' '}
          Flip Card
        </span>
        <span>•</span>
        <span>
          <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono-nums text-slate-500">
            ←
          </kbd>{' '}
          <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono-nums text-slate-500">
            →
          </kbd>{' '}
          Navigate
        </span>
        <span>•</span>
        <span>
          <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono-nums text-slate-500">
            /
          </kbd>{' '}
          Search
        </span>
      </div>
    </main>
  );
}
