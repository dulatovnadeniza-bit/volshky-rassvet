export interface UserProgress {
  playsViewed: string[];
  charactersChatted: string[];
  speechCompleted: Record<string, { selectedRuleId: string; isCorrect: boolean }>;
  itemsAnalyzed: number;
  quizAnswers: Record<string, number>;
  quizFinished: boolean;
}

const STORAGE_KEY = 'volga_dawn_progress_v1';

export const DEFAULT_PROGRESS: UserProgress = {
  playsViewed: [],
  charactersChatted: [],
  speechCompleted: {},
  itemsAnalyzed: 0,
  quizAnswers: {},
  quizFinished: false,
};

export function loadProgress(): UserProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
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
