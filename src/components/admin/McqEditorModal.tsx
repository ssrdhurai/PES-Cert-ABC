import { useState } from 'react';
import { Eye, Save, X } from 'lucide-react';
import { CategoryType, Question } from '../../types/simulator';
import { Flashcard } from '../Flashcard';

interface McqEditorModalProps {
  initialQuestion?: Question;
  allowedScope: 'ALL' | CategoryType;
  existingSubjectsByCat: Record<CategoryType, string[]>;
  onClose: () => void;
  onSave: (question: Question, isNew: boolean) => void;
}

export function McqEditorModal({
  initialQuestion,
  allowedScope,
  existingSubjectsByCat,
  onClose,
  onSave,
}: McqEditorModalProps) {
  const isNew = !initialQuestion;
  const defaultCat: CategoryType =
    allowedScope === 'ALL' ? (initialQuestion?.category ?? 'PI') : allowedScope;

  const [category, setCategory] = useState<CategoryType>(defaultCat);
  const [subject, setSubject] = useState(
    initialQuestion?.subject ?? existingSubjectsByCat[defaultCat][0] ?? ''
  );
  const [chapter, setChapter] = useState(initialQuestion?.chapter ?? '');
  const [questionText, setQuestionText] = useState(initialQuestion?.question ?? '');
  const [options, setOptions] = useState<string[]>(() => {
    const base = initialQuestion?.options ?? ['', '', '', ''];
    return base.length >= 2 ? [...base] : ['', '', '', ''];
  });
  const [correctIndex, setCorrectIndex] = useState<number>(initialQuestion?.correctIndex ?? 0);
  const [explanation, setExplanation] = useState(initialQuestion?.explanation ?? '');
  const [previewMode, setPreviewMode] = useState(false);
  const [previewFlipped, setPreviewFlipped] = useState(false);

  const buildDraftQuestion = (): Question => {
    const cleanOpts = options.map((o) => o.trim()).filter(Boolean);
    const safeIdx = Math.min(correctIndex, Math.max(0, cleanOpts.length - 1));
    const letter = String.fromCharCode(97 + safeIdx);
    const id =
      initialQuestion?.id ??
      `${category}-CUSTOM-${Date.now().toString(36).toUpperCase()}`;

    return {
      id,
      category,
      subject: subject.trim(),
      chapter: chapter.trim(),
      question: questionText.trim(),
      options: cleanOpts.length >= 2 ? cleanOpts : ['Option A', 'Option B'],
      correctIndex: safeIdx,
      correctAnswerText: `(${letter}) ${cleanOpts[safeIdx] ?? ''}`,
      explanation: explanation.trim(),
      sourcePage: initialQuestion?.sourcePage,
    };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const draft = buildDraftQuestion();
    if (!draft.subject || !draft.chapter || draft.question.length < 5 || draft.options.length < 2) {
      return;
    }
    onSave(draft, isNew);
  };

  const subjectSuggestions = existingSubjectsByCat[category] ?? [];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden my-auto">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            {isNew ? 'Add New MCQ' : `Edit MCQ (${initialQuestion.id})`}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPreviewMode((p) => !p);
                setPreviewFlipped(false);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              {previewMode ? 'Back to Editor' : 'Preview 3D Card'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close editor"
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {previewMode ? (
          <div className="p-5 bg-slate-50 space-y-4">
            <Flashcard
              question={buildDraftQuestion()}
              cardNumber={1}
              totalCards={1}
              isFlipped={previewFlipped}
              hasNext={false}
              onSelectOption={() => {}}
              onToggleFlip={() => setPreviewFlipped((f) => !f)}
              onNext={() => {}}
            />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Category</label>
                <select
                  value={category}
                  disabled={allowedScope !== 'ALL'}
                  onChange={(e) => {
                    const nextCat = e.target.value as CategoryType;
                    setCategory(nextCat);
                    setSubject(existingSubjectsByCat[nextCat][0] ?? '');
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
                >
                  <option value="PI">PI</option>
                  <option value="ANO">ANO</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  list="subject-suggestions"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <datalist id="subject-suggestions">
                  {subjectSuggestions.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Chapter</label>
                <input
                  type="text"
                  required
                  value={chapter}
                  onChange={(e) => setChapter(e.target.value)}
                  placeholder="e.g., Chapter MR-I: ..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Question Stem
              </label>
              <textarea
                required
                rows={2}
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-500">
                Options &amp; Correct Answer
              </label>
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correctIndex"
                    checked={correctIndex === idx}
                    onChange={() => setCorrectIndex(idx)}
                    aria-label={`Mark option ${String.fromCharCode(65 + idx)} as correct`}
                    className="w-4 h-4 text-green-600 cursor-pointer"
                  />
                  <span className="w-6 text-xs font-bold text-slate-500">
                    ({String.fromCharCode(65 + idx)})
                  </span>
                  <input
                    type="text"
                    required
                    value={opt}
                    onChange={(e) => {
                      const next = [...options];
                      next[idx] = e.target.value;
                      setOptions(next);
                    }}
                    placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                    className="flex-1 px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Full Explanation
              </label>
              <textarea
                required
                rows={4}
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-[#1A237E] text-white hover:bg-indigo-950 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Save &amp; Publish
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
