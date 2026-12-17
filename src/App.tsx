import { useCallback, useEffect, useState } from 'react';
import { TopBar, type AppSection } from './components/TopBar';
import { HomeView } from './components/HomeView';
import { PlaysCatalogView } from './components/PlaysCatalogView';
import { SpeechAnalysisView } from './components/SpeechAnalysisView';
import { ItemRecognitionView } from './components/ItemRecognitionView';
import { QuizProgressView } from './components/QuizProgressView';
import { KaterinaAliveView } from './components/KaterinaAliveView';
import { HeroesGalleryView } from './components/HeroesGalleryView';
import { VoicesKalinovView } from './components/VoicesKalinovView';
import { VocabularyTreasuryView } from './components/VocabularyTreasuryView';
import { PersonalDiaryView } from './components/PersonalDiaryView';
import { TrailerView } from './components/TrailerView';
import {
  OSTROVSKY_PLAYS_LIBRARY,
  type PlayDetailItem,
} from './data/playsLibraryData';
import {
  loadProgress,
  resetProgressStorage,
  saveProgress,
  type UserProgress,
} from './utils/progress';

function getInitialSharedBookId(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('diaryShare');
    return id && /^[a-f0-9]{12}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [sharedBookId, setSharedBookId] = useState<string | null>(() =>
    getInitialSharedBookId(),
  );
  const [activeSection, setActiveSection] = useState<AppSection>(() =>
    getInitialSharedBookId() ? 'diary' : 'home',
  );
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [diaryPlaySeed, setDiaryPlaySeed] = useState<PlayDetailItem | null>(null);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const handleClearSharedId = () => {
    setSharedBookId(null);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('diaryShare')) {
        url.searchParams.delete('diaryShare');
        window.history.replaceState({}, '', url.pathname + url.search);
      }
    } catch {
      // ignore history errors
    }
  };

  const handleNavigate = (section: AppSection) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateBookFromPlay = (play: PlayDetailItem) => {
    setDiaryPlaySeed(play);
    setActiveSection('diary');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateMiniBookFromStorm = () => {
    const grozaPlay = OSTROVSKY_PLAYS_LIBRARY.find((p) => p.id === 'groza');
    if (grozaPlay) {
      handleCreateBookFromPlay(grozaPlay);
    } else {
      handleNavigate('diary');
    }
  };

  const handleConsumePlaySeed = useCallback(() => {
    setDiaryPlaySeed(null);
  }, []);

  const handleMarkPlayViewed = (playId: string) => {
    setProgress((prev) => {
      if (prev.playsViewed.includes(playId)) return prev;
      return { ...prev, playsViewed: [...prev.playsViewed, playId] };
    });
  };

  const handleCharacterChatted = (characterId: string) => {
    setProgress((prev) => {
      if (prev.charactersChatted.includes(characterId)) return prev;
      return { ...prev, charactersChatted: [...prev.charactersChatted, characterId] };
    });
  };

  const handleSaveSpeechResult = (
    exerciseId: string,
    selectedRuleId: string,
    isCorrect: boolean,
  ) => {
    setProgress((prev) => ({
      ...prev,
      speechCompleted: {
        ...prev.speechCompleted,
        [exerciseId]: { selectedRuleId, isCorrect },
      },
    }));
  };

  const handleItemAnalyzed = () => {
    setProgress((prev) => ({
      ...prev,
      itemsAnalyzed: prev.itemsAnalyzed + 1,
    }));
  };

  const handleSelectQuizAnswer = (questionId: string, optionIndex: number) => {
    setProgress((prev) => ({
      ...prev,
      quizAnswers: {
        ...prev.quizAnswers,
        [questionId]: optionIndex,
      },
    }));
  };

  const handleFinishQuiz = () => {
    setProgress((prev) => ({ ...prev, quizFinished: true }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetakeQuiz = () => {
    setProgress((prev) => ({
      ...prev,
      quizAnswers: {},
      quizFinished: false,
    }));
  };

  const handleResetAllProgress = () => {
    const fresh = resetProgressStorage();
    setProgress(fresh);
  };

  const handleToggleTreasuryCollection = useCallback((wordId: string) => {
    setProgress((prev) => {
      const exists = prev.treasuryCollection.includes(wordId);
      const nextCollection = exists
        ? prev.treasuryCollection.filter((id) => id !== wordId)
        : [...prev.treasuryCollection, wordId];
      return { ...prev, treasuryCollection: nextCollection };
    });
  }, []);

  const handleMarkTreasuryStudied = useCallback((wordId: string) => {
    setProgress((prev) => {
      if (prev.treasuryStudied.includes(wordId)) return prev;
      return { ...prev, treasuryStudied: [...prev.treasuryStudied, wordId] };
    });
  }, []);

  const handleSaveTreasuryQuizResult = useCallback((score: number, total: number) => {
    setProgress((prev) => {
      const prevBest = prev.treasuryQuizBest;
      const shouldUpdate =
        !prevBest ||
        score > prevBest.score ||
        (score === prevBest.score && total !== prevBest.total);
      if (!shouldUpdate) return prev;
      return { ...prev, treasuryQuizBest: { score, total } };
    });
  }, []);

  const isDarkLive = activeSection === 'katerina';

  return (
    <div
      className={`flex min-h-screen flex-col transition-colors duration-200 ${
        isDarkLive ? 'bg-[#090A0E] text-white' : 'bg-[#FFF8E9] text-[#252A26]'
      }`}
    >
      <TopBar activeSection={activeSection} onNavigate={handleNavigate} />

      <main className="flex-1 flex flex-col">
        {activeSection === 'home' && (
          <HomeView onNavigate={handleNavigate} progress={progress} />
        )}
        {activeSection === 'trailer' && (
          <TrailerView
            onCreateMiniBookFromStorm={handleCreateMiniBookFromStorm}
            onNavigate={handleNavigate}
          />
        )}
        {activeSection === 'heroes' && (
          <HeroesGalleryView onCharacterChatted={handleCharacterChatted} />
        )}
        {activeSection === 'voices' && <VoicesKalinovView />}
        {activeSection === 'treasury' && (
          <VocabularyTreasuryView
            progress={progress}
            onToggleCollection={handleToggleTreasuryCollection}
            onMarkStudied={handleMarkTreasuryStudied}
            onSaveQuizResult={handleSaveTreasuryQuizResult}
          />
        )}
        {activeSection === 'katerina' && (
          <KaterinaAliveView onCharacterChatted={handleCharacterChatted} />
        )}
        {activeSection === 'plays' && (
          <PlaysCatalogView
            viewedPlayIds={progress.playsViewed}
            onMarkPlayViewed={handleMarkPlayViewed}
            onNavigate={handleNavigate}
            onCreateBookFromPlay={handleCreateBookFromPlay}
          />
        )}
        {activeSection === 'speech' && (
          <SpeechAnalysisView
            completedMap={progress.speechCompleted}
            onSaveSpeechResult={handleSaveSpeechResult}
          />
        )}
        {activeSection === 'items' && (
          <ItemRecognitionView
            itemsAnalyzedCount={progress.itemsAnalyzed}
            onItemAnalyzed={handleItemAnalyzed}
          />
        )}
        {activeSection === 'diary' && (
          <PersonalDiaryView
            initialSharedBookId={sharedBookId}
            onClearSharedId={handleClearSharedId}
            seedFromPlay={diaryPlaySeed}
            onConsumePlaySeed={handleConsumePlaySeed}
          />
        )}
        {activeSection === 'quiz' && (
          <QuizProgressView
            progress={progress}
            onSelectQuizAnswer={handleSelectQuizAnswer}
            onFinishQuiz={handleFinishQuiz}
            onRetakeQuiz={handleRetakeQuiz}
            onResetAllProgress={handleResetAllProgress}
          />
        )}
      </main>

      {!isDarkLive && (
        <footer className="no-print border-t border-[#C29F53]/35 bg-[#F9F0DB]/85">
          <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-5 px-6 py-9 text-xs text-[#5B6059] lg:flex-row lg:items-center">
            <div className="space-y-1">
              <p className="font-serif text-xl font-semibold text-[#252A26]">
                Волжский рассвет · Литературный музей
              </p>
              <p>
                Современный интерактивный музей по творчеству А. Н. Островского и драме «Гроза»
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <button
                type="button"
                onClick={() => handleNavigate('home')}
                className="cursor-pointer transition-colors hover:text-[#1F4E63]"
              >
                Литературный музей
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('plays')}
                className="cursor-pointer transition-colors hover:text-[#294E3B]"
              >
                Пьесы Островского
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('heroes')}
                className="cursor-pointer transition-colors hover:text-[#294E3B]"
              >
                Ожившие герои
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('voices')}
                className="cursor-pointer transition-colors hover:text-[#6E5010]"
              >
                Голоса Калинова
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('treasury')}
                className="cursor-pointer transition-colors hover:text-[#294E3B]"
              >
                Словарная сокровищница
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('katerina')}
                className="cursor-pointer transition-colors hover:text-[#873923]"
              >
                Эфир с Катериной
              </button>
            <button
              type="button"
              onClick={() => handleNavigate('items')}
              className="cursor-pointer transition-colors hover:text-[#1F4E63]"
            >
              Распознавание объектов
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('diary')}
              className="cursor-pointer transition-colors hover:text-[#51366B]"
            >
              Личный дневник
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('speech')}
              className="cursor-pointer transition-colors hover:text-[#6E5010]"
            >
              Разбор речи
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('quiz')}
              className="cursor-pointer transition-colors hover:text-[#1F4E63]"
            >
              Игры и тест
            </button>
              <button
                type="button"
                onClick={() => handleNavigate('trailer')}
                className="cursor-pointer transition-colors hover:text-[#252A26]"
              >
                Трейлер проекта
              </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
