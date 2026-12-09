import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AnswerRecord,
  AttemptedAnswerEntry,
  CategoryType,
  HierarchyMap,
  LastAttemptInfo,
  Question,
  SessionStats,
  SimulatorState,
  SubjectMeta,
} from '../types/simulator';
import { buildSearchIndex, searchQuestions } from '../utils/searchEngine';
import { pesDataService } from '../services/pesDataService';

const STORAGE_KEY = 'pes_simulator_state_v1';

interface PersistedState {
  category: CategoryType;
  selectedSubject: string;
  selectedChapter: string;
  currentIndex: number;
  answers: Record<string, AnswerRecord>;
}

function loadPersistedState(): Partial<PersistedState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function savePersistedState(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors in private browsing / quota limits
  }
}

function clearPersistedState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

function buildHierarchy(questions: Question[]): HierarchyMap {
  const map: Record<CategoryType, Map<string, Map<string, number>>> = {
    PI: new Map(),
    ANO: new Map(),
  };

  for (const q of questions) {
    const catMap = map[q.category];
    if (!catMap.has(q.subject)) {
      catMap.set(q.subject, new Map());
    }
    const chapMap = catMap.get(q.subject)!;
    chapMap.set(q.chapter, (chapMap.get(q.chapter) ?? 0) + 1);
  }

  const toSubjectList = (catMap: Map<string, Map<string, number>>): SubjectMeta[] => {
    const subjects: SubjectMeta[] = [];
    for (const [subjName, chapMap] of catMap.entries()) {
      const chapters = Array.from(chapMap.entries()).map(([name, count]) => ({
        name,
        count,
      }));
      const totalQuestions = chapters.reduce((sum, c) => sum + c.count, 0);
      subjects.push({ name: subjName, totalQuestions, chapters });
    }
    return subjects;
  };

  return {
    PI: toSubjectList(map.PI),
    ANO: toSubjectList(map.ANO),
  };
}

