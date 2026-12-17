export interface UserProgress {
  playsViewed: string[];
  charactersChatted: string[];
  speechCompleted: Record<string, { selectedRuleId: string; isCorrect: boolean }>;
  itemsAnalyzed: number;
  quizAnswers: Record<string, number>;
  quizFinished: boolean;
  treasuryCollection: string[];
  treasuryStudied: string[];
  treasuryQuizBest: { score: number; total: number } | null;
}

const STORAGE_KEY = 'volga_dawn_progress_v1';

export const DEFAULT_PROGRESS: UserProgress = {
  playsViewed: [],
  charactersChatted: [],
  speechCompleted: {},
  itemsAnalyzed: 0,
  quizAnswers: {},
  quizFinished: false,
  treasuryCollection: [],
  treasuryStudied: [],
  treasuryQuizBest: null,
};

export function loadProgress(): UserProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    const quizBest =
      parsed.treasuryQuizBest &&
      typeof parsed.treasuryQuizBest === 'object' &&
      typeof parsed.treasuryQuizBest.score === 'number' &&
      typeof parsed.treasuryQuizBest.total === 'number'
        ? {
            score: parsed.treasuryQuizBest.score,
            total: parsed.treasuryQuizBest.total,
          }
        : null;

    return {
      playsViewed: Array.isArray(parsed.playsViewed) ? parsed.playsViewed : [],
      charactersChatted: Array.isArray(parsed.charactersChatted) ? parsed.charactersChatted : [],
      speechCompleted:
        parsed.speechCompleted && typeof parsed.speechCompleted === 'object'
          ? parsed.speechCompleted
          : {},
      itemsAnalyzed: typeof parsed.itemsAnalyzed === 'number' ? parsed.itemsAnalyzed : 0,
      quizAnswers:
        parsed.quizAnswers && typeof parsed.quizAnswers === 'object' ? parsed.quizAnswers : {},
      quizFinished: Boolean(parsed.quizFinished),
      treasuryCollection: Array.isArray(parsed.treasuryCollection)
        ? parsed.treasuryCollection
        : [],
      treasuryStudied: Array.isArray(parsed.treasuryStudied)
        ? parsed.treasuryStudied
        : [],
      treasuryQuizBest: quizBest,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetProgressStorage(): UserProgress {
  saveProgress(DEFAULT_PROGRESS);
  return DEFAULT_PROGRESS;
}
