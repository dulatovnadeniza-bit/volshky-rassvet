import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  TREASURY_QUIZ_QUESTIONS,
  type TreasuryWordItem,
} from '../../data/treasuryData';

interface TreasuryQuizPanelProps {
  bestResult: { score: number; total: number } | null;
  wordsById: Map<string, TreasuryWordItem>;
  onCompleteQuiz: (score: number, total: number) => void;
  onOpenWord: (word: TreasuryWordItem) => void;
}

export function TreasuryQuizPanel({
  bestResult,
  wordsById,
  onCompleteQuiz,
  onOpenWord,
}: TreasuryQuizPanelProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [checkedQuestions, setCheckedQuestions] = useState<Record<string, boolean>>({});
  const [showSummary, setShowSummary] = useState<boolean>(false);

  const total = TREASURY_QUIZ_QUESTIONS.length;
  const checkedCount = Object.keys(checkedQuestions).length;

  const currentScore = useMemo(() => {
    return TREASURY_QUIZ_QUESTIONS.reduce((acc, q) => {
      if (!checkedQuestions[q.id]) return acc;
      return selectedAnswers[q.id] === q.correctIndex ? acc + 1 : acc;
    }, 0);
  }, [checkedQuestions, selectedAnswers]);

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    if (checkedQuestions[questionId]) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleCheckQuestion = (questionId: string) => {
    if (typeof selectedAnswers[questionId] !== 'number') return;
    const nextChecked = { ...checkedQuestions, [questionId]: true };
    setCheckedQuestions(nextChecked);

    if (Object.keys(nextChecked).length === total) {
      const finalScore = TREASURY_QUIZ_QUESTIONS.reduce((acc, q) => {
        return selectedAnswers[q.id] === q.correctIndex ? acc + 1 : acc;
      }, 0);
      setShowSummary(true);
      onCompleteQuiz(finalScore, total);
    }
  };

  const handleFinishAll = () => {
    const allChecked: Record<string, boolean> = {};
    let score = 0;
    for (const q of TREASURY_QUIZ_QUESTIONS) {
      allChecked[q.id] = true;
      if (selectedAnswers[q.id] === q.correctIndex) {
        score += 1;
      }
    }
    setCheckedQuestions(allChecked);
    setShowSummary(true);
    onCompleteQuiz(score, total);
  };

  const handleReset = () => {
    setSelectedAnswers({});
    setCheckedQuestions({});
    setShowSummary(false);
  };

  const answeredCount = Object.keys(selectedAnswers).length;

  return (
    <section
      id="treasury-quiz-section"
      aria-labelledby="treasury-quiz-heading"
      className="rounded-2xl border border-[#C29F53]/45 bg-[#FFFDF7] p-6 shadow-[0_18px_46px_-26px_rgba(37,42,38,0.18)] sm:p-9"
    >
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#C29F53]/30 pb-6 lg:flex-row lg:items-end">
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#294E3B]">
            Проверка знаний
          </p>
          <h2
            id="treasury-quiz-heading"
            className="font-serif text-3xl font-semibold text-[#252A26] sm:text-4xl"
          >
            Мини-викторина по значениям слов
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-[#5B6059]">
            Выберите верное толкование или этимологию слова и нажмите «Проверить ответ».
            Прогресс и лучший результат сохраняются автоматически.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#5B6059] shrink-0">
          <span className="font-mono tabular-nums text-[#252A26]">
            Проверено: <strong className="text-[#294E3B]">{checkedCount}</strong> / {total}
          </span>
          <span aria-hidden="true" className="text-[#C29F53]">
            ·
          </span>
          <span className="font-mono tabular-nums text-[#252A26]">
            Верно сейчас: <strong className="text-[#6E5010]">{currentScore}</strong>
          </span>
          {bestResult && (
            <>
              <span aria-hidden="true" className="text-[#C29F53]">
                ·
              </span>
              <span className="font-mono tabular-nums text-[#1F4E63]">
                Рекорд: {bestResult.score} / {bestResult.total}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Questions List */}
      <div className="mt-7 grid grid-cols-1 gap-5 lg:grid-cols-2">
        {TREASURY_QUIZ_QUESTIONS.map((q, index) => {
          const picked = selectedAnswers[q.id];
          const isChecked = Boolean(checkedQuestions[q.id]);
          const isCorrect = isChecked && picked === q.correctIndex;
          const relatedWord = wordsById.get(q.wordId);

          return (
            <article
              key={q.id}
              className="flex flex-col justify-between rounded-xl border border-[#C29F53]/35 bg-[#FFF8E9]/70 p-5"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 text-xs text-[#5B6059]">
                  <span className="font-mono font-medium text-[#6E5010] tabular-nums">
                    Вопрос {index + 1} · {q.wordLabel}
                  </span>
                  {isChecked && (
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        isCorrect ? 'text-[#294E3B]' : 'text-[#873923]'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Верно</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Есть ошибка</span>
                        </>
                      )}
                    </span>
                  )}
                </div>

                <h3 className="font-serif text-xl font-semibold leading-snug text-[#252A26]">
                  {q.prompt}
                </h3>

                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const isSelected = picked === optIdx;
                    const isRightOpt = optIdx === q.correctIndex;

                    let optionStyle =
                      'border-[#C29F53]/35 bg-[#FFFDF7] text-[#252A26] hover:border-[#294E3B]/55';
                    if (isChecked) {
                      if (isRightOpt) {
                        optionStyle =
                          'border-[#294E3B] bg-[#A9BDA0]/30 text-[#1F3D2E] font-medium';
                      } else if (isSelected && !isRightOpt) {
                        optionStyle =
                          'border-[#873923]/60 bg-[#E99A7D]/25 text-[#873923]';
                      } else {
                        optionStyle =
                          'border-[#C29F53]/20 bg-[#FFFDF7]/60 text-[#5B6059]';
                      }
                    } else if (isSelected) {
                      optionStyle =
                        'border-[#294E3B] bg-[#F9F0DB] text-[#252A26] font-medium';
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={isChecked}
                        onClick={() => handleSelectOption(q.id, optIdx)}
                        className={`flex w-full cursor-pointer items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-left text-sm leading-snug transition-colors disabled:cursor-default ${optionStyle}`}
                      >
                        <span className="font-mono text-xs text-[#6E5010] tabular-nums pt-0.5">
                          {optIdx + 1}.
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 space-y-3 border-t border-[#C29F53]/25 pt-3.5">
                {!isChecked ? (
                  <button
                    type="button"
                    disabled={typeof picked !== 'number'}
                    onClick={() => handleCheckQuestion(q.id)}
                    className="inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-lg bg-[#294E3B] px-4 py-2 text-xs font-medium text-[#FFF8E9] transition-colors hover:bg-[#1F3D2E] disabled:cursor-not-allowed disabled:bg-[#A9BDA0]/55 disabled:text-[#5B6059]"
                  >
                    Проверить ответ
                  </button>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs leading-relaxed text-[#252A26]">{q.explanation}</p>
                    {relatedWord && (
                      <button
                        type="button"
                        onClick={() => onOpenWord(relatedWord)}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#1F4E63] hover:text-[#294E3B]"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Открыть слово «{relatedWord.word}» в словаре →</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Bottom Action & Result Summary */}
      <div className="mt-7 flex flex-col justify-between gap-4 border-t border-[#C29F53]/30 pt-6 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={answeredCount === 0}
            onClick={handleFinishAll}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg bg-[#294E3B] px-5 py-2.5 text-sm font-medium text-[#FFF8E9] transition-colors hover:bg-[#1F3D2E] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
          >
            <Award className="h-4 w-4 text-[#F4D46B]" />
            <span>Показать итог викторины</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg border border-[#C29F53]/60 bg-[#FFF8E9] px-4 py-2.5 text-sm font-medium text-[#252A26] transition-colors hover:border-[#294E3B] hover:text-[#294E3B] whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4 text-[#6E5010]" />
            <span>Пройти заново</span>
          </button>
        </div>

        {showSummary && (
          <div className="rounded-xl border border-[#294E3B]/40 bg-[#F9F0DB] px-5 py-3 text-sm text-[#252A26]">
            <span className="font-serif text-lg font-semibold text-[#294E3B]">
              Результат: {currentScore} из {total}
            </span>
            <span className="ml-2 text-xs text-[#5B6059]">
              {currentScore >= 9
                ? 'Превосходное знание языка XIX века!'
                : currentScore >= 6
                  ? 'Хороший результат — загляните в карточки трудных слов.'
                  : 'Откройте слова в сокровищнице и попробуйте ещё раз.'}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
