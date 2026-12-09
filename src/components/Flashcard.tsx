import { CheckCircle2, Eye, Flag, RotateCw, XCircle, ArrowRight } from 'lucide-react';
import { AnswerRecord, Question } from '../types/simulator';

interface FlashcardProps {
  question: Question;
  cardNumber: number;
  totalCards: number;
  answer?: AnswerRecord;
  isFlipped: boolean;
  hasNext: boolean;
  onSelectOption: (optionIndex: number) => void;
  onToggleFlip: () => void;
  onNext: () => void;
  onReportIssue?: () => void;
}

function formatExplanationParagraphs(explanation: string): string[] {
  // Break option-wise explanations onto clean separate paragraphs for readability
  const normalized = explanation
    .replace(/\s+(?=\([a-eA-E1-5]\)\s)/g, '\n')
    .replace(/\s+(?=Option\s+\(?[a-eA-E]\)?\s*[\(:])/gi, '\n');

  return normalized
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function Flashcard({
  question,
  cardNumber,
  totalCards,
  answer,
  isFlipped,
  hasNext,
  onSelectOption,
  onToggleFlip,
  onNext,
  onReportIssue,
}: FlashcardProps) {
  const isAnswered = Boolean(answer);
  const paragraphs = formatExplanationParagraphs(question.explanation);

  const categoryBadgeClass =
    question.category === 'PI'
      ? 'bg-indigo-50 text-[#1A237E] border-indigo-200'
      : 'bg-sky-50 text-[#0288D1] border-sky-200';

  return (
    <div className="perspective-1000 w-full">
      <div
        className={`relative grid w-full transition-transform duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] transform-style-3d ${
          isFlipped ? 'rotate-y-180' : ''
        }`}
      >
        {/* FRONT FACE: Question & 4 MCQ Options */}
        <div className="col-start-1 row-start-1 backface-hidden bg-white border border-[#E5DFD3] rounded-2xl shadow-md p-5 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            {/* Metadata & Card Counter */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                <span className={`px-2 py-0.5 rounded-md border ${categoryBadgeClass}`}>
                  {question.category}
                </span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-700">{question.subject}</span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-500">{question.chapter}</span>
              </div>
              <span className="font-mono-nums text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md shrink-0">
                Q {cardNumber} of {totalCards}
              </span>
            </div>

            {/* Question Stem */}
            <h2 className="text-[17px] sm:text-xl font-semibold text-slate-900 leading-relaxed">
              {question.question}
            </h2>

            {/* MCQ Options */}
            <div className="space-y-3 pt-1" role="group" aria-label="Answer options">
              {question.options.map((optText, idx) => {
                const letter = String.fromCharCode(65 + idx);
                const isSelected = answer?.selectedIndex === idx;
                const isCorrectOption = idx === question.correctIndex;

                let containerClass =
                  'bg-white border border-slate-300 text-slate-800 hover:bg-slate-50 hover:border-[#1A237E] cursor-pointer';
                let badgeClass = 'bg-slate-100 text-slate-700 border-slate-300';
                let statusIcon = null;
                let ariaStatus = '';

                if (isAnswered) {
                  if (isSelected && answer?.isCorrect) {
                    containerClass =
                      'bg-[#DCFCE7] border-2 border-[#16A34A] text-[#15803D] font-semibold cursor-default';
                    badgeClass = 'bg-[#16A34A] text-white border-[#16A34A]';
                    statusIcon = <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0" />;
                    ariaStatus = 'Correct answer selected';
                  } else if (isSelected && !answer?.isCorrect) {
                    containerClass =
                      'bg-[#FEE2E2] border-2 border-[#DC2626] text-[#B91C1C] font-semibold animate-shake cursor-default';
                    badgeClass = 'bg-[#DC2626] text-white border-[#DC2626]';
                    statusIcon = <XCircle className="w-5 h-5 text-[#DC2626] shrink-0" />;
                    ariaStatus = 'Incorrect answer selected';
                  } else if (isCorrectOption) {
                    containerClass =
                      'bg-green-50 border-2 border-green-500 text-green-900 font-medium cursor-default';
                    badgeClass = 'bg-green-600 text-white border-green-600';
                    statusIcon = <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />;
                    ariaStatus = 'Correct answer';
                  } else {
                    containerClass =
                      'bg-slate-50 border border-slate-200 text-slate-500 opacity-60 cursor-not-allowed';
                    badgeClass = 'bg-slate-100 text-slate-400 border-slate-200';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => onSelectOption(idx)}
                    aria-label={`Option ${letter}: ${optText}${ariaStatus ? ` (${ariaStatus})` : ''}`}
                    className={`w-full min-h-[48px] px-4 py-3 rounded-xl text-left flex items-center justify-between gap-3 transition-all ${containerClass}`}
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-full border text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 ${badgeClass}`}
                      >
                        {letter}
                      </span>
                      <span className="text-[15px] sm:text-base leading-snug break-words">
                        {optText}
                      </span>
                    </div>
                    {statusIcon}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Front Footer: Flip Trigger & Subtle Report Issue */}
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <span className="hidden sm:inline-block w-24" />
            <div className="flex flex-col items-center gap-1">
              <button
                type="button"
                disabled={!isAnswered}
                onClick={onToggleFlip}
                title={
                  isAnswered
                    ? 'Reveal correct answer and full explanation'
                    : 'Select an option first to unlock Answer & Explanation'
                }
                className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  isAnswered
                    ? 'bg-[#1A237E] text-white hover:bg-indigo-950 shadow-sm cursor-pointer'
                    : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                }`}
              >
                <RotateCw className="w-4 h-4" />
                Flip &amp; Explanation
              </button>
              {!isAnswered && (
                <span className="text-[11px] text-slate-400">
                  Select an option to unlock Flip &amp; Explanation
                </span>
              )}
            </div>
            {onReportIssue ? (
              <button
                type="button"
                onClick={onReportIssue}
                title="Report typo or answer key issue"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-amber-700 hover:bg-amber-50 transition-colors cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                Report Issue
              </button>
            ) : (
              <span className="hidden sm:inline-block w-24" />
            )}
          </div>
        </div>

        {/* BACK FACE: Correct Answer & Full Explanation */}
        <div className="col-start-1 row-start-1 backface-hidden rotate-y-180 bg-white border border-[#E5DFD3] rounded-2xl shadow-md p-5 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            {/* Back Header Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              {isAnswered ? (
                answer?.isCorrect ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#DCFCE7] text-[#15803D] border border-green-300">
                    <CheckCircle2 className="w-4 h-4" />
                    Correct!
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#FEE2E2] text-[#B91C1C] border border-red-300">
                    <XCircle className="w-4 h-4" />
                    Incorrect
                  </span>
                )
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-sky-50 text-[#0288D1] border border-sky-200">
                  <Eye className="w-4 h-4" />
                  Answer Reveal
                </span>
              )}

              <span className="font-mono-nums text-xs font-bold text-slate-500">
                Q {cardNumber} of {totalCards}
              </span>
            </div>

            {/* Correct Answer Callout */}
            <div className="p-4 rounded-xl bg-[#DCFCE7] border border-green-300 space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-green-800">
                Correct Answer
              </div>
              <div className="text-base sm:text-lg font-bold text-green-950">
                {question.correctAnswerText}
              </div>
            </div>

            {/* Explanation Body */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Explanation
              </div>
              <div className="max-h-[340px] overflow-y-auto pr-1 space-y-2.5 text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                {paragraphs.map((para, i) => {
                  const isCorrectLine = /\bCORRECT\b/i.test(para);
                  return (
                    <p
                      key={i}
                      className={
                        isCorrectLine
                          ? 'p-2.5 rounded-lg bg-green-50/80 border border-green-200 text-slate-900 font-medium'
                          : ''
                      }
                    >
                      {para}
                    </p>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Back Footer Actions */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onToggleFlip}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
              Back to Question
            </button>

            {hasNext && (
              <button
                type="button"
                onClick={onNext}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#1A237E] text-white hover:bg-indigo-950 shadow-xs transition-colors cursor-pointer"
              >
                Next Question
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
