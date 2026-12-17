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
      {/* Header with watercolor quill illustration (Dark Rose Accent) */}
      <div
        className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-[#8E4963]/55 bg-[#28111B]/92 p-6 sm:p-8 lg:grid-cols-12"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 60% 60% at 88% 18%, rgba(168, 92, 122, 0.24), transparent 62%), radial-gradient(ellipse 45% 45% at 14% 85%, rgba(139, 63, 89, 0.18), transparent 58%)',
        }}
      >
        <div className="space-y-3 lg:col-span-8">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#E2B5C4]">
            Игры и стилистика XIX века · Речь персонажей
          </p>
          <h1 className="font-serif text-4xl font-semibold text-[#F6EAEF] sm:text-5xl">
            Игры и разбор речи героя
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#CFAAB6]">
            В каждой стилизованной реплике допущена намеренная речевая или стилистическая ошибка. Изучите выделенный фрагмент, при необходимости откройте подсказку, выберите правило и получите разбор ИИ.
          </p>
          <p className="pt-1 text-xs text-[#CFAAB6] tabular-nums">
            Выполнено заданий:{' '}
            <span className="font-mono font-medium text-[#E5C3CE]">{solvedCount}</span> из{' '}
            <span className="font-mono text-[#F6EAEF]">{SPEECH_EXERCISES.length}</span>
          </p>
        </div>

        <div className="lg:col-span-4">
          <div className="portrait-art-frame p-1.5">
            <img
              src={SECTION_ILLUSTRATIONS.speech}
              alt="Акварельная зарисовка: перо, чернильница и рукопись"
              referrerPolicy="no-referrer"
              style={{ filter: 'sepia(0.18) hue-rotate(308deg) saturate(0.92)' }}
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
                  ? 'border-[#D4A5B5]/60 bg-[#8B3F59] text-[#F6EAEF]'
                  : 'border-[#8E4963]/45 bg-[#2B121D] text-[#F6EAEF] hover:border-[#D4A5B5]/60 hover:bg-[#3A1927]'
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
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#8E4963]/35 pb-4">
            <div className="flex items-center gap-2 text-xs text-[#CFAAB6]">
              <span className="font-semibold text-[#F6EAEF]">{exercise.characterName}</span>
              <span aria-hidden="true" className="text-[#D4A5B5]">
                ·
              </span>
              <span>Пьеса «{exercise.playTitle}»</span>
            </div>

            <button
              type="button"
              onClick={() => setShowHint((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#E2B5C4] hover:text-[#F6EAEF] hover:underline whitespace-nowrap shrink-0"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>{showHint ? 'Скрыть подсказку' : 'Подсказка'}</span>
            </button>
          </div>

          <p className="text-xs text-[#CFAAB6]">Ситуация: {exercise.context}</p>

          <blockquote className="rounded-md border border-[#8E4963]/40 bg-[#1F0C15] p-6 font-serif text-2xl leading-relaxed text-[#F6EAEF]">
            <span>«{exercise.quoteBeforeError}</span>
            <mark className="rounded bg-[#8B3F59]/45 px-1.5 py-0.5 text-[#FFDCE6] underline decoration-[#E1889B]/85 decoration-wavy underline-offset-4">
              {exercise.faultyFragment}
            </mark>
            <span>{exercise.quoteAfterError}»</span>
          </blockquote>

          {showHint && (
            <div className="rounded-md border border-[#D4A5B5]/35 bg-[#3A1927] p-4 text-sm text-[#EAD3DC]">
              <strong className="text-[#F6EAEF]">Подсказка:</strong> {exercise.hint}
            </div>
          )}

          {/* Rule selection */}
          <div className="space-y-3">
            <p className="text-xs font-medium uppercase tracking-wider text-[#CFAAB6]">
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
                        ? 'border-[#D4A5B5] bg-[#8B3F59]/30'
                        : 'border-[#8E4963]/40 bg-[#1F0C15]/85 hover:border-[#D4A5B5]/60 hover:bg-[#341624]'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#F6EAEF]">{rule.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#CFAAB6]">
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
              className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#8B3F59] px-5 py-2.5 text-sm font-medium text-[#F6EAEF] transition-colors hover:bg-[#9E4B67] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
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
                className="cursor-pointer text-sm font-medium text-[#E2B5C4] hover:text-[#F6EAEF] hover:underline whitespace-nowrap shrink-0"
              >
                Следующая реплика →
              </button>
            )}
          </div>
        </div>

        {/* Right: Verification & AI Explanation */}
        <aside className="space-y-5 lg:col-span-5">
          <div className="album-card rounded-lg p-6 space-y-5">
            <h2 className="font-serif text-2xl font-semibold text-[#F6EAEF]">
              Филологическое заключение
            </h2>

            {!currentResult ? (
              <p className="text-sm leading-relaxed text-[#CFAAB6]">
                Выберите один из вариантов языкового правила слева и нажмите «Проверить и получить объяснение ИИ». Здесь появится разбор ошибки, исправленная реплика и комментарий нейросети.
              </p>
            ) : (
              <div className="space-y-5">
                <div
                  className={`flex items-start gap-3 rounded-md border p-4 ${
                    currentResult.isCorrect
                      ? 'border-[#D4A5B5]/50 bg-[#8B3F59]/25 text-[#F6EAEF]'
                      : 'border-[#E1889B]/55 bg-[#521A2B]/80 text-[#F4B4C2]'
                  }`}
                >
                  {currentResult.isCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#E5C3CE]" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#E1889B]" />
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

                <div className="space-y-1.5 border-t border-[#8E4963]/35 pt-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-[#CFAAB6]">
                    Как звучит в духе пьесы:
                  </p>
                  <p className="font-serif text-lg italic leading-relaxed text-[#F6EAEF]">
                    «{exercise.quoteBeforeError}
                    <span className="font-semibold text-[#E5C3CE]">
                      {exercise.correctedFragment}
                    </span>
                    {exercise.quoteAfterError}»
                  </p>
                </div>

                <div className="space-y-2 border-t border-[#8E4963]/35 pt-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-[#CFAAB6]">
                    Объяснение ИИ
                  </p>
                  {isAnalyzing && !currentResult.aiExplanation ? (
                    <div className="flex items-center gap-2 text-sm text-[#CFAAB6]">
                      <Loader2 className="h-4 w-4 animate-spin text-[#E2B5C4]" />
                      <span>Формируем филологический комментарий…</span>
                    </div>
                  ) : analysisError ? (
                    <div className="flex items-start gap-2 rounded-md border border-[#E1889B]/55 bg-[#521A2B]/80 p-3 text-xs text-[#F4B4C2]">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{analysisError}</span>
                    </div>
                  ) : (
                    <p className="whitespace-pre-line text-sm leading-relaxed text-[#EAD3DC]">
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
