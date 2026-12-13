import { type RefObject } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { EMOTION_LABELS, type KaterinaEmotion } from './KaterinaPortraitStage';

export interface KaterinaChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  emotion?: KaterinaEmotion;
  hasMore?: boolean;
  suggestedFollowUp?: string;
  audioDataUrl?: string;
  syncedVideoUrl?: string;
}

interface KaterinaDialoguePanelProps {
  messages: KaterinaChatMessage[];
  inputText: string;
  onInputChange: (val: string) => void;
  onSendQuestion: (question: string) => void;
  onResetDialogue: () => void;
  isSending: boolean;
  chatError: string | null;
  ttsError: string | null;
  isMuted: boolean;
  onToggleMute: () => void;
  isGeneratingAudio: boolean;
  isPlayingAudio: boolean;
  playingMessageId: string | null;
  onPlayVoice: (message: KaterinaChatMessage) => void;
  onStopVoice: () => void;
  chatEndRef: RefObject<HTMLDivElement | null>;
}

const STARTER_QUESTIONS = [
  'Почему тебе тяжело в доме Кабанихи?',
  'Любила ли ты Тихона или Бориса?',
  'Каким было твоё детство до замужества?',
  'Почему люди в Калинове боятся грозы?',
  'Зачем Варвара принесла ключ от калитки?',
  'Каковы нравы купеческого Калинова в 1850-е годы?',
];

