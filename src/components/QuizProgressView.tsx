import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, RotateCcw } from 'lucide-react';
import {
  PLAYS_CATALOG,
  QUIZ_QUESTIONS,
  SECTION_ILLUSTRATIONS,
  SPEECH_EXERCISES,
} from '../data/ostrovskyData';
import { ALIVE_HEROES_LIST } from '../data/heroesData';
import type { UserProgress } from '../utils/progress';

interface QuizProgressViewProps {
  progress: UserProgress;
  onSelectQuizAnswer: (questionId: string, optionIndex: number) => void;
  onFinishQuiz: () => void;
  onRetakeQuiz: () => void;
  onResetAllProgress: () => void;
}

type QuizFilter = 'all' | 'unanswered' | 'answered';

export function QuizProgressView({
  progress,
  onSelectQuizAnswer,
  onFinishQuiz,
  onRetakeQuiz,
  onResetAllProgress,
}: QuizProgressViewProps) {
  const [quizFilter, setQuizFilter] = useState<QuizFilter>('all');

  const answeredCount = Object.keys(progress.quizAnswers).length;
  const totalQuestions = QUIZ_QUESTIONS.length;
  const progressPercent = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  const correctQuizCount = QUIZ_QUESTIONS.reduce((acc, q) => {
    const selected = progress.quizAnswers[q.id];
    return selected === q.correctIndex ? acc + 1 : acc;
  }, 0);

  const speechDoneCount = Object.keys(progress.speechCompleted).length;
  const speechCorrectCount = Object.values(progress.speechCompleted).filter(
    (item) => item.isCorrect,
  ).length;

  const visibleQuestions = useMemo(() => {
    return QUIZ_QUESTIONS.map((q, index) => ({ q, index })).filter(({ q }) => {
      const hasAnswer = progress.quizAnswers[q.id] !== undefined;
      if (quizFilter === 'unanswered') return !hasAnswer;
      if (quizFilter === 'answered') return hasAnswer;
      return true;
    });
  }, [progress.quizAnswers, quizFilter]);

  return (
    <div className="animate-album-reveal mx-auto max-w-[1360px] px-6 py-10 space-y-12">
      {/* Header with watercolor illustration (Dark Rose Accent) */}
      <div
        className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-[#8E4963]/55 bg-[#28111B]/92 p-6 sm:p-8 lg:grid-cols-12"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 60% 60% at 88% 18%, rgba(168, 92, 122, 0.24), transparent 62%), radial-gradient(ellipse 45% 45% at 14% 85%, rgba(139, 63, 89, 0.18), transparent 58%)',
        }}
      >
        <div className="space-y-3 lg:col-span-8">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#E2B5C4]">
            Игры, тест и достижения по драме «Гроза»
          </p>
          <h1 className="font-serif text-4xl font-semibold text-[#F6EAEF] sm:text-5xl">
            Игры и тест
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#CFAAB6]">
            Ваши результаты по изучению пьес, беседам с героями, речевым разборам и тесту сохраняются в браузере автоматически.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={onResetAllProgress}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E1889B]/55 bg-[#2B121D] px-4 py-2 text-xs font-medium text-[#F4B4C2] transition-colors hover:bg-[#78263C] hover:text-[#F6EAEF] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Сбросить весь прогресс</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="portrait-art-frame p-1.5">
            <img
              src={SECTION_ILLUSTRATIONS.quiz}
              alt="Акварельная зарисовка: литературный альманах и карта Волги"
              referrerPolicy="no-referrer"
              style={{ filter: 'sepia(0.18) hue-rotate(308deg) saturate(0.92)' }}
              className="aspect-[4/3] w-full rounded object-cover"
            />
          </div>
        </div>
      </div>

      {/* Progress Overview Grid */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
        <div className="album-card rounded-2xl border-[#8E4963]/55 bg-gradient-to-br from-[#3A1927]/75 to-[#220E17] p-5 space-y-1.5">
          <p className="text-xs text-[#CFAAB6]">Каталог пьес</p>
          <p className="font-mono text-2xl font-medium text-[#E5C3CE] tabular-nums">
            {progress.playsViewed.length} / {PLAYS_CATALOG.length}
          </p>
          <p className="text-xs text-[#CFAAB6]">досье изучено</p>
        </div>

        <div className="album-card rounded-2xl border-[#8E4963]/55 bg-gradient-to-br from-[#4B2133]/75 to-[#220E17] p-5 space-y-1.5">
          <p className="text-xs text-[#CFAAB6]">Ожившие герои и Катерина</p>
          <p className="font-mono text-2xl font-medium text-[#F4B4C2] tabular-nums">
            {
              ALIVE_HEROES_LIST.filter((hero) =>
                progress.charactersChatted.includes(hero.id),
              ).length
            }{' '}
            / {ALIVE_HEROES_LIST.length}
          </p>
          <p className="text-xs text-[#CFAAB6]">героев открыто в музее</p>
        </div>

        <div className="album-card rounded-2xl border-[#8E4963]/55 bg-gradient-to-br from-[#3E1B2B]/75 to-[#220E17] p-5 space-y-1.5">
          <p className="text-xs text-[#CFAAB6]">Разбор речи</p>
          <p className="font-mono text-2xl font-medium text-[#E2B5C4] tabular-nums">
            {speechDoneCount} / {SPEECH_EXERCISES.length}
          </p>
          <p className="text-xs text-[#CFAAB6]">верно с попытки: {speechCorrectCount}</p>
        </div>

        <div className="album-card rounded-2xl border-[#8E4963]/55 bg-gradient-to-br from-[#351725]/75 to-[#220E17] p-5 space-y-1.5">
          <p className="text-xs text-[#CFAAB6]">Музей объектов</p>
          <p className="font-mono text-2xl font-medium text-[#E5C3CE] tabular-nums">
            {progress.itemsAnalyzed}
          </p>
          <p className="text-xs text-[#CFAAB6]">предметов проверено</p>
        </div>

        <div className="album-card rounded-2xl border-[#8E4963]/55 bg-gradient-to-br from-[#512237]/75 to-[#220E17] p-5 space-y-1.5">
          <p className="text-xs text-[#CFAAB6]">Итог теста</p>
          <p className="font-mono text-2xl font-medium text-[#F6EAEF] tabular-nums">
            {correctQuizCount} / {totalQuestions}
          </p>
          <p className="text-xs text-[#CFAAB6]">отвечено: {answeredCount} из {totalQuestions}</p>
        </div>
      </section>

      {/* Interactive Quiz with Progress Indicator & Comfortable Cards */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1">
            <h2 className="font-serif text-3xl font-semibold text-[#F6EAEF]">
              Тест по драме «Гроза» и пьесам Островского
            </h2>
            <p className="text-xs text-[#CFAAB6]">
              Выбранные варианты выделяются оттенком тёмной розы и сразу показывают пояснение.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label="Фильтр вопросов теста"
              className="flex items-center gap-1 rounded-lg border border-[#8E4963]/45 bg-[#1F0C15] p-1"
            >
              {(
                [
                  { id: 'all', label: `Все (${totalQuestions})` },
                  { id: 'unanswered', label: `Без ответа (${totalQuestions - answeredCount})` },
                  { id: 'answered', label: `Пройденные (${answeredCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={quizFilter === tab.id}
                  onClick={() => setQuizFilter(tab.id)}
                  className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    quizFilter === tab.id
                      ? 'bg-[#8B3F59] text-[#F6EAEF]'
                      : 'text-[#CFAAB6] hover:text-[#F6EAEF]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {progress.quizFinished && (
              <button
                type="button"
                onClick={onRetakeQuiz}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#D4A5B5]/55 bg-[#2B121D] px-4 py-2 text-xs font-medium text-[#F6EAEF] transition-colors hover:bg-[#8B3F59] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Пройти тест заново</span>
              </button>
            )}
          </div>
        </div>

        {/* Visual Progress Indicator Bar */}
        <div className="album-card rounded-lg bg-[#28111B]/80 p-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#F6EAEF]">
              Индикатор прохождения теста
            </span>
            <span className="font-mono font-medium text-[#E5C3CE] tabular-nums">
              {answeredCount} / {totalQuestions} ({progressPercent}%)
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2.5 w-full overflow-hidden rounded-full bg-[#180910]"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#8B3F59] to-[#D4A5B5] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {progress.quizFinished && (
          <div className="album-card rounded-lg border-[#D4A5B5]/45 bg-[#2C131E] p-6 space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-[#E2B5C4]">
              Результат проверки
            </p>
            <p className="font-serif text-3xl font-semibold text-[#F6EAEF] tabular-nums">
              {correctQuizCount} из {totalQuestions} правильных ответов
            </p>
            <p className="text-sm text-[#EAD3DC]">
              {correctQuizCount >= 8
                ? 'Превосходное знание драматургии А. Н. Островского и деталей «Грозы».'
                : correctQuizCount >= 5
                  ? 'Хорошая основа. Загляните в «Каталог пьес» и побеседуйте с героями, чтобы закрепить детали.'
                  : 'Рекомендуем прочитать досье в «Каталоге пьес» и вернуться к тесту повторно.'}
            </p>
          </div>
        )}

        <div className="space-y-5">
          {visibleQuestions.length === 0 ? (
            <div className="album-card rounded-lg p-8 text-center text-sm text-[#CFAAB6]">
              В выбранном фильтре вопросов нет. Переключитесь на вкладку «Все».
            </div>
          ) : (
            visibleQuestions.map(({ q, index: qIdx }) => {
              const selectedOption = progress.quizAnswers[q.id];
              const isAnswered = selectedOption !== undefined;
              const isCorrect = selectedOption === q.correctIndex;

              return (
                <div
                  key={q.id}
                  className="album-card rounded-lg p-6 sm:p-7 space-y-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-serif text-xl font-semibold leading-snug text-[#F6EAEF] sm:text-2xl">
                      <span className="mr-2.5 font-mono text-base font-medium text-[#E2B5C4] tabular-nums">
                        {String(qIdx + 1).padStart(2, '0')}.
                      </span>
                      {q.question}
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => {
                      const chosenThis = selectedOption === optIdx;
                      const showResult = progress.quizFinished || isAnswered;
                      const isRightOption = optIdx === q.correctIndex;

                      let optionStyle =
                        'border-[#8E4963]/45 bg-[#1F0C15] text-[#F6EAEF] hover:border-[#D4A5B5]/70 hover:bg-[#341624]';
                      if (showResult) {
                        if (isRightOption) {
                          optionStyle =
                            'border-[#D4A5B5] bg-[#8B3F59] text-[#F6EAEF] font-medium';
                        } else if (chosenThis && !isRightOption) {
                          optionStyle =
                            'border-[#E1889B] bg-[#521A2B]/85 text-[#F4B4C2]';
                        } else {
                          optionStyle = 'border-[#8E4963]/30 bg-[#1B0A12] text-[#CFAAB6]';
                        }
                      } else if (chosenThis) {
                        optionStyle = 'border-[#D4A5B5] bg-[#8B3F59] text-[#F6EAEF] font-medium';
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => onSelectQuizAnswer(q.id, optIdx)}
                          className={`flex cursor-pointer items-center justify-between gap-3 rounded-md border px-4 py-3.5 text-left text-sm transition-colors ${optionStyle}`}
                        >
                          <span>{opt}</span>
                          {chosenThis && (
                            <span className="font-mono text-xs shrink-0">Выбрано</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {isAnswered && (
                    <div
                      className={`flex items-start gap-2.5 rounded-md border p-4 text-xs leading-relaxed ${
                        isCorrect
                          ? 'border-[#D4A5B5]/45 bg-[#8B3F59]/25 text-[#F6EAEF]'
                          : 'border-[#E1889B]/55 bg-[#521A2B]/80 text-[#F4B4C2]'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#E5C3CE]" />
                      ) : (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E1889B]" />
                      )}
                      <div>
                        <span className="font-semibold">
                          {isCorrect ? 'Верно. ' : 'Неверно. '}
                        </span>
                        <span>{q.commentary}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {!progress.quizFinished && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#8E4963]/35 pt-6">
            <p className="text-sm text-[#CFAAB6] tabular-nums">
              Отвечено на {answeredCount} из {totalQuestions} вопросов
            </p>
            <button
              type="button"
              disabled={answeredCount === 0}
              onClick={onFinishQuiz}
              className="cursor-pointer rounded-md bg-[#8B3F59] px-6 py-3 text-sm font-medium text-[#F6EAEF] transition-colors hover:bg-[#9E4B67] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              Подвести итог теста
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
