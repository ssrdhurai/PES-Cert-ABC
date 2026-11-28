import { useEffect, useRef, useState } from 'react';
import { BookOpen, Search, X } from 'lucide-react';
import { CategoryType, ChapterMeta, SubjectMeta } from '../types/simulator';

interface FilterSearchBarProps {
  category: CategoryType;
  selectedSubject: string;
  selectedChapter: string;
  searchQuery: string;
  subjects: SubjectMeta[];
  chapters: ChapterMeta[];
  isSearchActive: boolean;
  matchCount: number;
  onCategoryChange: (cat: CategoryType) => void;
  onSubjectChange: (subj: string) => void;
  onChapterChange: (chap: string) => void;
  onSearchChange: (q: string) => void;
}

export function FilterSearchBar({
  category,
  selectedSubject,
  selectedChapter,
  searchQuery,
  subjects,
  chapters,
  isSearchActive,
  matchCount,
  onCategoryChange,
  onSubjectChange,
  onChapterChange,
  onSearchChange,
}: FilterSearchBarProps) {
  const [localQuery, setLocalQuery] = useState(searchQuery);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync external clears (e.g. when user picks a dropdown)
  useEffect(() => {
    setLocalQuery(searchQuery);
  }, [searchQuery]);

  // 150ms debounced search
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (localQuery !== searchQuery) {
        onSearchChange(localQuery);
      }
    }, 150);
    return () => window.clearTimeout(timer);
  }, [localQuery, searchQuery, onSearchChange]);

  // '/' shortcut to focus search bar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleClearSearch = () => {
    setLocalQuery('');
    onSearchChange('');
  };

  return (
    <section
      aria-label="Syllabus Filters and Global Search"
      className="w-full bg-white border border-[#E5DFD3] rounded-xl shadow-sm p-4 space-y-3.5"
    >
      {/* Global Keyword Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={localQuery}
          onChange={(e) => setLocalQuery(e.target.value)}
          placeholder="Search any keyword across PI & ANO syllabus (e.g., INSAS, Prismatic Compass, Kargil, DGCA)..."
          aria-label="Global keyword search across all MCQs"
          className="w-full pl-10 pr-20 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0288D1] focus:border-[#0288D1] focus:bg-white transition-colors"
        />
        {localQuery ? (
          <button
            type="button"
            onClick={handleClearSearch}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-500 hover:text-slate-800 bg-slate-200/70 hover:bg-slate-200 rounded-md cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Clear
          </button>
        ) : (
          <kbd className="hidden sm:inline-block absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[11px] font-mono-nums text-slate-400 bg-white border border-slate-200 rounded">
            /
          </kbd>
        )}
      </div>

      {/* Active Search Banner */}
      {isSearchActive && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-sky-50 border border-sky-200 text-sky-900 text-xs sm:text-sm">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#0288D1] shrink-0" />
            <span>
              Showing <strong className="font-mono-nums">{matchCount}</strong> matching flashcard
              {matchCount === 1 ? '' : 's'} for{' '}
              <strong className="font-semibold">"{searchQuery.trim()}"</strong> across all PI &amp; ANO subjects
            </span>
          </div>
          <button
            type="button"
            onClick={handleClearSearch}
            className="text-xs font-semibold text-[#0288D1] hover:underline cursor-pointer"
          >
            Clear Search
          </button>
        </div>
      )}

      {/* Cascading Controls: PI/ANO Toggle -> Subject -> Chapter */}
      <div
        className={`grid grid-cols-1 md:grid-cols-12 gap-3 transition-opacity ${
          isSearchActive ? 'opacity-55' : 'opacity-100'
        }`}
      >
        {/* Category Segmented Toggle */}
        <div className="md:col-span-4 flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Category
          </span>
          <div
            role="radiogroup"
            aria-label="Subject Category"
            className="grid grid-cols-2 p-1 bg-slate-100 border border-slate-200 rounded-lg"
          >
            <button
              type="button"
              role="radio"
              aria-checked={category === 'PI'}
              onClick={() => onCategoryChange('PI')}
              className={`py-2 px-3 rounded-md text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                category === 'PI' && !isSearchActive
                  ? 'bg-[#1A237E] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              PI Subjects
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={category === 'ANO'}
              onClick={() => onCategoryChange('ANO')}
              className={`py-2 px-3 rounded-md text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                category === 'ANO' && !isSearchActive
                  ? 'bg-[#0288D1] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ANO Subjects
            </button>
          </div>
        </div>

        {/* Subject Dropdown */}
        <div className="md:col-span-4 flex flex-col gap-1">
          <label
            htmlFor="subject-select"
            className="text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            Subject
          </label>
          <select
            id="subject-select"
            value={selectedSubject}
            onChange={(e) => onSubjectChange(e.target.value)}
            className="w-full px-3 py-2.5 text-sm font-medium bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1A237E] focus:border-[#1A237E] truncate cursor-pointer"
          >
            {subjects.map((subj) => (
              <option key={subj.name} value={subj.name}>
                {subj.name} ({subj.totalQuestions} Qs)
              </option>
            ))}
          </select>
        </div>

        {/* Chapter Dropdown */}
        <div className="md:col-span-4 flex flex-col gap-1">
          <label
            htmlFor="chapter-select"
            className="text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            Chapter
          </label>
          <select
            id="chapter-select"
            value={selectedChapter}
            onChange={(e) => onChapterChange(e.target.value)}
            className="w-full px-3 py-2.5 text-sm font-medium bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1A237E] focus:border-[#1A237E] truncate cursor-pointer"
          >
            {chapters.map((chap) => (
              <option key={chap.name} value={chap.name}>
                {chap.name} ({chap.count} Qs)
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}
