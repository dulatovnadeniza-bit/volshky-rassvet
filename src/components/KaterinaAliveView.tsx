import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  Heart,
  HelpCircle,
  Loader2,
  Mic,
  MicOff,
  MoreHorizontal,
  Power,
  RotateCcw,
  Send,
  Sparkles,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import '../styles/katerinaAlive.css';
import {
  buildKaterinaFallbackReply,
  inferEmotionAndAtmosphere,
  type KaterinaAtmosphere,
  type KaterinaEmotion,
} from '../../server/katerinaFallback.ts';

interface KaterinaAliveViewProps {
  onCharacterChatted?: (characterId: string) => void;
}

type BroadcastPhase = 'greeting' | 'qa' | 'ending' | 'ended';

interface LiveStreamComment {
  id: string;
  username: string;
  avatarUrl: string;
  text: string;
  isHost?: boolean;
}

interface FloatingHeartItem {
  id: number;
  rightOffset: number;
  size: number;
  durationSec: number;
  driftA: number;
  driftB: number;
  driftC: number;
  tinted: boolean;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

const GREETING_VIDEO_URL =
  '/assets/aistudio/WhatsApp_Video_2026-12-16_at_21.04.39_910b9cdc.mp4';
const QA_LOOP_VIDEO_URL =
  '/assets/aistudio/WhatsApp_Video_2026-12-16_at_21.04.59_e4f472db.mp4';
const ENDING_KABANIKHA_VIDEO_URL =
  '/assets/aistudio/WhatsApp_Video_2026-12-16_at_21.04.31_2cf91a19.mp4';

const KATERINA_AVATAR_URL =
  '/src/assets/images/portrait_katerina_1797105775076.jpg';
const KABANIKHA_PORTRAIT_URL =
  '/src/assets/images/portrait_kabanikha_1797105775181.jpg';

const GREETING_SUBTITLE =
  '«Здравствуйте, мои дорогие! Рада видеть вас на своём эфире»';

const INITIAL_LIVE_COMMENTS: LiveStreamComment[] = [
  {
    id: 'seed-1',
    username: 'anastasiya_love',
    avatarUrl: '/src/assets/images/portrait_katerina_1797105775076.jpg',
    text: 'Какая вы искренняя! Рады вашему эфиру 💗',
  },
  {
    id: 'seed-2',
    username: 'diana.books',
    avatarUrl: '/src/assets/images/portrait_boris_1797105776016.jpg',
    text: 'Катерина, как вы себя чувствуете сегодня?',
  },
  {
    id: 'seed-3',
    username: 'russian_classic',
    avatarUrl: '/src/assets/images/portrait_tikhon_1797105778590.jpg',
    text: 'Спросите Катерину о чём угодно — о жизни, науке или мечтах ✨',
  },
];

const QUICK_QUESTIONS: Array<{ label: string; text: string }> = [
  { label: 'Как поддержать близкого?', text: 'Как поддержать близкого человека, когда ему тяжело?' },
  { label: 'Как подготовиться к экзамену?', text: 'Как лучше всего подготовиться к экзамену без паники?' },
  { label: 'Почему небо синее?', text: 'Почему небо синее?' },
  { label: 'Сколько будет 5 + 5?', text: 'Сколько будет 5 + 5?' },
  { label: 'Что приготовить на ужин?', text: 'Что вкусное и простое приготовить на ужин?' },
  { label: 'Отчего люди не летают?', text: 'Отчего люди не летают?' },
];

const NICKNAME_PRESETS = [
  {
    username: 'anastasiya_love',
    avatarUrl: '/src/assets/images/portrait_katerina_1797105775076.jpg',
  },
  {
    username: 'chitatel_volga',
    avatarUrl: '/src/assets/images/portrait_boris_1797105776016.jpg',
  },
  {
    username: 'kalinov_guest',
    avatarUrl: '/src/assets/images/portrait_tikhon_1797105778590.jpg',
  },
];

const IDLE_VIEWER_QUESTIONS: Array<{
  username: string;
  avatarUrl: string;
  text: string;
}> = [
  {
    username: 'diana.books',
    avatarUrl: '/src/assets/images/portrait_boris_1797105776016.jpg',
    text: 'Катерина, какой ваш любимый цвет?',
  },
  {
    username: 'volga_reader',
    avatarUrl: '/src/assets/images/portrait_tikhon_1797105778590.jpg',
    text: 'Какую музыку или фильмы вы любите?',
  },
  {
    username: 'science_kalinov',
    avatarUrl: '/src/assets/images/portrait_katerina_1797105775076.jpg',
    text: 'А вы знаете, почему небо голубое?',
  },
  {
    username: 'literature_fan',
    avatarUrl: '/src/assets/images/portrait_boris_1797105776016.jpg',
    text: 'Отчего люди не летают так, как птицы?',
  },
];

function formatViewerCount(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1).replace('.0', '')}K`;
  }
  return String(count);
}

function selectSingleRussianFemaleVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  const ruVoices = voices.filter((v) =>
    v.lang.toLowerCase().startsWith('ru'),
  );
  if (ruVoices.length === 0) return null;

  const preferredPatterns = [
    /google русский/i,
    /milena/i,
    /irina/i,
    /svetlana/i,
    /elena/i,
    /tatiana/i,
    /female/i,
    /женск/i,
  ];
  for (const pattern of preferredPatterns) {
    const match = ruVoices.find((v) => pattern.test(v.name));
    if (match) return match;
  }
  return ruVoices[0];
}

function getSpeechRecognitionCtor():
  | (new () => BrowserSpeechRecognition)
  | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function KaterinaAliveView({
  onCharacterChatted,
}: KaterinaAliveViewProps) {
  const [phase, setPhase] = useState<BroadcastPhase>('greeting');
  const [greetingSoundHintVisible, setGreetingSoundHintVisible] =
    useState(true);
  const [autoplayBlockedHint, setAutoplayBlockedHint] = useState(false);

  const [liveComments, setLiveComments] =
    useState<LiveStreamComment[]>(INITIAL_LIVE_COMMENTS);
  const [aiHistory, setAiHistory] = useState<
    Array<{ role: 'user' | 'assistant'; content: string }>
  >([
    {
      role: 'assistant',
      content:
        'Здравствуйте, мои дорогие! Рада видеть вас на своём эфире. Спрашивайте меня о чём угодно.',
    },
  ]);

  const [currentSubtitle, setCurrentSubtitle] = useState<string>(
    GREETING_SUBTITLE,
  );
  const [currentEmotion, setCurrentEmotion] =
    useState<KaterinaEmotion>('tenderness');
  const [atmosphere, setAtmosphere] = useState<KaterinaAtmosphere>('calm');
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Voice input state
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  // Sound & animation controls
  const [viewerCount, setViewerCount] = useState<number>(1300);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(0.95);
  const [audioUnlocked, setAudioUnlocked] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [audioLevel, setAudioLevel] = useState<number>(0);

  const [viewerHandle, setViewerHandle] = useState<string>('anastasiya_love');
  const [customNickDraft, setCustomNickDraft] = useState<string>('');
  const [nickPopoverOpen, setNickPopoverOpen] = useState<boolean>(false);
  const [quickPopoverOpen, setQuickPopoverOpen] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [floatingHearts, setFloatingHearts] = useState<FloatingHeartItem[]>(
    [],
  );

  // Error fallback flags per video layer
  const [greetingVideoErr, setGreetingVideoErr] = useState(false);
  const [qaVideoErr, setQaVideoErr] = useState(false);
  const [endingVideoErr, setEndingVideoErr] = useState(false);

  const greetingVideoRef = useRef<HTMLVideoElement | null>(null);
  const qaVideoRef = useRef<HTMLVideoElement | null>(null);
  const endingVideoRef = useRef<HTMLVideoElement | null>(null);

  // Persistent single voice + WebAudio playback pipeline
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaElementSourceConnectedRef = useRef<boolean>(false);
  const rafIdRef = useRef<number | null>(null);
  const synthPulseRef = useRef<number | null>(null);
  const playbackGenRef = useRef<number>(0);
  const serverTtsCooldownUntilRef = useRef<number>(0);
  const audioUrlRef = useRef<string | null>(null);
  const activePcmSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const pinnedBrowserVoiceRef = useRef<SpeechSynthesisVoice | null>(null);

  // Streaming sentence TTS queue, zero-gap prefetch & cancellation
  const speechQueueRef = useRef<
    Array<{
      text: string;
      preferBrowserOnly: boolean;
      prefetchPromise: Promise<{
        audioBase64?: string;
        mimeType?: string;
        useBrowserTts?: boolean;
      } | null> | null;
    }>
  >([]);
  const isProcessingSpeechQueueRef = useRef<boolean>(false);
  const chatAbortRef = useRef<AbortController | null>(null);
  const ttsAbortControllersRef = useRef<Set<AbortController>>(new Set());

  // Voice input refs
  const speechRecRef = useRef<BrowserSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const latestInterimRef = useRef<string>('');

  const heartIdRef = useRef<number>(1);
  const commentsEndRef = useRef<HTMLDivElement | null>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const idleQuestionIndexRef = useRef<number>(0);
  const endingTimersRef = useRef<number[]>([]);

  const phaseRef = useRef<BroadcastPhase>(phase);
  phaseRef.current = phase;
  const isMutedRef = useRef<boolean>(isMuted);
  isMutedRef.current = isMuted;
  const volumeRef = useRef<number>(volume);
  volumeRef.current = volume;
  const isSpeakingRef = useRef<boolean>(isSpeaking);
  isSpeakingRef.current = isSpeaking;
  const isSendingRef = useRef<boolean>(isSending);
  isSendingRef.current = isSending;
  const isListeningRef = useRef<boolean>(isListening);
  isListeningRef.current = isListening;
  const aiHistoryRef = useRef(aiHistory);
  aiHistoryRef.current = aiHistory;

  const spawnHeart = useCallback((burst = false) => {
    const count = burst ? 5 : 1;
    const created: FloatingHeartItem[] = [];
    for (let i = 0; i < count; i++) {
      created.push({
        id: heartIdRef.current++,
        rightOffset: 8 + Math.round(Math.random() * 24),
        size: 18 + Math.round(Math.random() * 10),
        durationSec: 2.9 + Math.random() * 1.1,
        driftA: Math.round((Math.random() - 0.5) * 18),
        driftB: Math.round((Math.random() - 0.5) * 26),
        driftC: Math.round((Math.random() - 0.5) * 16),
        tinted: Math.random() > 0.35,
      });
    }
    setFloatingHearts((prev) => [...prev.slice(-26), ...created]);
    window.setTimeout(() => {
      const ids = new Set(created.map((item) => item.id));
      setFloatingHearts((prev) => prev.filter((item) => !ids.has(item.id)));
    }, 4200);
  }, []);

  // Pin one consistent browser Russian female voice once
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const assignVoice = () => {
      if (!pinnedBrowserVoiceRef.current) {
        pinnedBrowserVoiceRef.current = selectSingleRussianFemaleVoice();
      }
    };
    assignVoice();
    window.speechSynthesis.addEventListener('voiceschanged', assignVoice);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', assignVoice);
    };
  }, []);

  const ensureAudioGraph = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!audioCtxRef.current && AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (!ctx) return null;

      if (!masterGainRef.current) {
        const gain = ctx.createGain();
        gain.gain.value = isMutedRef.current ? 0 : volumeRef.current;
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        gain.connect(analyser);
        analyser.connect(ctx.destination);
        masterGainRef.current = gain;
        analyserRef.current = analyser;
      }

      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      return ctx;
    } catch {
      return null;
    }
  }, []);

  // Sync volume & mute to GainNode, HTMLAudio, and active videos
  useEffect(() => {
    const effectiveVol = isMuted ? 0 : volume;
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        effectiveVol,
        audioCtxRef.current.currentTime,
        0.02,
      );
    }
    if (audioRef.current) {
      audioRef.current.volume = effectiveVol;
    }
    if (greetingVideoRef.current) {
      greetingVideoRef.current.volume = effectiveVol;
    }
    if (endingVideoRef.current) {
      endingVideoRef.current.volume = effectiveVol;
    }
  }, [isMuted, volume]);

  const unlockBrowserAudio = useCallback(() => {
    setAudioUnlocked(true);
    setAutoplayBlockedHint(false);
    ensureAudioGraph();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (!pinnedBrowserVoiceRef.current) {
        pinnedBrowserVoiceRef.current = selectSingleRussianFemaleVoice();
      }
    }
  }, [ensureAudioGraph]);

  useEffect(() => {
    const handleGesture = () => unlockBrowserAudio();
    window.addEventListener('pointerdown', handleGesture, { once: true });
    window.addEventListener('keydown', handleGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleGesture);
      window.removeEventListener('keydown', handleGesture);
    };
  }, [unlockBrowserAudio]);

  // Subtle ambient viewer counter & heart trickle while live
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (phaseRef.current === 'ended') return;
      setViewerCount((prev) => {
        const delta = Math.floor(Math.random() * 7) - 3;
        return Math.max(1150, Math.min(1850, prev + delta));
      });
      if (Math.random() > 0.45) {
        spawnHeart(false);
      }
    }, 3400);
    return () => window.clearInterval(interval);
  }, [spawnHeart]);

  useEffect(() => {
    commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [liveComments]);

  const stopSpeechPlayback = useCallback(() => {
    playbackGenRef.current += 1;
    speechQueueRef.current = [];
    isProcessingSpeechQueueRef.current = false;

    ttsAbortControllersRef.current.forEach((ctrl) => {
      try {
        ctrl.abort();
      } catch {
        // ignore
      }
    });
    ttsAbortControllersRef.current.clear();
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (synthPulseRef.current !== null) {
      window.clearInterval(synthPulseRef.current);
      synthPulseRef.current = null;
    }
    for (const src of activePcmSourcesRef.current) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // ignore stopped nodes
      }
    }
    activePcmSourcesRef.current = [];

    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setAudioLevel(0);
  }, []);

  const clearEndingTimers = useCallback(() => {
    endingTimersRef.current.forEach((id) => window.clearTimeout(id));
    endingTimersRef.current = [];
  }, []);

  const stopVoiceCapture = useCallback(() => {
    if (speechRecRef.current) {
      try {
        speechRecRef.current.abort();
      } catch {
        // ignore
      }
      speechRecRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    return () => {
      chatAbortRef.current?.abort();
      stopSpeechPlayback();
      clearEndingTimers();
      stopVoiceCapture();
    };
  }, [stopSpeechPlayback, clearEndingTimers, stopVoiceCapture]);

  // Synchronize the three preloaded video layers
  useEffect(() => {
    const gVid = greetingVideoRef.current;
    const qVid = qaVideoRef.current;
    const eVid = endingVideoRef.current;

    if (phase === 'greeting') {
      if (qVid) {
        qVid.pause();
        qVid.currentTime = 0;
      }
      if (eVid) {
        eVid.pause();
        eVid.currentTime = 0;
      }
      if (gVid) {
        gVid.muted = isMuted || !audioUnlocked;
        gVid.volume = isMuted ? 0 : volume;
        void gVid.play().catch(() => {
          gVid.muted = true;
          void gVid.play().catch(() => {});
        });
      }
    } else if (phase === 'qa') {
      if (gVid) gVid.pause();
      if (eVid) {
        eVid.pause();
        eVid.currentTime = 0;
      }
      if (qVid) {
        qVid.muted = true;
        qVid.playbackRate = 0.94;
        void qVid.play().catch(() => {});
      }
    } else if (phase === 'ending') {
      if (gVid) gVid.pause();
      if (qVid) qVid.pause();
      if (eVid) {
        eVid.currentTime = 0;
        eVid.muted = isMuted;
        eVid.volume = isMuted ? 0 : volume;
        void eVid.play().catch(() => {
          eVid.muted = true;
          void eVid.play().catch(() => {});
        });
      }
    } else if (phase === 'ended') {
      if (gVid) gVid.pause();
      if (qVid) qVid.pause();
    }
  }, [phase, isMuted, audioUnlocked, volume]);

  const startAnalyserMeterLoop = useCallback(
    (isActiveCheck: () => boolean, fallbackEnvelope = false) => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
      const data = analyserRef.current
        ? new Uint8Array(analyserRef.current.frequencyBinCount)
        : null;

      const tick = () => {
        if (!isActiveCheck()) {
          setAudioLevel(0);
          return;
        }
        if (analyserRef.current && data && !fallbackEnvelope) {
          analyserRef.current.getByteFrequencyData(data);
          let sum = 0;
          const bins = Math.min(12, data.length);
          for (let i = 0; i < bins; i++) sum += data[i];
          const norm = Math.min(1, sum / (bins * 130));
          setAudioLevel(norm > 0.02 ? norm : 0.14);
        } else {
          setAudioLevel(0.32 + Math.sin(performance.now() * 0.015) * 0.28);
        }
        rafIdRef.current = requestAnimationFrame(tick);
      };
      rafIdRef.current = requestAnimationFrame(tick);
    },
    [],
  );

  // Single consistent browser female speech fallback
  const playSentenceWithBrowserVoice = useCallback(
    (text: string, genId: number): Promise<void> => {
      return new Promise((resolve) => {
        if (
          typeof window === 'undefined' ||
          !('speechSynthesis' in window) ||
          isMutedRef.current ||
          playbackGenRef.current !== genId
        ) {
          resolve();
          return;
        }

        try {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = 'ru-RU';
          utterance.rate = 0.98;
          utterance.pitch = 1.03;
          utterance.volume = isMutedRef.current ? 0 : volumeRef.current;

          if (!pinnedBrowserVoiceRef.current) {
            pinnedBrowserVoiceRef.current = selectSingleRussianFemaleVoice();
          }
          if (pinnedBrowserVoiceRef.current) {
            utterance.voice = pinnedBrowserVoiceRef.current;
          }

          let finished = false;
          const finish = () => {
            if (finished) return;
            finished = true;
            if (synthPulseRef.current !== null) {
              window.clearInterval(synthPulseRef.current);
              synthPulseRef.current = null;
            }
            if (playbackGenRef.current === genId) {
              setAudioLevel(0);
            }
            resolve();
          };

          utterance.onstart = () => {
            if (playbackGenRef.current !== genId) {
              finish();
              return;
            }
            setIsSpeaking(true);
            if (synthPulseRef.current !== null) {
              window.clearInterval(synthPulseRef.current);
            }
            synthPulseRef.current = window.setInterval(() => {
              setAudioLevel(0.28 + Math.random() * 0.56);
            }, 90);
          };

          utterance.onboundary = () => {
            if (playbackGenRef.current === genId) {
              setAudioLevel(0.55 + Math.random() * 0.42);
            }
          };

          utterance.onend = finish;
          utterance.onerror = finish;

          window.speechSynthesis.speak(utterance);
        } catch {
          resolve();
        }
      });
    },
    [],
  );

  const playEncodedAudioBase64 = useCallback(
    (audioBase64: string, mimeType: string, genId: number): Promise<boolean> => {
      return new Promise((resolve) => {
        if (playbackGenRef.current !== genId) {
          resolve(false);
          return;
        }
        try {
          const binary = atob(audioBase64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
          const blob = new Blob([bytes], { type: mimeType || 'audio/mpeg' });
          const url = URL.createObjectURL(blob);
          audioUrlRef.current = url;

          const audio = audioRef.current || new Audio();
          audioRef.current = audio;
          audio.src = url;
          audio.volume = isMutedRef.current ? 0 : volumeRef.current;

          const ctx = ensureAudioGraph();
          if (ctx && masterGainRef.current && !mediaElementSourceConnectedRef.current) {
            try {
              const src = ctx.createMediaElementSource(audio);
              src.connect(masterGainRef.current);
              mediaElementSourceConnectedRef.current = true;
            } catch {
              // ignore if already attached
            }
          }

          let settled = false;
          const cleanup = (ok: boolean) => {
            if (settled) return;
            settled = true;
            if (audioUrlRef.current === url) {
              URL.revokeObjectURL(url);
              audioUrlRef.current = null;
            }
            resolve(ok);
          };

          audio.onended = () => cleanup(true);
          audio.onerror = () => cleanup(false);

          void audio
            .play()
            .then(() => {
              if (playbackGenRef.current !== genId) {
                audio.pause();
                cleanup(false);
                return;
              }
              setIsSpeaking(true);
              setAutoplayBlockedHint(false);
              startAnalyserMeterLoop(
                () =>
                  playbackGenRef.current === genId &&
                  Boolean(audioRef.current) &&
                  !audioRef.current!.paused &&
                  !audioRef.current!.ended,
              );
            })
            .catch((err) => {
              const isAbort = err instanceof DOMException && err.name === 'AbortError';
              if (playbackGenRef.current === genId && !isAbort) {
                setAutoplayBlockedHint(true);
              }
              cleanup(false);
            });
        } catch {
          resolve(false);
        }
      });
    },
    [ensureAudioGraph, startAnalyserMeterLoop],
  );

  const fetchHumanSentenceTts = useCallback(
    async (
      text: string,
      genId: number,
    ): Promise<{
      audioBase64?: string;
      mimeType?: string;
      useBrowserTts?: boolean;
    } | null> => {
      if (
        playbackGenRef.current !== genId ||
        Date.now() < serverTtsCooldownUntilRef.current
      ) {
        return null;
      }

      const controller = new AbortController();
      ttsAbortControllersRef.current.add(controller);

      try {
        const res = await fetch('/api/katerina/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
          signal: controller.signal,
        });

        if (playbackGenRef.current !== genId) return null;
        if (!res.ok) {
          serverTtsCooldownUntilRef.current = Date.now() + 3000;
          return { useBrowserTts: true };
        }

        const data = (await res.json()) as {
          audioBase64?: string | null;
          mimeType?: string;
          useBrowserTts?: boolean;
        };

        if (data.audioBase64) {
          return {
            audioBase64: data.audioBase64,
            mimeType: data.mimeType || 'audio/mpeg',
          };
        }

        return { useBrowserTts: true };
      } catch {
        return null;
      } finally {
        ttsAbortControllersRef.current.delete(controller);
      }
    },
    [],
  );

  // Play prefetched natural human Russian voice (single constant voice, emergency browser fallback only)
  const playSentenceWithServerOrFallback = useCallback(
    async (
      item: {
        text: string;
        preferBrowserOnly: boolean;
        prefetchPromise: Promise<{
          audioBase64?: string;
          mimeType?: string;
          useBrowserTts?: boolean;
        } | null> | null;
      },
      genId: number,
    ): Promise<void> => {
      if (
        isMutedRef.current ||
        playbackGenRef.current !== genId ||
        phaseRef.current === 'ending' ||
        phaseRef.current === 'ended'
      ) {
        return;
      }

      if (item.preferBrowserOnly) {
        await playSentenceWithBrowserVoice(item.text, genId);
        return;
      }

      try {
        const fetched = item.prefetchPromise
          ? await item.prefetchPromise
          : await fetchHumanSentenceTts(item.text, genId);

        if (playbackGenRef.current !== genId) return;

        if (fetched?.audioBase64) {
          const ok = await playEncodedAudioBase64(
            fetched.audioBase64,
            fetched.mimeType || 'audio/mpeg',
            genId,
          );
          if (ok || playbackGenRef.current !== genId) {
            return;
          }
        }

        if (playbackGenRef.current === genId) {
          await playSentenceWithBrowserVoice(item.text, genId);
        }
      } catch {
        if (playbackGenRef.current === genId) {
          await playSentenceWithBrowserVoice(item.text, genId);
        }
      }
    },
    [
      fetchHumanSentenceTts,
      playEncodedAudioBase64,
      playSentenceWithBrowserVoice,
    ],
  );

  const processSpeechQueue = useCallback(
    async (genId: number) => {
      if (isProcessingSpeechQueueRef.current) return;
      isProcessingSpeechQueueRef.current = true;
      try {
        while (
          speechQueueRef.current.length > 0 &&
          playbackGenRef.current === genId &&
          !isMutedRef.current &&
          phaseRef.current !== 'ending' &&
          phaseRef.current !== 'ended'
        ) {
          const item = speechQueueRef.current.shift()!;
          await playSentenceWithServerOrFallback(item, genId);
        }
      } finally {
        isProcessingSpeechQueueRef.current = false;
        if (
          playbackGenRef.current === genId &&
          speechQueueRef.current.length === 0
        ) {
          setIsSpeaking(false);
          setAudioLevel(0);
        }
      }
    },
    [playSentenceWithServerOrFallback],
  );

  const enqueueSpeechSentence = useCallback(
    (sentence: string, genId: number, preferBrowserOnly = false) => {
      const clean = sentence.trim();
      if (!clean || playbackGenRef.current !== genId || isMutedRef.current) return;
      const prefetchPromise = preferBrowserOnly
        ? null
        : fetchHumanSentenceTts(clean, genId);
      speechQueueRef.current.push({
        text: clean,
        preferBrowserOnly,
        prefetchPromise,
      });
      void processSpeechQueue(genId);
    },
    [fetchHumanSentenceTts, processSpeechQueue],
  );

  const speakFullText = useCallback(
    (text: string, preferBrowserOnly = false) => {
      stopSpeechPlayback();
      const genId = playbackGenRef.current;
      enqueueSpeechSentence(text, genId, preferBrowserOnly);
    },
    [enqueueSpeechSentence, stopSpeechPlayback],
  );

  // Ask Katerina via fast SSE streaming + sentence-by-sentence voice start (<1–3 sec)
  const submitQuestionToKaterina = useCallback(
    async (
      rawText: string,
      authorUsername: string,
      authorAvatar: string,
      isUserTriggered: boolean,
    ) => {
      const trimmed = rawText.trim();
      if (!trimmed) return;
      if (phaseRef.current === 'ending' || phaseRef.current === 'ended') return;

      // Interrupt any active previous question/voice immediately
      if (isUserTriggered) {
        chatAbortRef.current?.abort();
        stopSpeechPlayback();
        unlockBrowserAudio();
      } else if (isSendingRef.current || isSpeakingRef.current || isListeningRef.current) {
        return;
      }

      lastActivityRef.current = Date.now();
      if (phaseRef.current === 'greeting') {
        setPhase('qa');
        setGreetingSoundHintVisible(false);
      }

      const viewerMsgId = `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const hostMsgId = `k-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      setLiveComments((prev) => [
        ...prev.slice(-30),
        {
          id: viewerMsgId,
          username: authorUsername,
          avatarUrl: authorAvatar,
          text: trimmed,
        },
      ]);

      setIsSending(true);
      spawnHeart(true);
      onCharacterChatted?.('katerina');

      const nextHistory = [
        ...aiHistoryRef.current,
        { role: 'user' as const, content: trimmed },
      ];
      setAiHistory(nextHistory);

      // Idle background questions stay local to protect Gemini API quota
      if (!isUserTriggered) {
        const fallback = buildKaterinaFallbackReply(trimmed);
        setCurrentEmotion(fallback.emotion);
        setAtmosphere(fallback.atmosphere);
        setCurrentSubtitle(fallback.reply);
        setAiHistory((prev) => [
          ...prev,
          { role: 'assistant', content: fallback.reply },
        ]);
        setLiveComments((prev) => [
          ...prev.slice(-30),
          {
            id: hostMsgId,
            username: 'katerina_ostrovskaya',
            avatarUrl: KATERINA_AVATAR_URL,
            text: fallback.reply,
            isHost: true,
          },
        ]);
        setIsSending(false);
        speakFullText(fallback.reply, false);
        return;
      }

      const controller = new AbortController();
      chatAbortRef.current = controller;
      const speechGenId = playbackGenRef.current;

      let accumulatedText = '';
      let spokenPrefixLen = 0;
      let resolvedEmotion: KaterinaEmotion = 'calm';
      let resolvedAtmosphere: KaterinaAtmosphere = 'calm';
      let addedHostComment = false;

      const pushHostCommentUpdate = (textSoFar: string) => {
        setCurrentSubtitle(textSoFar);
        setLiveComments((prev) => {
          const exists = prev.some((c) => c.id === hostMsgId);
          if (!exists) {
            return [
              ...prev.slice(-30),
              {
                id: hostMsgId,
                username: 'katerina_ostrovskaya',
                avatarUrl: KATERINA_AVATAR_URL,
                text: textSoFar,
                isHost: true,
              },
            ];
          }
          return prev.map((c) =>
            c.id === hostMsgId ? { ...c, text: textSoFar } : c,
          );
        });
        addedHostComment = true;
      };

      const flushCompletedSentences = () => {
        const unspoken = accumulatedText.slice(spokenPrefixLen);
        const sentenceMatch = unspoken.match(/^([\s\S]{14,}?[.!?…]+)(?:\s+|$)/);
        if (sentenceMatch) {
          const sentence = sentenceMatch[1].trim();
          spokenPrefixLen += sentenceMatch[0].length;
          if (sentence) {
            enqueueSpeechSentence(sentence, speechGenId, false);
          }
        }
      };

      try {
        const res = await fetch('/api/katerina/chat-stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: nextHistory }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          throw new Error('Stream unavailable');
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let sseBuffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done || controller.signal.aborted) break;
          sseBuffer += decoder.decode(value, { stream: true });
          const lines = sseBuffer.split('\n');
          sseBuffer = lines.pop() ?? '';

          for (const line of lines) {
            const trimmedLine = line.trim();
            if (!trimmedLine.startsWith('data:')) continue;
            const payloadStr = trimmedLine.slice(5).trim();
            if (!payloadStr) continue;

            let evt: {
              delta?: string;
              done?: boolean;
              reply?: string;
              emotion?: KaterinaEmotion;
              atmosphere?: KaterinaAtmosphere;
            };
            try {
              evt = JSON.parse(payloadStr);
            } catch {
              continue;
            }

            if (evt.delta) {
              accumulatedText += evt.delta;
              const livePreview = accumulatedText.trim();
              if (livePreview) {
                pushHostCommentUpdate(livePreview);
                const liveMood = inferEmotionAndAtmosphere(livePreview, trimmed);
                setCurrentEmotion(liveMood.emotion);
                setAtmosphere(liveMood.atmosphere);
                flushCompletedSentences();
              }
            }

            if (evt.done) {
              if (evt.reply && evt.reply.trim()) {
                accumulatedText = evt.reply.trim();
                pushHostCommentUpdate(accumulatedText);
              }
              if (evt.emotion) resolvedEmotion = evt.emotion;
              if (evt.atmosphere) resolvedAtmosphere = evt.atmosphere;
            }
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setIsSending(false);
          return;
        }
      } finally {
        if (chatAbortRef.current === controller) {
          chatAbortRef.current = null;
        }
      }

      const currentPhaseAfterFetch = phaseRef.current as BroadcastPhase;
      if (
        currentPhaseAfterFetch === 'ending' ||
        currentPhaseAfterFetch === 'ended'
      ) {
        setIsSending(false);
        return;
      }

      if (!accumulatedText.trim()) {
        const fallback = buildKaterinaFallbackReply(trimmed);
        accumulatedText = fallback.reply;
        resolvedEmotion = fallback.emotion;
        resolvedAtmosphere = fallback.atmosphere;
      } else if (resolvedEmotion === 'calm' && resolvedAtmosphere === 'calm') {
        const inferred = inferEmotionAndAtmosphere(accumulatedText, trimmed);
        resolvedEmotion = inferred.emotion;
        resolvedAtmosphere = inferred.atmosphere;
      }

      setCurrentEmotion(resolvedEmotion);
      setAtmosphere(resolvedAtmosphere);
      if (!addedHostComment) {
        pushHostCommentUpdate(accumulatedText);
      }

      setAiHistory((prev) => [
        ...prev,
        { role: 'assistant', content: accumulatedText },
      ]);
      setIsSending(false);

      // Enqueue any remaining tail text that wasn't already sent to TTS
      const tail = accumulatedText.slice(spokenPrefixLen).trim();
      if (tail) {
        enqueueSpeechSentence(tail, speechGenId, false);
      }
    },
    [
      enqueueSpeechSentence,
      onCharacterChatted,
      spawnHeart,
      speakFullText,
      stopSpeechPlayback,
      unlockBrowserAudio,
    ],
  );

  // Idle viewer queue: periodic gentle viewer comments when idle in Q&A
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (phaseRef.current !== 'qa') return;
      if (
        isSendingRef.current ||
        isSpeakingRef.current ||
        isListeningRef.current
      ) {
        return;
      }
      if (Date.now() - lastActivityRef.current < 19000) return;

      const idx = idleQuestionIndexRef.current % IDLE_VIEWER_QUESTIONS.length;
      idleQuestionIndexRef.current += 1;
      const item = IDLE_VIEWER_QUESTIONS[idx];
      void submitQuestionToKaterina(
        item.text,
        item.username,
        item.avatarUrl,
        false,
      );
    }, 5000);
    return () => window.clearInterval(timer);
  }, [submitQuestionToKaterina]);

  // Voice Input Handler (Web SpeechRecognition + MediaRecorder /api/katerina/transcribe fallback)
  const handleToggleMicrophone = async () => {
    unlockBrowserAudio();
    setMicError(null);

    if (phase === 'ending' || phase === 'ended') return;

    // Stop listening if already active
    if (isListening) {
      if (speechRecRef.current) {
        speechRecRef.current.stop();
      } else if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state === 'recording'
      ) {
        mediaRecorderRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    stopSpeechPlayback();
    if (phase === 'greeting') {
      setPhase('qa');
      setGreetingSoundHintVisible(false);
    }

    const activePreset =
      NICKNAME_PRESETS.find((n) => n.username === viewerHandle) ||
      NICKNAME_PRESETS[0];

    const RecognitionCtor = getSpeechRecognitionCtor();
    if (RecognitionCtor) {
      try {
        const recognition = new RecognitionCtor();
        recognition.lang = 'ru-RU';
        recognition.continuous = false;
        recognition.interimResults = true;
        latestInterimRef.current = '';

        let finalTranscript = '';

        recognition.onstart = () => {
          setIsListening(true);
        };

        recognition.onresult = (event) => {
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            const chunk = res[0]?.transcript || '';
            if (res.isFinal) {
              finalTranscript += `${chunk} `;
            } else {
              interim += chunk;
            }
          }
          const combined = (finalTranscript + interim).trim();
          latestInterimRef.current = combined;
          if (combined) {
            setInputText(combined);
          }
        };

        recognition.onerror = (event) => {
          setIsListening(false);
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setMicError('Доступ к микрофону запрещён. Разрешите микрофон в настройках браузера.');
          } else if (event.error === 'no-speech') {
            setMicError('Речь не распознана. Попробуйте сказать чуть громче.');
          } else if (event.error !== 'aborted') {
            setMicError('Ошибка микрофона. Можно задать вопрос текстом.');
          }
        };

        recognition.onend = () => {
          setIsListening(false);
          speechRecRef.current = null;
          const spoken = (finalTranscript || latestInterimRef.current).trim();
          latestInterimRef.current = '';
          if (spoken) {
            setInputText('');
            void submitQuestionToKaterina(
              spoken,
              viewerHandle,
              activePreset.avatarUrl,
              true,
            );
          }
        };

        speechRecRef.current = recognition;
        recognition.start();
        return;
      } catch {
        speechRecRef.current = null;
      }
    }

    // Fallback: MediaRecorder -> /api/katerina/transcribe
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError('Ваш браузер не поддерживает запись с микрофона. Напишите вопрос текстом.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = async () => {
        setIsListening(false);
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;

        const blob = new Blob(chunks, { type: mimeType });
        if (blob.size < 400) return;

        setIsTranscribing(true);
        try {
          const form = new FormData();
          form.append(
            'audio',
            blob,
            mimeType === 'audio/webm' ? 'voice.webm' : 'voice.m4a',
          );
          const resp = await fetch('/api/katerina/transcribe', {
            method: 'POST',
            body: form,
          });
          if (!resp.ok) {
            const errData = (await resp.json().catch(() => ({}))) as {
              error?: string;
            };
            setMicError(
              errData.error ||
                'Не удалось распознать речь. Напишите вопрос текстом.',
            );
            return;
          }
          const data = (await resp.json()) as { text?: string };
          const text = data.text?.trim();
          if (text) {
            void submitQuestionToKaterina(
              text,
              viewerHandle,
              activePreset.avatarUrl,
              true,
            );
          } else {
            setMicError('Речь не расслышана. Попробуйте ещё раз.');
          }
        } catch {
          setMicError('Ошибка сети при распознавании голоса.');
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsListening(true);
    } catch {
      setMicError('Нет доступа к микрофону. Проверьте разрешения браузера.');
      setIsListening(false);
    }
  };

  const handleListenGreetingWithSound = () => {
    unlockBrowserAudio();
    setIsMuted(false);
    setGreetingSoundHintVisible(false);
    const gVid = greetingVideoRef.current;
    if (gVid) {
      gVid.muted = false;
      gVid.volume = volume;
      gVid.currentTime = 0;
      void gVid.play().catch(() => {});
    }
  };

  const handleSkipToQuestions = () => {
    unlockBrowserAudio();
    setGreetingSoundHintVisible(false);
    setPhase('qa');
    lastActivityRef.current = Date.now();
    const introQaText =
      'Я рядом и внимательно слушаю вас! Спрашивайте о чём угодно — текстом или голосом.';
    setCurrentSubtitle(introQaText);
    setCurrentEmotion('tenderness');
    setAtmosphere('calm');
    speakFullText(introQaText, false);
  };

  const handleEndBroadcast = () => {
    unlockBrowserAudio();
    chatAbortRef.current?.abort();
    stopSpeechPlayback();
    stopVoiceCapture();
    clearEndingTimers();
    setQuickPopoverOpen(false);
    setNickPopoverOpen(false);
    setMenuOpen(false);

    setAtmosphere('storm');
    setCurrentEmotion('fear');
    setCurrentSubtitle('Кабаниха входит в горницу…');
    setPhase('ending');

    const t1 = window.setTimeout(() => {
      setLiveComments((prev) => [
        ...prev.slice(-30),
        {
          id: `end-react-1-${Date.now()}`,
          username: 'anastasiya_love',
          avatarUrl: '/src/assets/images/portrait_katerina_1797105775076.jpg',
          text: 'Ой, кто это за спиной?! 😨',
        },
      ]);
    }, 900);

    const t2 = window.setTimeout(() => {
      setCurrentSubtitle('Кабаниха: «Что ты делаешь?!»');
      setLiveComments((prev) => [
        ...prev.slice(-30),
        {
          id: `end-react-2-${Date.now()}`,
          username: 'diana.books',
          avatarUrl: '/src/assets/images/portrait_boris_1797105776016.jpg',
          text: 'Кабаниха телефон отбирает! Держитесь, Катерина!',
        },
      ]);
    }, 2400);

    endingTimersRef.current = [t1, t2];
  };

  const handleRestartFromBeginning = () => {
    unlockBrowserAudio();
    chatAbortRef.current?.abort();
    stopSpeechPlayback();
    stopVoiceCapture();
    clearEndingTimers();
    setAtmosphere('calm');
    setCurrentEmotion('tenderness');
    setCurrentSubtitle(GREETING_SUBTITLE);
    setGreetingSoundHintVisible(true);
    setLiveComments(INITIAL_LIVE_COMMENTS);
    lastActivityRef.current = Date.now();

    const gVid = greetingVideoRef.current;
    if (gVid) {
      gVid.currentTime = 0;
      gVid.muted = isMuted;
      gVid.volume = isMuted ? 0 : volume;
    }
    setPhase('greeting');
  };

  const handleReturnToQuestions = () => {
    unlockBrowserAudio();
    stopSpeechPlayback();
    clearEndingTimers();
    setAtmosphere('calm');
    setCurrentEmotion('calm');
    const backText =
      'Фух… я снова с вами! Спрашивайте о чём пожелаете — я с радостью отвечу.';
    setCurrentSubtitle(backText);
    lastActivityRef.current = Date.now();
    setPhase('qa');
    setLiveComments((prev) => [
      ...prev.slice(-30),
      {
        id: `back-${Date.now()}`,
        username: 'katerina_ostrovskaya',
        avatarUrl: KATERINA_AVATAR_URL,
        text: backText,
        isHost: true,
      },
    ]);
    speakFullText(backText, false);
  };

  const handleReplayControl = () => {
    unlockBrowserAudio();
    if (phase === 'greeting') {
      const gVid = greetingVideoRef.current;
      if (gVid) {
        gVid.currentTime = 0;
        gVid.muted = isMuted;
        gVid.volume = isMuted ? 0 : volume;
        void gVid.play().catch(() => {});
      }
      return;
    }
    if (phase === 'qa') {
      speakFullText(currentSubtitle, false);
      return;
    }
    handleRestartFromBeginning();
  };

  const handleToggleMute = () => {
    unlockBrowserAudio();
    setIsMuted((prev) => {
      const next = !prev;
      if (next) {
        stopSpeechPlayback();
        if (greetingVideoRef.current) greetingVideoRef.current.muted = true;
        if (endingVideoRef.current) endingVideoRef.current.muted = true;
      } else {
        setGreetingSoundHintVisible(false);
        if (phaseRef.current === 'greeting' && greetingVideoRef.current) {
          greetingVideoRef.current.muted = false;
        }
        if (phaseRef.current === 'ending' && endingVideoRef.current) {
          endingVideoRef.current.muted = false;
        }
      }
      return next;
    });
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = inputText.trim();
    if (!text) return;
    setInputText('');
    setQuickPopoverOpen(false);
    setMicError(null);
    const activePreset =
      NICKNAME_PRESETS.find((n) => n.username === viewerHandle) ||
      NICKNAME_PRESETS[0];
    void submitQuestionToKaterina(
      text,
      viewerHandle,
      activePreset.avatarUrl,
      true,
    );
  };

  const isLiveBadgeActive = phase !== 'ended';

  return (
    <section
      aria-label="Эфир с Катериной — прямой эфир"
      className="katerina-live-shell flex flex-1 flex-col w-full h-[calc(100dvh-56px)] min-h-[540px] overflow-hidden select-none sm:select-auto"
      style={
        { '--katerina-audio-level': audioLevel.toFixed(3) } as React.CSSProperties
      }
    >
      {/* 1. ВЕРХНЯЯ ШАПКА ПРОФИЛЯ НАД ВИДЕО */}
      <div className="relative z-30 flex items-center justify-between gap-2 border-b border-white/10 bg-[#0B0C10] px-3 py-2 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className={`relative h-9 w-9 shrink-0 rounded-full p-[2px] ${
              isLiveBadgeActive
                ? 'bg-gradient-to-tr from-[#F4D46B] via-[#E91E63] to-[#A855F7]'
                : 'bg-white/25'
            }`}
          >
            <img
              src={KATERINA_AVATAR_URL}
              alt="Катерина Кабанова"
              className="h-full w-full rounded-full border border-[#0B0C10] object-cover object-top"
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-xs font-semibold text-white sm:text-sm">
                @katerina_ostrovskaya
              </span>
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#60A5FA]" />
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
              {isLiveBadgeActive ? (
                <span className="inline-flex items-center gap-1 rounded bg-[#E91E63] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                  ПРЯМОЙ ЭФИР
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/80">
                  ЭФИР ЗАВЕРШЁН
                </span>
              )}

              <span className="inline-flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white/85 tabular-nums">
                <Eye className="h-3 w-3 text-white/75" />
                {formatViewerCount(viewerCount)}
              </span>

              {isListening && (
                <span className="inline-flex items-center gap-1 rounded bg-emerald-500/25 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-300" />
                  Катерина слушает
                </span>
              )}

              {!isListening && (isSending || isSpeaking) && (
                <span className="inline-flex items-center gap-1 rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#F4D46B]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#F4D46B]" />
                  Катерина отвечает
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Правые кнопки управления: громкость, звук, повтор, завершить */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-2 py-1">
            <button
              type="button"
              onClick={handleToggleMute}
              title={isMuted ? 'Включить звук' : 'Выключить звук'}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-white/90 hover:text-white"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-3.5 w-3.5 text-[#F87171]" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#6EE7B7]" />
              )}
              <span className="hidden sm:inline">
                {isMuted ? 'Без звука' : 'Звук'}
              </span>
            </button>
            <input
              type="range"
              aria-label="Громкость голоса Катерины"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                const nextVol = Number(e.target.value);
                setVolume(nextVol);
                if (nextVol > 0 && isMuted) setIsMuted(false);
                if (nextVol === 0 && !isMuted) setIsMuted(true);
              }}
              className="hidden md:block h-1 w-14 cursor-pointer accent-[#E91E63]"
            />
          </div>

          <button
            type="button"
            onClick={handleReplayControl}
            title="Повторить реплику или сцену"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-2.5 py-1.5 text-xs font-medium text-white/90 transition-colors hover:bg-white/15"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Повтор</span>
          </button>

          {phase === 'greeting' || phase === 'qa' ? (
            <button
              type="button"
              onClick={handleEndBroadcast}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#DC2626] px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#B91C1C] sm:px-3"
            >
              <Power className="h-3.5 w-3.5" />
              <span>Завершить эфир</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRestartFromBeginning}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#E91E63] px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#DB2777] sm:px-3"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Начать заново</span>
            </button>
          )}

          {/* Дополнительное меню */}
          <div className="relative">
            <button
              type="button"
              aria-label="Дополнительные действия"
              onClick={() => setMenuOpen((p) => !p)}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/8 text-white/85 transition-colors hover:bg-white/15"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-10 z-50 w-56 rounded-xl border border-white/15 bg-[#15171E] p-1.5 text-xs text-white shadow-2xl">
                {phase === 'greeting' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      handleSkipToQuestions();
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-white/10"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#F4D46B]" />
                    <span>Перейти к вопросам</span>
                  </button>
                )}
                <a
                  href="/api/katerina/download-zip"
                  download="ozhivshaya-katerina-module.zip"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-white/90 hover:bg-white/10"
                >
                  <Download className="h-3.5 w-3.5 text-[#A9D8E8]" />
                  <span>Скачать модуль (ZIP)</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setLiveComments(INITIAL_LIVE_COMMENTS);
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-white/80 hover:bg-white/10"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-white/60" />
                  <span>Обновить ленту чата</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. ЦЕНТРАЛЬНАЯ ВИДЕОСЦЕНА — КАТЕРИНА КРУПНЫМ ПЛАНОМ НА ВЕСЬ ЭКРАН */}
      <div
        data-speaking={isSpeaking ? 'true' : 'false'}
        className={`katerina-live-stage katerina-emotion-${currentEmotion} flex-1`}
      >
        <div
          aria-hidden="true"
          className="katerina-live-ambient-bg"
          style={{ backgroundImage: `url(${KATERINA_AVATAR_URL})` }}
        />

        {/* Слой 1: Приветствие крупным планом */}
        <div
          className={`katerina-live-video-layer ${
            phase === 'greeting'
              ? 'z-10 opacity-100'
              : 'pointer-events-none z-0 opacity-0'
          }`}
        >
          <div className="katerina-living-motion">
            {!greetingVideoErr ? (
              <video
                ref={greetingVideoRef}
                src={GREETING_VIDEO_URL}
                preload="auto"
                playsInline
                muted={isMuted || !audioUnlocked}
                onEnded={() => {
                  setGreetingSoundHintVisible(false);
                  if (phaseRef.current === 'greeting') {
                    setPhase('qa');
                    const nextPrompt =
                      'Спрашивайте о чём угодно — текстом или нажав на микрофон!';
                    setCurrentSubtitle(nextPrompt);
                    lastActivityRef.current = Date.now();
                  }
                }}
                onError={() => setGreetingVideoErr(true)}
                className="katerina-live-video-closeup"
              />
            ) : (
              <img
                src={KATERINA_AVATAR_URL}
                alt="Катерина приветствует зрителей"
                className="katerina-live-video-closeup"
              />
            )}
          </div>
        </div>

        {/* Слой 2: Живая беседа крупным планом (от груди/пояса) */}
        <div
          className={`katerina-live-video-layer ${
            phase === 'qa'
              ? 'z-10 opacity-100'
              : 'pointer-events-none z-0 opacity-0'
          }`}
        >
          <div className="katerina-living-motion">
            {!qaVideoErr ? (
              <video
                ref={qaVideoRef}
                src={QA_LOOP_VIDEO_URL}
                preload="auto"
                playsInline
                loop
                muted
                onError={() => setQaVideoErr(true)}
                className="katerina-live-video-closeup"
              />
            ) : (
              <img
                src={KATERINA_AVATAR_URL}
                alt="Катерина отвечает на вопросы зрителей"
                className="katerina-live-video-closeup"
              />
            )}
          </div>
        </div>

        {/* Слой 3: Завершение эфира — сцена с Кабанихой */}
        <div
          className={`katerina-live-video-layer ${
            phase === 'ending' || phase === 'ended'
              ? 'z-10 opacity-100'
              : 'pointer-events-none z-0 opacity-0'
          }`}
        >
          {!endingVideoErr ? (
            <video
              ref={endingVideoRef}
              src={ENDING_KABANIKHA_VIDEO_URL}
              preload="auto"
              playsInline
              muted={isMuted}
              onEnded={() => {
                setPhase('ended');
                setCurrentSubtitle(
                  'Эфир прерван Марфой Игнатьевной Кабановой.',
                );
              }}
              onError={() => setEndingVideoErr(true)}
              className="katerina-live-video-ending"
            />
          ) : (
            <img
              src={KABANIKHA_PORTRAIT_URL}
              alt="Кабаниха прерывает прямой эфир"
              className="katerina-live-video-ending"
            />
          )}
        </div>

        {/* Живое моргание, взгляд, артикуляция и атмосфера */}
        {phase !== 'ending' && phase !== 'ended' && (
          <>
            <div aria-hidden="true" className="katerina-blink-veil z-10" />
            <div aria-hidden="true" className="katerina-gaze-sheen z-10" />
            <div aria-hidden="true" className="katerina-speech-aura z-10" />
          </>
        )}
        <div aria-hidden="true" className="katerina-emotion-wash z-10" />
        <div
          aria-hidden="true"
          data-storm={atmosphere === 'storm' ? 'true' : 'false'}
          className="katerina-storm-atmosphere z-10"
        />

        {/* Лёгкий нижний градиент для читаемости чата без перекрытия лица */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-48 bg-gradient-to-t from-[#090A0E]/90 via-[#090A0E]/38 to-transparent"
        />

        {/* Плашка, если браузер заблокировал автозвук */}
        {autoplayBlockedHint && !isMuted && (
          <div className="pointer-events-auto absolute top-3 left-1/2 z-30 -translate-x-1/2">
            <button
              type="button"
              onClick={() => {
                unlockBrowserAudio();
                speakFullText(currentSubtitle, false);
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-[#E91E63] px-4 py-1.5 text-xs font-semibold text-white shadow-lg transition-transform hover:scale-105"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Нажмите, чтобы включить звук речи</span>
            </button>
          </div>
        )}

        {/* Нижняя компактная зона поверх сцены */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-3 px-3 pb-2.5 sm:px-5 sm:pb-3.5">
          <div className="pointer-events-auto flex w-full max-w-lg flex-col gap-1.5">
            {/* Панель приветствия */}
            {phase === 'greeting' && (
              <div className="rounded-xl border border-white/15 bg-black/65 px-3.5 py-2.5 backdrop-blur-md">
                <p className="text-xs leading-snug text-white sm:text-sm">
                  {GREETING_SUBTITLE}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {greetingSoundHintVisible && (
                    <button
                      type="button"
                      onClick={handleListenGreetingWithSound}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#E91E63] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#DB2777]"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Начать разговор со звуком</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSkipToQuestions}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20"
                  >
                    <span>К вопросам</span>
                  </button>
                </div>
              </div>
            )}

            {/* Финальная карточка после вмешательства Кабанихи */}
            {phase === 'ended' && (
              <div className="rounded-xl border border-white/20 bg-black/80 px-4 py-3 backdrop-blur-md">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#F4D46B]">
                  Эфир завершён
                </p>
                <p className="mt-0.5 text-sm text-white/95">
                  Марфа Игнатьевна Кабанова забрала телефон: «Что ты делаешь?!»
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRestartFromBeginning}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#E91E63] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#DB2777]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Начать эфир заново</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReturnToQuestions}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20"
                  >
                    <span>Вернуться к вопросам</span>
                  </button>
                </div>
              </div>
            )}

            {/* Живые субтитры и эквалайзер речи */}
            {(phase === 'qa' || phase === 'ending') && currentSubtitle && (
              <div className="flex items-start gap-2.5 rounded-xl border border-white/12 bg-black/55 px-3 py-2 backdrop-blur-md">
                <div
                  aria-hidden="true"
                  className="mt-1 flex h-4 shrink-0 items-end gap-[2px]"
                >
                  {[0.55, 1, 0.72, 0.85].map((mult, idx) => (
                    <span
                      key={idx}
                      className="katerina-lip-meter-bar"
                      style={{
                        height: isSpeaking
                          ? `${Math.max(4, Math.round(4 + audioLevel * 12 * mult))}px`
                          : '4px',
                        opacity: isSpeaking ? 1 : 0.45,
                      }}
                    />
                  ))}
                </div>
                <p className="text-xs leading-snug text-white/95 sm:text-[13px]">
                  {currentSubtitle}
                </p>
              </div>
            )}

            {/* Компактная история диалога */}
            <div className="katerina-live-comments-mask max-h-[120px] sm:max-h-[145px] overflow-y-auto pr-1 space-y-1">
              {liveComments.slice(-14).map((msg) => (
                <div
                  key={msg.id}
                  className="flex items-start gap-2 text-xs leading-snug"
                >
                  <img
                    src={msg.avatarUrl}
                    alt={msg.username}
                    className="mt-0.5 h-5 w-5 shrink-0 rounded-full border border-white/25 object-cover object-top"
                  />
                  <div className="min-w-0 rounded-lg bg-black/38 px-2 py-1 backdrop-blur-[2px]">
                    <span
                      className={`font-semibold ${
                        msg.isHost ? 'text-[#F4D46B]' : 'text-white/95'
                      }`}
                    >
                      {msg.username}
                    </span>{' '}
                    <span className="break-words text-white/90">{msg.text}</span>
                  </div>
                </div>
              ))}
              {isSending && (
                <div className="flex items-center gap-1.5 px-2 py-0.5 text-[11px] text-[#F4D46B]">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Катерина отвечает…</span>
                </div>
              )}
              <div ref={commentsEndRef} />
            </div>
          </div>

          {/* Поднимающиеся сердечки */}
          <div
            aria-hidden="true"
            className="pointer-events-none relative h-48 w-14 shrink-0 overflow-visible"
          >
            {floatingHearts.map((heart) => (
              <Heart
                key={heart.id}
                className="katerina-live-heart"
                style={
                  {
                    right: `${heart.rightOffset}px`,
                    width: `${heart.size}px`,
                    height: `${heart.size}px`,
                    color: heart.tinted ? '#FF4D79' : '#FFFFFF',
                    fill: heart.tinted ? '#FF4D79' : 'rgba(255,255,255,0.85)',
                    '--heart-duration': `${heart.durationSec}s`,
                    '--heart-drift-a': `${heart.driftA}px`,
                    '--heart-drift-b': `${heart.driftB}px`,
                    '--heart-drift-c': `${heart.driftC}px`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        </div>
      </div>

      {/* 3. НИЖНЯЯ ПАНЕЛЬ ДИАЛОГА (ТЕКСТ, МИКРОФОН, ВОПРОСЫ, ЛАЙК) */}
      <div className="relative z-30 border-t border-white/10 bg-[#0B0C10] px-3 py-2 sm:px-5">
        {micError && (
          <p className="mx-auto mb-1.5 max-w-[1360px] text-[11px] text-[#FCA5A5]">
            {micError}
          </p>
        )}

        {quickPopoverOpen && (
          <div className="mb-2 flex flex-wrap gap-1.5 rounded-xl border border-white/15 bg-[#15171E] p-2.5">
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q.text}
                type="button"
                disabled={phase === 'ending' || phase === 'ended'}
                onClick={() => {
                  setQuickPopoverOpen(false);
                  const preset =
                    NICKNAME_PRESETS.find((n) => n.username === viewerHandle) ||
                    NICKNAME_PRESETS[0];
                  void submitQuestionToKaterina(
                    q.text,
                    viewerHandle,
                    preset.avatarUrl,
                    true,
                  );
                }}
                className="cursor-pointer rounded-full border border-white/15 bg-white/8 px-3 py-1 text-xs text-white/90 transition-colors hover:border-[#F4D46B]/60 hover:bg-white/15 disabled:opacity-45"
              >
                {q.label}
              </button>
            ))}
          </div>
        )}

        {nickPopoverOpen && (
          <div className="mb-2 flex flex-wrap items-center gap-2 rounded-xl border border-white/15 bg-[#15171E] p-2.5 text-xs">
            <span className="text-white/65">Ваш ник в чате:</span>
            {NICKNAME_PRESETS.map((n) => (
              <button
                key={n.username}
                type="button"
                onClick={() => {
                  setViewerHandle(n.username);
                  setNickPopoverOpen(false);
                }}
                className={`cursor-pointer rounded-full px-2.5 py-1 transition-colors ${
                  viewerHandle === n.username
                    ? 'bg-[#E91E63] font-semibold text-white'
                    : 'bg-white/10 text-white/85 hover:bg-white/20'
                }`}
              >
                @{n.username}
              </button>
            ))}
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={customNickDraft}
                onChange={(e) => setCustomNickDraft(e.target.value)}
                placeholder="Свой ник…"
                maxLength={24}
                className="w-28 rounded-lg border border-white/20 bg-black/50 px-2 py-1 text-xs text-white placeholder:text-white/40 focus:border-[#F4D46B] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const clean = customNickDraft.trim().replace(/^@+/, '');
                  if (clean) {
                    setViewerHandle(clean);
                    setCustomNickDraft('');
                  }
                  setNickPopoverOpen(false);
                }}
                className="cursor-pointer rounded-lg bg-white/15 px-2.5 py-1 font-medium text-white hover:bg-white/25"
              >
                ОК
              </button>
            </div>
          </div>
        )}

        <form
          onSubmit={handleFormSubmit}
          className="mx-auto flex max-w-[1360px] items-center gap-2"
        >
          <button
            type="button"
            title="Сменить ник зрителя"
            onClick={() => {
              setNickPopoverOpen((p) => !p);
              setQuickPopoverOpen(false);
            }}
            className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-2.5 text-xs text-white/85 transition-colors hover:bg-white/15"
          >
            <User className="h-3.5 w-3.5 text-[#A9D8E8]" />
            <span className="hidden sm:inline max-w-[110px] truncate">
              @{viewerHandle}
            </span>
          </button>

          <button
            type="button"
            title="Примеры вопросов"
            onClick={() => {
              setQuickPopoverOpen((p) => !p);
              setNickPopoverOpen(false);
            }}
            className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-2.5 text-xs text-white/90 transition-colors hover:bg-white/15"
          >
            <HelpCircle className="h-3.5 w-3.5 text-[#F4D46B]" />
            <span className="hidden md:inline">Вопросы</span>
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={phase === 'ending' || phase === 'ended'}
            placeholder={
              isListening
                ? 'Говорите, Катерина слушает…'
                : isTranscribing
                  ? 'Распознаю голос…'
                  : phase === 'ended'
                    ? 'Эфир завершён — нажмите «Начать эфир заново»'
                    : 'Написать вопрос или нажмите микрофон...'
            }
            className="h-9 min-w-0 flex-1 rounded-full border border-white/20 bg-white/8 px-4 text-xs text-white placeholder:text-white/50 focus:border-[#F4D46B]/80 focus:bg-white/12 focus:outline-none disabled:opacity-50 sm:text-sm"
          />

          {/* Кнопка голосового ввода (микрофон) */}
          <button
            type="button"
            disabled={isTranscribing || phase === 'ending' || phase === 'ended'}
            onClick={() => void handleToggleMicrophone()}
            title={
              isListening
                ? 'Остановить запись голоса'
                : 'Задать вопрос голосом'
            }
            aria-label={isListening ? 'Остановить микрофон' : 'Включить микрофон'}
            className={`inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
              isListening
                ? 'animate-pulse border-emerald-400 bg-emerald-500 text-white shadow-[0_0_16px_rgba(16,185,129,0.55)]'
                : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {isTranscribing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isListening ? (
              <MicOff className="h-4 w-4" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </button>

          <button
            type="submit"
            disabled={
              !inputText.trim() ||
              phase === 'ending' ||
              phase === 'ended'
            }
            aria-label="Отправить вопрос"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#E91E63] text-white transition-colors hover:bg-[#DB2777] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            aria-label="Поставить сердечко"
            onClick={() => {
              unlockBrowserAudio();
              spawnHeart(true);
            }}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-[#FF4D79] transition-transform hover:scale-105 hover:bg-white/15 active:scale-95"
          >
            <Heart className="h-4 w-4 fill-[#FF4D79]" />
          </button>
        </form>
      </div>
    </section>
  );
}
