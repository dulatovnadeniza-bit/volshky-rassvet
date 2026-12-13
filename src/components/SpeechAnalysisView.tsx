import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { SECTION_ILLUSTRATIONS, SPEECH_EXERCISES } from '../data/ostrovskyData';

interface SpeechResultState {
  selectedRuleId: string;
  isCorrect: boolean;
  aiExplanation?: string;
}

interface SpeechAnalysisViewProps {
  completedMap: Record<string, { selectedRuleId: string; isCorrect: boolean }>;
  onSaveSpeechResult: (exerciseId: string, selectedRuleId: string, isCorrect: boolean) => void;
}

export function SpeechAnalysisView({
  completedMap,
  onSaveSpeechResult,
}: SpeechAnalysisViewProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [selectedRuleId, setSelectedRuleId] = useState<string | null>(null);
  const [resultsByExercise, setResultsByExercise] = useState<Record<string, SpeechResultState>>({});
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const exercise = SPEECH_EXERCISES[activeIndex];
  const currentResult = resultsByExercise[exercise.id];
  const solvedCount = Object.keys(completedMap).length;

  const handleSelectExercise = (idx: number) => {
    setActiveIndex(idx);
    setShowHint(false);
    setAnalysisError(null);
    const nextEx = SPEECH_EXERCISES[idx];
    const saved = resultsByExercise[nextEx.id] || completedMap[nextEx.id];
    setSelectedRuleId(saved ? saved.selectedRuleId : null);
  };

  const handleSubmitCheck = async () => {
    if (!selectedRuleId || isAnalyzing) return;
    setAnalysisError(null);

    const chosenRule = exercise.rules.find((r) => r.id === selectedRuleId);
    const correctRule = exercise.rules.find((r) => r.id === exercise.correctRuleId);
    if (!chosenRule || !correctRule) return;

    const isCorrect = selectedRuleId === exercise.correctRuleId;
    onSaveSpeechResult(exercise.id, selectedRuleId, isCorrect);

    setResultsByExercise((prev) => ({
      ...prev,
      [exercise.id]: {
        selectedRuleId,
        isCorrect,
        aiExplanation: prev[exercise.id]?.aiExplanation,
      },
    }));

    setIsAnalyzing(true);
    try {
      const fullQuote = `${exercise.quoteBeforeError}${exercise.faultyFragment}${exercise.quoteAfterError}`;
      const correctedQuote = `${exercise.quoteBeforeError}${exercise.correctedFragment}${exercise.quoteAfterError}`;
      const response = await fetch('/api/speech-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exerciseId: exercise.id,
          characterName: exercise.characterName,
          quote: fullQuote,
          faultyFragment: exercise.faultyFragment,
          selectedRuleTitle: chosenRule.title,
          correctRuleTitle: correctRule.title,
          correctedQuote,
          isCorrect,
        }),
      });

      const data = (await response.json()) as { explanation?: string; error?: string };
      if (!response.ok || !data.explanation) {
        throw new Error(data.error || 'Не удалось получить объяснение от ИИ.');
      }

      setResultsByExercise((prev) => ({
        ...prev,
        [exercise.id]: {
          selectedRuleId,
          isCorrect,
          aiExplanation: data.explanation,
        },
      }));
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Ошибка запроса к ИИ.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="animate-album-reveal mx-auto max-w-[1360px] px-6 py-10 space-y-10">
      {/* Header with watercolor quill illustration (Sunny Yellow & Coral Museum Accent) */}
      <div
        className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-[#F4D46B]/60 bg-[#FFFDF7] p-6 sm:p-8 lg:grid-cols-12"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 60% 60% at 88% 18%, rgba(244, 212, 107, 0.28), transparent 62%), radial-gradient(ellipse 45% 45% at 14% 85%, rgba(233, 154, 125, 0.2), transparent 58%)',
        }}
      >
        <div className="space-y-3 lg:col-span-8">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#6E5010]">
            Зал III · Солнечно-коралловый зал · Игры и стилистика XIX века
          </p>
          <h1 className="font-serif text-4xl font-semibold text-[#252A26] sm:text-5xl">
            Разбор речи героя
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#5B6059]">
            В каждой стилизованной реплике допущена намеренная речевая или стилистическая ошибка. Изучите выделенный фрагмент, при необходимости откройте подсказку, выберите правило и получите разбор ИИ.
          </p>
          <p className="pt-1 text-xs text-[#5B6059] tabular-nums">
            Выполнено заданий:{' '}
            <span className="font-mono font-medium text-[#873923]">{solvedCount}</span> из{' '}
            <span className="font-mono text-[#252A26]">{SPEECH_EXERCISES.length}</span>
          </p>
        </div>

        <div className="lg:col-span-4">
          <div className="portrait-art-frame p-1.5">
            <img
              src={SECTION_ILLUSTRATIONS.speech}
              alt="Акварельная зарисовка: перо, чернильница и рукопись"
              referrerPolicy="no-referrer"
              className="aspect-[4/3] w-full rounded object-cover"
            />
          </div>
        </div>
      </div>

      {/* Exercise Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {SPEECH_EXERCISES.map((ex, idx) => {
          const isCurrent = idx === activeIndex;
          const prevStatus = resultsByExercise[ex.id] || completedMap[ex.id];
          return (
            <button
              key={ex.id}
              type="button"
              onClick={() => handleSelectExercise(idx)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isCurrent
                  ? 'border-[#245B4A] bg-[#245B4A] text-[#F7F3E9]'
                  : 'border-[#B69A61]/40 bg-[#FBF8F1] text-[#30332F] hover:border-[#245B4A]/60 hover:bg-[#F1EBDD]'
              }`}
            >
              <span className="font-mono tabular-nums">0{idx + 1}.</span>
              <span>{ex.characterName}</span>
              {prevStatus && (
                <span aria-label={prevStatus.isCorrect ? 'Верно' : 'Разобрано'}>
                  {prevStatus.isCorrect ? '✓' : '·'}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main Exercise Card */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="album-card space-y-6 rounded-lg p-7 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#B69A61]/30 pb-4">
            <div className="flex items-center gap-2 text-xs text-[#777267]">
              <span className="font-semibold text-[#30332F]">{exercise.characterName}</span>
              <span aria-hidden="true" className="text-[#B69A61]">
                ·
              </span>
              <span>Пьеса «{exercise.playTitle}»</span>
            </div>

            <button
              type="button"
              onClick={() => setShowHint((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#344D65] hover:text-[#245B4A] hover:underline whitespace-nowrap shrink-0"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>{showHint ? 'Скрыть подсказку' : 'Подсказка'}</span>
            </button>
          </div>

          <p className="text-xs text-[#777267]">Ситуация: {exercise.context}</p>

          <blockquote className="rounded-md border border-[#B69A61]/35 bg-[#F1EBDD]/70 p-6 font-serif text-2xl leading-relaxed text-[#30332F]">
            <span>«{exercise.quoteBeforeError}</span>
            <mark className="rounded bg-[#B8755B]/18 px-1.5 py-0.5 text-[#8C4E37] underline decoration-[#B8755B]/75 decoration-wavy underline-offset-4">
              {exercise.faultyFragment}
            </mark>
            <span>{exercise.quoteAfterError}»</span>
          </blockquote>

          {showHint && (
            <div className="rounded-md border border-[#344D65]/30 bg-[#344D65]/8 p-4 text-sm text-[#344D65]">
              <strong>Подсказка:</strong> {exercise.hint}
            </div>
          )}

          {/* Rule selection */}
          <div className="space-y-3">
            <p className="text-xs font-medium uppercase tracking-wider text-[#777267]">
              Выберите правило, объясняющее ошибку:
            </p>
            <div className="space-y-2.5">
              {exercise.rules.map((rule) => {
                const isSelected = selectedRuleId === rule.id;
                return (
                  <button
                    key={rule.id}
                    type="button"
                    onClick={() => setSelectedRuleId(rule.id)}
                    className={`w-full cursor-pointer rounded-md border p-4 text-left transition-colors ${
                      isSelected
                        ? 'border-[#245B4A] bg-[#245B4A]/8'
                        : 'border-[#B69A61]/35 bg-[#F7F3E9]/70 hover:border-[#245B4A]/55'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#30332F]">{rule.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#777267]">
                      {rule.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <button
              type="button"
              disabled={!selectedRuleId || isAnalyzing}
              onClick={handleSubmitCheck}
              className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#245B4A] px-5 py-2.5 text-sm font-medium text-[#F7F3E9] transition-colors hover:bg-[#1C483B] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>ИИ готовит разбор…</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Проверить и получить объяснение ИИ</span>
                </>
              )}
            </button>

            {activeIndex < SPEECH_EXERCISES.length - 1 && (
              <button
                type="button"
                onClick={() => handleSelectExercise(activeIndex + 1)}
                className="cursor-pointer text-sm font-medium text-[#344D65] hover:text-[#245B4A] hover:underline whitespace-nowrap shrink-0"
              >
                Следующая реплика →
              </button>
            )}
          </div>
        </div>

        {/* Right: Verification & AI Explanation */}
        <aside className="space-y-5 lg:col-span-5">
          <div className="album-card rounded-lg p-6 space-y-5">
            <h2 className="font-serif text-2xl font-semibold text-[#30332F]">
              Филологическое заключение
            </h2>

            {!currentResult ? (
              <p className="text-sm leading-relaxed text-[#777267]">
                Выберите один из вариантов языкового правила слева и нажмите «Проверить и получить объяснение ИИ». Здесь появится разбор ошибки, исправленная реплика и комментарий нейросети.
              </p>
            ) : (
              <div className="space-y-5">
                <div
                  className={`flex items-start gap-3 rounded-md border p-4 ${
                    currentResult.isCorrect
                      ? 'border-[#245B4A]/35 bg-[#245B4A]/8 text-[#245B4A]'
                      : 'border-[#B8755B]/45 bg-[#B8755B]/12 text-[#8C4E37]'
                  }`}
                >
                  {currentResult.isCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                  )}
                  <div className="space-y-1 text-sm">
                    <p className="font-semibold">
                      {currentResult.isCorrect
                        ? 'Верно! Вы точно определили характер ошибки.'
                        : 'Почти! Правильное правило здесь другое.'}
                    </p>
                    <p className="text-xs opacity-90">
                      Нормативный ориентир:{' '}
                      {exercise.rules.find((r) => r.id === exercise.correctRuleId)?.title}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 border-t border-[#B69A61]/30 pt-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-[#777267]">
                    Как звучит в духе пьесы:
                  </p>
                  <p className="font-serif text-lg italic leading-relaxed text-[#30332F]">
                    «{exercise.quoteBeforeError}
                    <span className="font-semibold text-[#245B4A]">
                      {exercise.correctedFragment}
                    </span>
                    {exercise.quoteAfterError}»
                  </p>
                </div>

                <div className="space-y-2 border-t border-[#B69A61]/30 pt-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-[#777267]">
                    Объяснение ИИ
                  </p>
                  {isAnalyzing && !currentResult.aiExplanation ? (
                    <div className="flex items-center gap-2 text-sm text-[#777267]">
                      <Loader2 className="h-4 w-4 animate-spin text-[#245B4A]" />
                      <span>Формируем филологический комментарий…</span>
                    </div>
                  ) : analysisError ? (
                    <div className="flex items-start gap-2 rounded-md border border-[#B8755B]/45 bg-[#B8755B]/12 p-3 text-xs text-[#8C4E37]">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{analysisError}</span>
                    </div>
                  ) : (
                    <p className="whitespace-pre-line text-sm leading-relaxed text-[#30332F]/90">
                      {currentResult.aiExplanation}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
