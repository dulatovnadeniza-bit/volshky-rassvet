import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Download } from 'lucide-react';
import '../styles/katerinaAlive.css';
import {
  KaterinaPortraitStage,
  type KaterinaEmotion,
} from './katerina/KaterinaPortraitStage';
import {
  KaterinaDialoguePanel,
  type KaterinaChatMessage,
} from './katerina/KaterinaDialoguePanel';

interface KaterinaAliveViewProps {
  onCharacterChatted?: (characterId: string) => void;
}

const DEFAULT_STANDING_VIDEO =
  '/assets/aistudio/d1ccd7b1-8839-4ab3-8a80-38367fe09aa9_402de400.MP4';
const DEFAULT_WINDOW_VIDEO =
  '/assets/aistudio/VIDEO-2026-12-13-05-34-26_83a288f4.mp4';

const INITIAL_GREETING =
  'Здравствуйте… Я Катерина. Спрашивайте о моей жизни, Калинове и «Грозе».';

export function KaterinaAliveView({ onCharacterChatted }: KaterinaAliveViewProps) {
  // Portrait video & lip-sync state
  const [baseVideoUrl, setBaseVideoUrl] = useState<string>(DEFAULT_STANDING_VIDEO);
  const [secondaryVideoUrl, setSecondaryVideoUrl] = useState<string>(DEFAULT_WINDOW_VIDEO);
  const [activeScene, setActiveScene] = useState<'standing' | 'window'>('standing');
  const [activeSyncedVideoUrl, setActiveSyncedVideoUrl] = useState<string | null>(null);
  const [isDefaultVideo, setIsDefaultVideo] = useState(true);
  const [lipSyncAvailable, setLipSyncAvailable] = useState(false);

  // Admin state (Bearer token strictly in React memory)
  const [adminNeedsClaim, setAdminNeedsClaim] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  // Dialogue state
  const [messages, setMessages] = useState<KaterinaChatMessage[]>([
    {
      id: 'katerina-initial-greeting',
      role: 'assistant',
      content: INITIAL_GREETING,
      emotion: 'calm',
      hasMore: false,
    },
  ]);
  const [currentEmotion, setCurrentEmotion] = useState<KaterinaEmotion>('calm');
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Audio & Real-time Amplitude Lip-Sync Modulation
  const [isMuted, setIsMuted] = useState(false);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const videoStageRef = useRef<HTMLDivElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const stopMeterLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    setAudioLevel(0);
    videoStageRef.current?.style.setProperty('--katerina-audio-level', '0');
  }, []);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    stopMeterLoop();
    setIsPlayingAudio(false);
    setPlayingMessageId(null);
    setActiveSyncedVideoUrl(null);
  }, [stopMeterLoop]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/katerina/status')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            videoUrl?: string;
            speakingVideoUrl?: string;
            isDefaultVideo?: boolean;
            lipSyncAvailable?: boolean;
            adminNeedsClaim?: boolean;
          } | null,
        ) => {
          if (!cancelled && data) {
            if (data.videoUrl) setBaseVideoUrl(data.videoUrl);
            if (data.speakingVideoUrl) setSecondaryVideoUrl(data.speakingVideoUrl);
            if (typeof data.isDefaultVideo === 'boolean') setIsDefaultVideo(data.isDefaultVideo);
            if (typeof data.lipSyncAvailable === 'boolean') setLipSyncAvailable(data.lipSyncAvailable);
            if (typeof data.adminNeedsClaim === 'boolean') setAdminNeedsClaim(data.adminNeedsClaim);
          }
        },
      )
      .catch(() => {
        // Keep default local video paths
      });

    return () => {
      cancelled = true;
      stopAudio();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopAudio]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isSending]);

  const startMeterLoop = useCallback((audio: HTMLAudioElement) => {
    stopMeterLoop();

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const source = ctx.createMediaElementSource(audio);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        analyser.connect(ctx.destination);
        analyserRef.current = analyser;
      }
    } catch {
      analyserRef.current = null;
    }

    const bins = analyserRef.current
      ? new Uint8Array(analyserRef.current.frequencyBinCount)
      : null;

    const tick = () => {
      if (audio.paused || audio.ended) {
        stopMeterLoop();
        return;
      }

      let level = 0;
      if (analyserRef.current && bins) {
        analyserRef.current.getByteFrequencyData(bins);
        let sum = 0;
        const count = Math.min(12, bins.length);
        for (let i = 0; i < count; i++) {
          sum += bins[i];
        }
        level = Math.min(1, sum / (count * 130));
      } else {
        level = 0.35 + Math.abs(Math.sin(performance.now() / 130)) * 0.45;
      }

      setAudioLevel(level);
      videoStageRef.current?.style.setProperty('--katerina-audio-level', level.toFixed(3));
      rafIdRef.current = requestAnimationFrame(tick);
    };

    rafIdRef.current = requestAnimationFrame(tick);
  }, [stopMeterLoop]);

  const playDataUrl = useCallback(
    async (dataUrl: string, messageId: string, syncedVideoUrl?: string): Promise<void> => {
      stopAudio();
      setTtsError(null);
      if (syncedVideoUrl) {
        setActiveSyncedVideoUrl(syncedVideoUrl);
      }

      const audio = new Audio(dataUrl);
      audioRef.current = audio;

      audio.onended = () => {
        stopMeterLoop();
        setIsPlayingAudio(false);
        setPlayingMessageId(null);
        setActiveSyncedVideoUrl(null);
      };
      audio.onerror = () => {
        stopMeterLoop();
        setIsPlayingAudio(false);
        setPlayingMessageId(null);
        setActiveSyncedVideoUrl(null);
        setTtsError('Не удалось воспроизвести аудиоответ.');
      };

      try {
        setIsPlayingAudio(true);
        setPlayingMessageId(messageId);
        startMeterLoop(audio);
        await audio.play();
      } catch {
        stopMeterLoop();
        setIsPlayingAudio(false);
        setPlayingMessageId(null);
        setTtsError(
          'Автовоспроизведение ограничено браузером. Нажмите «Воспроизвести голос».',
        );
      }
    },
    [startMeterLoop, stopAudio, stopMeterLoop],
  );

  const generateAndPlayTts = useCallback(
    async (targetMessage: KaterinaChatMessage): Promise<void> => {
      if (isMuted) return;
      setTtsError(null);

      if (targetMessage.emotion) {
        setCurrentEmotion(targetMessage.emotion);
      }

      if (targetMessage.audioDataUrl) {
        await playDataUrl(
          targetMessage.audioDataUrl,
          targetMessage.id,
          targetMessage.syncedVideoUrl,
        );
        return;
      }

      setIsGeneratingAudio(true);
      try {
        const response = await fetch('/api/katerina/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: targetMessage.content,
            emotion: targetMessage.emotion || 'calm',
          }),
        });

        const data = (await response.json()) as {
          audioBase64?: string;
          mimeType?: string;
          error?: string;
        };

        if (!response.ok || !data.audioBase64) {
          throw new Error(data.error || 'Не удалось озвучить ответ Катерины.');
        }

        const dataUrl = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
        let syncedVideoUrl: string | undefined;

        if (lipSyncAvailable) {
          try {
            const syncRes = await fetch('/api/katerina/lipsync', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                sourceVideoUrl: baseVideoUrl,
                audioBase64: data.audioBase64,
                text: targetMessage.content,
                emotion: targetMessage.emotion || 'calm',
              }),
            });
            if (syncRes.ok) {
              const syncData = (await syncRes.json()) as { syncedVideoUrl?: string };
              syncedVideoUrl = syncData.syncedVideoUrl;
            }
          } catch {
            // Graceful fallback to live audio-reactive portrait
          }
        }

        setMessages((prev) =>
          prev.map((m) =>
            m.id === targetMessage.id
              ? { ...m, audioDataUrl: dataUrl, syncedVideoUrl }
              : m,
          ),
        );

        await playDataUrl(dataUrl, targetMessage.id, syncedVideoUrl);
      } catch (err) {
        setTtsError(err instanceof Error ? err.message : 'Ошибка синтеза речи.');
      } finally {
        setIsGeneratingAudio(false);
      }
    },
    [baseVideoUrl, isMuted, lipSyncAvailable, playDataUrl],
  );

  const handleSendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isSending) return;

    stopAudio();
    setChatError(null);
    setTtsError(null);

    const userMessage: KaterinaChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInputText('');
    setIsSending(true);

    try {
      const response = await fetch('/api/katerina/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = (await response.json()) as {
        reply?: string;
        emotion?: KaterinaEmotion;
        hasMore?: boolean;
        suggestedFollowUp?: string;
        error?: string;
      };

      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'Катерина не смогла ответить. Попробуйте ещё раз.');
      }

      const nextEmotion: KaterinaEmotion = data.emotion || 'calm';
      setCurrentEmotion(nextEmotion);

      const assistantMessage: KaterinaChatMessage = {
        id: `katerina-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        emotion: nextEmotion,
        hasMore: Boolean(data.hasMore),
        suggestedFollowUp: data.suggestedFollowUp,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      onCharacterChatted?.('katerina');

      if (!isMuted) {
        void generateAndPlayTts(assistantMessage);
      }
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Ошибка соединения с сервером.');
    } finally {
      setIsSending(false);
    }
  };

  const handleToggleMute = () => {
    setIsMuted((prev) => {
      const nextMuted = !prev;
      if (nextMuted) {
        stopAudio();
      }
      return nextMuted;
    });
  };

  const handleResetDialogue = () => {
    stopAudio();
    setChatError(null);
    setTtsError(null);
    setCurrentEmotion('calm');
    setMessages([
      {
        id: `katerina-initial-${Date.now()}`,
        role: 'assistant',
        content: INITIAL_GREETING,
        emotion: 'calm',
        hasMore: false,
      },
    ]);
  };

  const displayedPrimaryVideo = activeSyncedVideoUrl || baseVideoUrl;

  return (
    <div className="katerina-museum-stage min-h-screen text-[#252A26]">
      <div className="mx-auto max-w-[1360px] px-5 py-8 sm:px-6 lg:py-12 space-y-8">
        {/* Museum Header */}
        <motion.header
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col justify-between gap-4 border-b border-[#C29F53]/40 pb-6 md:flex-row md:items-end"
        >
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-[#873923]">
              <span>Литературный музей «Волжский рассвет»</span>
              <span aria-hidden="true" className="text-[#C29F53]">
                ·
              </span>
              <span className="text-[#1F4E63]">Драма А. Н. Островского «Гроза»</span>
            </div>
            <h1 className="font-serif text-4xl font-semibold tracking-tight text-[#252A26] sm:text-5xl">
              Ожившая Катерина
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#5B6059]">
              Живой портрет главной героини «Грозы». Задайте вопрос о её судьбе, семье Кабановых,
              Борисе, Тихоне или жизни Калинова 1850-х годов — Катерина ответит коротко и искренне.
            </p>
          </div>

          <a
            href="/api/katerina/download-zip"
            download="ozhivshaya-katerina-module.zip"
            className="inline-flex items-center gap-2 rounded-xl border border-[#C29F53]/60 bg-[#FFFDF7] px-4 py-2.5 text-xs font-semibold text-[#252A26] shadow-xs transition-colors hover:border-[#1F4E63] hover:bg-[#A9D8E8]/25 hover:text-[#1F4E63] whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <Download className="h-4 w-4 text-[#1F4E63]" />
            <span>Скачать исходный код модуля (ZIP)</span>
          </a>
        </motion.header>

        {/* Responsive 2-Column Museum Stage: Large Realistic Portrait + AI Dialogue */}
        <section className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <KaterinaPortraitStage
              videoUrl={displayedPrimaryVideo}
              secondaryVideoUrl={secondaryVideoUrl}
              activeScene={activeScene}
              onSelectScene={(scene) => {
                setActiveSyncedVideoUrl(null);
                setActiveScene(scene);
              }}
              hasExternalSyncedVideo={Boolean(activeSyncedVideoUrl)}
              isCustomUploadedVideo={!isDefaultVideo}
              emotion={currentEmotion}
              isSpeaking={isPlayingAudio && !isMuted}
              audioLevel={audioLevel}
              lipSyncAvailable={lipSyncAvailable}
              videoStageRef={videoStageRef}
              adminNeedsClaim={adminNeedsClaim}
              adminToken={adminToken}
              onAdminAuthSuccess={(token, stillNeedsClaim) => {
                setAdminToken(token);
                setAdminNeedsClaim(stillNeedsClaim);
              }}
              onAdminLock={() => setAdminToken(null)}
              onVideoUpdated={(nextUrl, isDef) => {
                setBaseVideoUrl(nextUrl);
                setIsDefaultVideo(isDef);
                setActiveScene('standing');
                setActiveSyncedVideoUrl(null);
              }}
            />
          </div>

          <div className="lg:col-span-7">
            <KaterinaDialoguePanel
              messages={messages}
              inputText={inputText}
              onInputChange={setInputText}
              onSendQuestion={(q) => void handleSendQuestion(q)}
              onResetDialogue={handleResetDialogue}
              isSending={isSending}
              chatError={chatError}
              ttsError={ttsError}
              isMuted={isMuted}
              onToggleMute={handleToggleMute}
              isGeneratingAudio={isGeneratingAudio}
              isPlayingAudio={isPlayingAudio}
              playingMessageId={playingMessageId}
              onPlayVoice={(msg) => void generateAndPlayTts(msg)}
              onStopVoice={stopAudio}
              chatEndRef={chatEndRef}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
