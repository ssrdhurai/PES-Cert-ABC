import { Question } from '../types/simulator';

/**
 * Pre-computes a lowercase searchable string on each question for <50ms filtering.
 */
export function buildSearchIndex(questions: Question[]): Question[] {
  return questions.map((q) => ({
    ...q,
    searchBlob: `${q.category} ${q.subject} ${q.chapter} ${q.question} ${q.options.join(' ')} ${q.explanation}`.toLowerCase(),
  }));
}

/**
 * Multi-word AND keyword search across all indexed questions, options, and explanations.
 */
export function searchQuestions(indexedQuestions: Question[], rawQuery: string): Question[] {
  const trimmed = rawQuery.trim().toLowerCase();
  if (!trimmed) return [];

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  return indexedQuestions.filter((q) => {
    const blob = q.searchBlob ?? '';
    return tokens.every((token) => blob.includes(token));
  });
}