export function useSimulatorState() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingResume, setPendingResume] = useState<{
    lastAttempt: LastAttemptInfo | null;
    attemptedAnswers?: Record<string, AttemptedAnswerEntry>;
  } | null>(null);

  const [state, setState] = useState<SimulatorState>(() => {
    const saved = loadPersistedState();
    return {
      category: saved.category === 'ANO' ? 'ANO' : 'PI',
      selectedSubject: saved.selectedSubject ?? '',
      selectedChapter: saved.selectedChapter ?? '',
      searchQuery: '',
      currentIndex: typeof saved.currentIndex === 'number' && saved.currentIndex >= 0 ? saved.currentIndex : 0,
      isFlipped: false,
      answers: saved.answers && typeof saved.answers === 'object' ? saved.answers : {},
    };
  });

  const loadDataset = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const raw = await pesDataService.fetchMergedQuestions();
      const indexed = buildSearchIndex(raw);
      setQuestions(indexed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load questions dataset.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDataset();
  }, [loadDataset]);

  const hierarchy = useMemo(() => buildHierarchy(questions), [questions]);

  // Ensure selectedSubject and selectedChapter are valid once dataset loads
  useEffect(() => {
    if (questions.length === 0) return;

    setState((prev) => {
      const subjects = hierarchy[prev.category];
      if (subjects.length === 0) return prev;

      const validSubject = subjects.find((s) => s.name === prev.selectedSubject) ?? subjects[0];
      const validChapter =
        validSubject.chapters.find((c) => c.name === prev.selectedChapter) ?? validSubject.chapters[0];

      if (
        validSubject.name === prev.selectedSubject &&
        validChapter?.name === prev.selectedChapter
      ) {
        return prev;
      }

      return {
        ...prev,
        selectedSubject: validSubject.name,
        selectedChapter: validChapter?.name ?? '',
        currentIndex: 0,
        isFlipped: false,
      };
    });
  }, [questions.length, hierarchy]);

  // Persist session state to localStorage
  useEffect(() => {
    if (questions.length === 0) return;
    savePersistedState({
      category: state.category,
      selectedSubject: state.selectedSubject,
      selectedChapter: state.selectedChapter,
      currentIndex: state.currentIndex,
      answers: state.answers,
    });
  }, [
    questions.length,
    state.category,
    state.selectedSubject,
    state.selectedChapter,
    state.currentIndex,
    state.answers,
  ]);

  const subjectsForCategory = useMemo(
    () => hierarchy[state.category] ?? [],
    [hierarchy, state.category]
  );

  const chaptersForSubject = useMemo(() => {
    const subj = subjectsForCategory.find((s) => s.name === state.selectedSubject);
    return subj?.chapters ?? [];
  }, [subjectsForCategory, state.selectedSubject]);

  const isSearchActive = state.searchQuery.trim().length > 0;

  const activeDeck = useMemo(() => {
    if (isSearchActive) {
      return searchQuestions(questions, state.searchQuery);
    }
    return questions.filter(
      (q) =>
        q.category === state.category &&
        q.subject === state.selectedSubject &&
        q.chapter === state.selectedChapter
    );
  }, [
    questions,
    isSearchActive,
    state.searchQuery,
    state.category,
    state.selectedSubject,
    state.selectedChapter,
  ]);

  const currentQuestion = activeDeck[state.currentIndex] ?? null;

  const stats: SessionStats = useMemo(() => {
    const records = Object.values(state.answers);
    const attempted = records.length;
    const correct = records.filter((r) => r.isCorrect).length;
    const accuracy = attempted === 0 ? 0 : Math.round((correct / attempted) * 1000) / 10;
    return { attempted, correct, accuracy };
  }, [state.answers]);

  const setCategory = useCallback(
    (category: CategoryType) => {
      const subjects = hierarchy[category] ?? [];
      const firstSubj = subjects[0];
      const firstChap = firstSubj?.chapters[0];
      setState((prev) => ({
        ...prev,
        category,
        selectedSubject: firstSubj?.name ?? '',
        selectedChapter: firstChap?.name ?? '',
        searchQuery: '',
        currentIndex: 0,
        isFlipped: false,
      }));
    },
    [hierarchy]
  );

  const setSelectedSubject = useCallback(
    (subjectName: string) => {
      const subjects = hierarchy[state.category] ?? [];
      const subj = subjects.find((s) => s.name === subjectName);
      const firstChap = subj?.chapters[0];
      setState((prev) => ({
        ...prev,
        selectedSubject: subjectName,
        selectedChapter: firstChap?.name ?? '',
        searchQuery: '',
        currentIndex: 0,
        isFlipped: false,
      }));
    },
    [hierarchy, state.category]
  );

  const setSelectedChapter = useCallback((chapterName: string) => {
    setState((prev) => ({
      ...prev,
      selectedChapter: chapterName,
      searchQuery: '',
      currentIndex: 0,
      isFlipped: false,
    }));
  }, []);

  const setSearchQuery = useCallback((query: string) => {
    setState((prev) => ({
      ...prev,
      searchQuery: query,
      currentIndex: 0,
      isFlipped: false,
    }));
  }, []);

  const selectOption = useCallback((questionId: string, selectedIndex: number) => {
    const target = questions.find((q) => q.id === questionId);
    if (!target) return;

    let alreadyAnswered = false;
    setState((prev) => {
      if (prev.answers[questionId]) {
        alreadyAnswered = true;
        return prev;
      }
      return {
        ...prev,
        answers: {
          ...prev.answers,
          [questionId]: {
            selectedIndex,
            isCorrect: selectedIndex === target.correctIndex,
            timestamp: Date.now(),
          },
        },
      };
    });

    if (!alreadyAnswered) {
      void pesDataService.recordCadetAttempt(questionId, selectedIndex).catch(() => {
        // Keep UI responsive; backend sync errors are non-blocking
      });
    }
  }, [questions]);

  const toggleFlip = useCallback(
    (force?: boolean) => {
      setState((prev) => {
        const nextFlipped = typeof force === 'boolean' ? force : !prev.isFlipped;
        if (nextFlipped && (!currentQuestion || !prev.answers[currentQuestion.id])) {
          return prev;
        }
        return {
          ...prev,
          isFlipped: nextFlipped,
        };
      });
    },
    [currentQuestion]
  );

  const goToIndex = useCallback(
    (idx: number) => {
      setState((prev) => {
        const clamped = Math.max(0, Math.min(idx, Math.max(0, activeDeck.length - 1)));
        return {
          ...prev,
          currentIndex: clamped,
          isFlipped: false,
        };
      });
    },
    [activeDeck.length]
  );

  const nextCard = useCallback(() => {
    setState((prev) => {
      if (prev.currentIndex >= activeDeck.length - 1) return prev;
      return {
        ...prev,
        currentIndex: prev.currentIndex + 1,
        isFlipped: false,
      };
    });
  }, [activeDeck.length]);

  const prevCard = useCallback(() => {
    setState((prev) => {
      if (prev.currentIndex <= 0) return prev;
      return {
        ...prev,
        currentIndex: prev.currentIndex - 1,
        isFlipped: false,
      };
    });
  }, []);

  const resetSession = useCallback(() => {
    clearPersistedState();
    setState((prev) => ({
      ...prev,
      currentIndex: 0,
      isFlipped: false,
      answers: {},
    }));
  }, []);

  const restoreLastAttempt = useCallback(
    (
      lastAttempt: LastAttemptInfo | null | undefined,
      attemptedAnswers?: Record<string, AttemptedAnswerEntry>
    ) => {
      if (!lastAttempt && (!attemptedAnswers || Object.keys(attemptedAnswers).length === 0)) {
        return;
      }
      setPendingResume({
        lastAttempt: lastAttempt ?? null,
        attemptedAnswers,
      });
    },
    []
  );

  // Apply pendingResume once questions are loaded
  useEffect(() => {
    if (!pendingResume || questions.length === 0) return;

    const { lastAttempt, attemptedAnswers } = pendingResume;

    setState((prev) => {
      const hydratedAnswers: Record<string, AnswerRecord> = { ...prev.answers };
      if (attemptedAnswers) {
        for (const [qid, entry] of Object.entries(attemptedAnswers)) {
          hydratedAnswers[qid] = {
            selectedIndex: entry.selectedIndex,
            isCorrect: entry.isCorrect,
            timestamp: Date.now(),
          };
        }
      }

      if (!lastAttempt) {
        return {
          ...prev,
          answers: hydratedAnswers,
        };
      }

      const chapterDeck = questions.filter(
        (q) =>
          q.category === lastAttempt.category &&
          q.subject === lastAttempt.subject &&
          q.chapter === lastAttempt.chapter
      );
      const targetIdx = chapterDeck.findIndex((q) => q.id === lastAttempt.questionId);

      hydratedAnswers[lastAttempt.questionId] = {
        selectedIndex: lastAttempt.selectedIndex,
        isCorrect: lastAttempt.isCorrect,
        timestamp: Date.now(),
      };

      return {
        ...prev,
        category: lastAttempt.category,
        selectedSubject: lastAttempt.subject,
        selectedChapter: lastAttempt.chapter,
        searchQuery: '',
        currentIndex: targetIdx >= 0 ? targetIdx : 0,
        isFlipped: false,
        answers: hydratedAnswers,
      };
    });
    setPendingResume(null);
  }, [pendingResume, questions]);

  return {
    isLoading,
    error,
    reloadDataset: loadDataset,
    questions,
    totalDatasetCount: questions.length,
    state,
    subjectsForCategory,
    chaptersForSubject,
    isSearchActive,
    activeDeck,
    currentQuestion,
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
  };
}
