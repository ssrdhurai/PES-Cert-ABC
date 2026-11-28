import { useState } from 'react';
import { Flag, X } from 'lucide-react';
import { Question, ReportIssueType } from '../types/simulator';

interface ReportIssueModalProps {
  question: Question;
  onClose: () => void;
  onSubmit: (issueType: ReportIssueType, notes: string) => void;
}

const ISSUE_TYPES: ReportIssueType[] = [
  'Typo / OCR Error',
  'Wrong Answer Key',
  'Unclear Explanation',
  'Other',
];

export function ReportIssueModal({ question, onClose, onSubmit }: ReportIssueModalProps) {
  const [issueType, setIssueType] = useState<ReportIssueType>('Typo / OCR Error');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(issueType, notes);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flag className="w-4 h-4 text-amber-600" />
            <h2 id="report-modal-title" className="text-base font-bold text-slate-900">
              Report Question Issue
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
            <div className="font-semibold text-slate-800">
              {question.id} • {question.category} • {question.subject}
            </div>
            <p className="line-clamp-2">{question.question}</p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="issue-type-select"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              Issue Type
            </label>
            <select
              id="issue-type-select"
              value={issueType}
              onChange={(e) => setIssueType(e.target.value as ReportIssueType)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1A237E]"
            >
              {ISSUE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="issue-notes"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              Details (Optional)
            </label>
            <textarea
              id="issue-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe the typo, wrong option, or correction..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1A237E]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#1A237E] text-white hover:bg-indigo-950 cursor-pointer"
            >
              Submit Report
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