export function KaterinaDialoguePanel({
  messages,
  inputText,
  onInputChange,
  onSendQuestion,
  onResetDialogue,
  isSending,
  chatError,
  ttsError,
  isMuted,
  onToggleMute,
  isGeneratingAudio,
  isPlayingAudio,
  playingMessageId,
  onPlayVoice,
  onStopVoice,
  chatEndRef,
}: KaterinaDialoguePanelProps) {
  const latestAssistantMessage = [...messages]
    .reverse()
    .find((m) => m.role === 'assistant');

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-[#C29F53]/45 bg-[#FFFDF7] shadow-sm">
      {/* Dialogue Toolbar with Voice Playback & Mute Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C29F53]/30 bg-gradient-to-r from-[#FFF8E9] via-[#F7D9C4]/35 to-[#A9D8E8]/25 px-5 py-4 sm:px-6">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#252A26]">
            Беседа с Катериной
          </h2>
          <p className="text-xs text-[#5B6059]">
            Короткие искренние ответы (~5 секунд речи) с опорой на текст «Грозы»
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!latestAssistantMessage || isGeneratingAudio || isMuted}
            onClick={() => {
              if (!latestAssistantMessage) return;
              if (isPlayingAudio) {
                onStopVoice();
              } else {
                onPlayVoice(latestAssistantMessage);
              }
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1F4E63] px-3.5 py-2 text-xs font-medium text-[#FFF8E9] transition-colors hover:bg-[#173B4B] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            {isGeneratingAudio ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Готовим голос…</span>
              </>
            ) : isPlayingAudio ? (
              <>
                <Square className="h-3 w-3 fill-current" />
                <span>Остановить голос</span>
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5" />
                <span>Воспроизвести голос</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-pressed={isMuted}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              isMuted
                ? 'border-[#E99A7D] bg-[#F7D9C4]/45 text-[#873923]'
                : 'border-[#C29F53]/50 bg-[#FFFDF7] text-[#252A26] hover:border-[#1F4E63]'
            }`}
          >
            {isMuted ? (
              <>
                <VolumeX className="h-3.5 w-3.5" />
                <span>Звук отключён</span>
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5 text-[#294E3B]" />
                <span>Отключить звук</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onResetDialogue}
            title="Начать диалог заново"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#C29F53]/45 bg-[#FFFDF7] px-3 py-2 text-xs font-medium text-[#5B6059] transition-colors hover:border-[#873923] hover:text-[#873923] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Заново</span>
          </button>
        </div>
      </div>

      {/* Scrollable Dialogue History */}
      <div className="max-h-[440px] min-h-[290px] flex-1 space-y-4 overflow-y-auto bg-[#FFF8E9]/65 px-5 py-5 sm:px-6">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isThisPlaying = playingMessageId === msg.id && isPlayingAudio;
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div className="mb-1 flex items-center gap-2 text-xs text-[#5B6059]">
                <span className="font-medium text-[#252A26]">
                  {isUser ? 'Ученик' : 'Катерина'}
                </span>
                {!isUser && msg.emotion && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="italic text-[#873923]">
                      {EMOTION_LABELS[msg.emotion]}
                    </span>
                  </>
                )}
              </div>

              <div
                className={`max-w-[88%] rounded-xl px-4 py-3 text-[15px] leading-relaxed ${
                  isUser
                    ? 'bg-[#1F4E63] text-[#FFF8E9]'
                    : 'border border-[#C29F53]/35 bg-[#FFFDF7] text-[#252A26]'
                }`}
              >
                <p className="whitespace-pre-line">{msg.content}</p>

                {!isUser && (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 border-t border-[#C29F53]/20 pt-2">
                    {msg.hasMore ? (
                      <button
                        type="button"
                        disabled={isSending}
                        onClick={() =>
                          onSendQuestion(
                            msg.suggestedFollowUp || 'Пожалуйста, продолжи и расскажи подробнее.',
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#873923] hover:underline disabled:opacity-50"
                      >
                        <span>
                          {msg.suggestedFollowUp || 'Продолжить объяснение'}
                        </span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    ) : (
                      <span />
                    )}

                    <button
                      type="button"
                      disabled={isMuted}
                      onClick={() => {
                        if (isThisPlaying) {
                          onStopVoice();
                        } else {
                          onPlayVoice(msg);
                        }
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#1F4E63] hover:underline disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                    >
                      {isThisPlaying ? (
                        <>
                          <Square className="h-3 w-3 fill-current" />
                          <span>Остановить</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>Озвучить</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Loading indicator */}
        {isSending && (
          <div className="flex items-center gap-2.5 rounded-xl border border-[#A9D8E8]/60 bg-[#A9D8E8]/18 px-4 py-3 text-xs font-medium text-[#1F4E63]">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Катерина обдумывает ответ…</span>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Errors */}
      {(chatError || ttsError) && (
        <div className="space-y-1.5 border-t border-[#E99A7D]/45 bg-[#F7D9C4]/30 px-5 py-3 text-xs text-[#873923] sm:px-6">
          {chatError && (
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{chatError}</span>
            </div>
          )}
          {ttsError && (
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{ttsError}</span>
            </div>
          )}
        </div>
      )}

      {/* Quick Literary Questions */}
      <div className="border-t border-[#C29F53]/25 bg-[#F9F0DB]/65 px-5 py-3.5 space-y-2 sm:px-6">
        <p className="text-xs font-medium text-[#5B6059]">
          Вопросы по драме «Гроза» и эпохе XIX века:
        </p>
        <div className="flex flex-wrap gap-1.5">
          {STARTER_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={isSending}
              onClick={() => onSendQuestion(q)}
              className="cursor-pointer rounded-lg border border-[#C29F53]/40 bg-[#FFFDF7] px-3 py-1.5 text-left text-xs text-[#252A26] transition-colors hover:border-[#1F4E63] hover:bg-[#A9D8E8]/20 hover:text-[#1F4E63] disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Question Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSendQuestion(inputText);
        }}
        className="border-t border-[#C29F53]/35 bg-[#FFFDF7] p-4 sm:p-5 space-y-2"
      >
        <label
          htmlFor="katerina-question-input"
          className="block text-xs font-medium text-[#5B6059]"
        >
          Задайте вопрос Катерине
        </label>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <input
            id="katerina-question-input"
            type="text"
            value={inputText}
            onChange={(e) => onInputChange(e.target.value)}
            placeholder="Задайте вопрос Катерине"
            disabled={isSending}
            className="flex-1 rounded-xl border border-[#C29F53]/45 bg-[#FFF8E9] px-4 py-3 text-sm text-[#252A26] placeholder:text-[#5B6059]/75 focus:border-[#1F4E63] focus:bg-[#FFFDF7] focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isSending || !inputText.trim()}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#294E3B] px-6 py-3 text-sm font-medium text-[#FFF8E9] transition-colors hover:bg-[#1F4E63] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <span>Отправить</span>
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
