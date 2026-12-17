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
      {/* Header with watercolor illustration (Sky Blue & Lavender Museum Accent) */}
      <div
        className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-[#A9D8E8]/60 bg-[#FFFDF7] p-6 sm:p-8 lg:grid-cols-12"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 60% 60% at 88% 18%, rgba(169, 216, 232, 0.28), transparent 62%), radial-gradient(ellipse 45% 45% at 14% 85%, rgba(217, 198, 232, 0.25), transparent 58%)',
        }}
      >
        <div className="space-y-3 lg:col-span-8">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#1F4E63]">
            Зал V · Голубой и лавандовый зал · Игры, тест и достижения
          </p>
          <h1 className="font-serif text-4xl font-semibold text-[#252A26] sm:text-5xl">
            Тесты, задания и прогресс
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#5B6059]">
            Ваши результаты по изучению пьес, беседам с героями, речевым разборам и тесту сохраняются в браузере автоматически.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={onResetAllProgress}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E99A7D]/65 bg-[#FFFDF7] px-4 py-2 text-xs font-medium text-[#873923] transition-colors hover:bg-[#E99A7D] hover:text-[#252A26] whitespace-nowrap shrink-0"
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
              className="aspect-[4/3] w-full rounded object-cover"
            />
          </div>
        </div>
      </div>

      {/* Progress Overview Grid */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
        <div className="album-card rounded-2xl border-[#A9BDA0]/55 bg-gradient-to-br from-[#A9BDA0]/16 to-[#FFFDF7] p-5 space-y-1.5">
          <p className="text-xs text-[#5B6059]">Каталог пьес</p>
          <p className="font-mono text-2xl font-medium text-[#294E3B] tabular-nums">
            {progress.playsViewed.length} / {PLAYS_CATALOG.length}
          </p>
          <p className="text-xs text-[#5B6059]">досье изучено</p>
        </div>

        <div className="album-card rounded-2xl border-[#E99A7D]/55 bg-gradient-to-br from-[#E99A7D]/16 to-[#FFFDF7] p-5 space-y-1.5">
          <p className="text-xs text-[#5B6059]">Ожившие герои и Катерина</p>
          <p className="font-mono text-2xl font-medium text-[#873923] tabular-nums">
            {
              ALIVE_HEROES_LIST.filter((hero) =>
                progress.charactersChatted.includes(hero.id),
              ).length
            }{' '}
            / {ALIVE_HEROES_LIST.length}
          </p>
          <p className="text-xs text-[#5B6059]">героев открыто в музее</p>
        </div>

        <div className="album-card rounded-2xl border-[#F4D46B]/60 bg-gradient-to-br from-[#F4D46B]/18 to-[#FFFDF7] p-5 space-y-1.5">
          <p className="text-xs text-[#5B6059]">Разбор речи</p>
          <p className="font-mono text-2xl font-medium text-[#6E5010] tabular-nums">
            {speechDoneCount} / {SPEECH_EXERCISES.length}
          </p>
          <p className="text-xs text-[#5B6059]">верно с попытки: {speechCorrectCount}</p>
        </div>

        <div className="album-card rounded-2xl border-[#A9D8E8]/60 bg-gradient-to-br from-[#A9D8E8]/20 to-[#FFFDF7] p-5 space-y-1.5">
          <p className="text-xs text-[#5B6059]">Музей объектов</p>
          <p className="font-mono text-2xl font-medium text-[#1F4E63] tabular-nums">
            {progress.itemsAnalyzed}
          </p>
          <p className="text-xs text-[#5B6059]">предметов проверено</p>
        </div>

        <div className="album-card rounded-2xl border-[#D9C6E8]/65 bg-gradient-to-br from-[#D9C6E8]/22 to-[#FFFDF7] p-5 space-y-1.5">
          <p className="text-xs text-[#5B6059]">Итог теста</p>
          <p className="font-mono text-2xl font-medium text-[#51366B] tabular-nums">
            {correctQuizCount} / {totalQuestions}
          </p>
          <p className="text-xs text-[#777267]">отвечено: {answeredCount} из {totalQuestions}</p>
        </div>
      </section>

      {/* Interactive Quiz with Progress Indicator & Comfortable Cards */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1">
            <h2 className="font-serif text-3xl font-semibold text-[#30332F]">
              Тест по драме «Гроза» и пьесам Островского
            </h2>
            <p className="text-xs text-[#777267]">
              Выбранные варианты выделяются изумрудным цветом и сразу показывают пояснение.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label="Фильтр вопросов теста"
              className="flex items-center gap-1 rounded-lg border border-[#B69A61]/35 bg-[#F1EBDD] p-1"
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
                      ? 'bg-[#245B4A] text-[#F7F3E9]'
                      : 'text-[#777267] hover:text-[#30332F]'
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
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#344D65] bg-[#FBF8F1] px-4 py-2 text-xs font-medium text-[#344D65] transition-colors hover:bg-[#344D65] hover:text-[#F7F3E9] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Пройти тест заново</span>
              </button>
            )}
          </div>
        </div>

        {/* Visual Progress Indicator Bar */}
        <div className="album-card rounded-lg bg-[#F1EBDD]/70 p-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#30332F]">
              Индикатор прохождения теста
            </span>
            <span className="font-mono font-medium text-[#245B4A] tabular-nums">
              {answeredCount} / {totalQuestions} ({progressPercent}%)
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2.5 w-full overflow-hidden rounded-full bg-[#E9E0CE]"
          >
            <div
              className="h-full rounded-full bg-[#245B4A] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {progress.quizFinished && (
          <div className="album-card rounded-lg border-[#245B4A]/45 bg-[#FBF8F1] p-6 space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-[#477C78]">
              Результат проверки
            </p>
            <p className="font-serif text-3xl font-semibold text-[#245B4A] tabular-nums">
              {correctQuizCount} из {totalQuestions} правильных ответов
            </p>
            <p className="text-sm text-[#30332F]">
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
            <div className="album-card rounded-lg p-8 text-center text-sm text-[#777267]">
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
                    <h3 className="font-serif text-xl font-semibold leading-snug text-[#30332F] sm:text-2xl">
                      <span className="mr-2.5 font-mono text-base font-medium text-[#245B4A] tabular-nums">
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
                        'border-[#B69A61]/40 bg-[#F7F3E9] text-[#30332F] hover:border-[#245B4A] hover:bg-[#F1EBDD]';
                      if (showResult) {
                        if (isRightOption) {
                          optionStyle =
                            'border-[#245B4A] bg-[#245B4A] text-[#F7F3E9] font-medium';
                        } else if (chosenThis && !isRightOption) {
                          optionStyle =
                            'border-[#B8755B] bg-[#B8755B]/15 text-[#8C4E37]';
                        } else {
                          optionStyle = 'border-[#B69A61]/30 bg-[#FBF8F1] text-[#777267]';
                        }
                      } else if (chosenThis) {
                        optionStyle = 'border-[#245B4A] bg-[#245B4A] text-[#F7F3E9] font-medium';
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
                          ? 'border-[#245B4A]/35 bg-[#245B4A]/8 text-[#245B4A]'
                          : 'border-[#B8755B]/45 bg-[#B8755B]/12 text-[#8C4E37]'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      ) : (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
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
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#B69A61]/35 pt-6">
            <p className="text-sm text-[#777267] tabular-nums">
              Отвечено на {answeredCount} из {totalQuestions} вопросов
            </p>
            <button
              type="button"
              disabled={answeredCount === 0}
              onClick={onFinishQuiz}
              className="cursor-pointer rounded-md bg-[#245B4A] px-6 py-3 text-sm font-medium text-[#F7F3E9] transition-colors hover:bg-[#1C483B] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              Подвести итог теста
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
