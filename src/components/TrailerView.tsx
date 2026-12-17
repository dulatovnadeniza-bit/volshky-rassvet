import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Feather,
  Maximize2,
  MessageCircle,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MuseumFlourishDivider } from './MuseumDecorations';
import type { AppSection } from './TopBar';

export const TRAILER_VIDEO_URL =
  '/assets/aistudio/WhatsApp_Video_2026-12-16_at_22.48.42_f5457fcd.mp4';

const VOLGA_CLOUDS_IMAGE_URL =
  '/src/assets/images/hero_volga_dawn_1797105774362.jpg';
const KALINOV_PANORAMA_IMAGE_URL =
  '/src/assets/images/hero_kalinov_summer_volga_1797119463437.jpg';
const WATERCOLOR_VOLGA_IMAGE_URL =
  '/src/assets/images/watercolor_volga_dawn_hero_1797109088787.jpg';

interface LiterarySymbolItem {
  id: string;
  order: string;
  subject: string;
  meaning: string;
  accentTone: 'emerald' | 'gold' | 'seafoam';
}

const OSTROVSKY_SYMBOLS: LiterarySymbolItem[] = [
  {
    id: 'storm',
    order: '01',
    subject: 'Гроза',
    meaning:
      'Символ страха, напряжения, внутреннего конфликта и надвигающихся перемен.',
    accentTone: 'seafoam',
  },
  {
    id: 'volga',
    order: '02',
    subject: 'Волга',
    meaning:
      'Символ свободы, широкого мира и стремления вырваться из ограничений.',
    accentTone: 'emerald',
  },
  {
    id: 'katerina',
    order: '03',
    subject: 'Катерина',
    meaning:
      'Образ человека, который стремится к искренности и свободе, но сталкивается с жестокими общественными правилами.',
    accentTone: 'gold',
  },
  {
    id: 'kabanikha',
    order: '04',
    subject: 'Молчание Кабанихи',
    meaning:
      'Знак столкновения с последствиями собственной власти.',
    accentTone: 'gold',
  },
  {
    id: 'tikhon-boris',
    order: '05',
    subject: 'Боль Тихона и Бориса',
    meaning:
      'Отражение запоздалого осознания того, что Катерине не хватало поддержки.',
    accentTone: 'emerald',
  },
];

interface ReflectionQuestionItem {
  id: number;
  question: string;
  guidingNote: string;
}

const REFLECTION_QUESTIONS: ReflectionQuestionItem[] = [
  {
    id: 1,
    question: 'Почему Катерина так стремилась к свободе?',
    guidingNote:
      'Подумайте о разнице между её светлым детством и жизнью в доме Кабановых, где каждое чувство подавлялось страхом.',
  },
  {
    id: 2,
    question: 'Кто из героев мог поддержать её?',
    guidingNote:
      'Оцените поступки Тихона, Бориса, Варвары и Кулигина: почему каждый из них не решился защитить Катерину вовремя?',
  },
  {
    id: 3,
    question: 'Что символизирует гроза в финале?',
    guidingNote:
      'Сопоставьте природную стихию над Волгой с душевной бурей героини и тревогой всего города Калинова.',
  },
  {
    id: 4,
    question: 'Изменилось ли отношение к Кабанихе после этой сцены?',
    guidingNote:
      'Обратите внимание на её молчание и опущенные глаза: что происходит с безграничной властью перед лицом трагедии?',
  },
];

interface TrailerViewProps {
  onCreateMiniBookFromStorm: () => void;
  onNavigate: (section: AppSection) => void;
}

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function TrailerView({
  onCreateMiniBookFromStorm,
  onNavigate,
}: TrailerViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerSectionRef = useRef<HTMLElement | null>(null);
  const playerFrameRef = useRef<HTMLDivElement | null>(null);
  const discussionRef = useRef<HTMLDivElement | null>(null);

  const [videoError, setVideoError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const [discussionOpen, setDiscussionOpen] = useState<boolean>(false);
  const [selectedQuestionId, setSelectedQuestionId] = useState<number>(1);
  const [notesByQuestion, setNotesByQuestion] = useState<Record<number, string>>({});

  const togglePlayPause = useCallback(() => {
    const video = videoRef.current;
    if (!video || videoError) return;
    if (video.paused || video.ended) {
      if (video.ended) {
        video.currentTime = 0;
      }
      void video.play().catch(() => {
        setVideoError('Не удалось запустить воспроизведение видео.');
      });
    } else {
      video.pause();
    }
  }, [videoError]);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
  }, []);

  const enterFullscreen = useCallback(() => {
    setIsFullscreen(true);
    const el = playerFrameRef.current;
    if (el && el.requestFullscreen && !document.fullscreenElement) {
      try {
        void el.requestFullscreen().catch(() => {
          // Graceful fixed-viewport fullscreen fallback when embedded frame restricts native API
        });
      } catch {
        // Ignore native restriction
      }
    }
  }, []);

  const exitFullscreen = useCallback(() => {
    setIsFullscreen(false);
    if (document.fullscreenElement) {
      try {
        void document.exitFullscreen().catch(() => {
          // Ignore exitFullscreen errors
        });
      } catch {
        // Ignore
      }
    }
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (isFullscreen) {
      exitFullscreen();
    } else {
      enterFullscreen();
    }
  }, [enterFullscreen, exitFullscreen, isFullscreen]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isFullscreen) {
        exitFullscreen();
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [exitFullscreen, isFullscreen]);

  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFullscreen]);

  const handleSeek = (nextTime: number) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(nextTime)) return;
    video.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const handleReplayFinale = () => {
    const video = videoRef.current;
    playerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (!video || videoError) return;
    try {
      video.currentTime = 0;
      video.muted = false;
      setIsMuted(false);
      void video.play().catch(() => {
        // Ignore autoplay restriction if triggered unexpectedly
      });
    } catch {
      // Ignore media error
    }
  };

  const handleToggleDiscussion = () => {
    setDiscussionOpen((prev) => {
      const next = !prev;
      if (next) {
        window.setTimeout(() => {
          discussionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 120);
      }
      return next;
    });
  };

  const activeQuestion =
    REFLECTION_QUESTIONS.find((q) => q.id === selectedQuestionId) ??
    REFLECTION_QUESTIONS[0];
  const progressPercent =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <div className="relative min-h-[calc(100vh-68px)] overflow-hidden bg-[#FFF8E9] text-[#252A26]">
      {/* Subtle 19th-century Volga dawn & gold atmospheric wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 68% 42% at 15% 6%, rgba(169, 189, 160, 0.28), transparent 62%), radial-gradient(ellipse 58% 38% at 88% 12%, rgba(244, 212, 107, 0.22), transparent 60%), radial-gradient(ellipse 60% 45% at 50% 85%, rgba(169, 216, 232, 0.22), transparent 65%)',
        }}
      />

      <div className="relative mx-auto max-w-[1200px] space-y-14 px-5 py-10 sm:px-6 lg:py-14">
        {/* 1. Literary Museum Header */}
        <motion.header
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-4 border-b border-[#C29F53]/35 pb-8"
        >
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium uppercase tracking-[0.16em] text-[#5B6059]">
            <span className="text-[#294E3B]">Финальный эпизод</span>
            <span aria-hidden="true" className="text-[#C29F53]">
              ·
            </span>
            <span>А. Н. Островский «Гроза»</span>
            <span aria-hidden="true" className="text-[#C29F53]">
              ·
            </span>
            <span className="text-[#6E5010]">Калинов · Берег Волги</span>
          </div>

          <div className="space-y-2">
            <h1 className="font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-[#252A26] sm:text-5xl">
              Трейлер постановки «Гроза»
            </h1>
            <p className="font-serif text-xl italic text-[#1F4E63] sm:text-2xl">
              Финал драмы: берег Волги, надвигающаяся буря и голос человеческой души
            </p>
          </div>

          <MuseumFlourishDivider accentColor="#C29F53" />
        </motion.header>

        {/* 2. Main Finale Video Player */}
        <motion.section
          ref={playerSectionRef}
          aria-label="Видеоплеер финальной сцены постановки Гроза"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-4"
        >
          <div className="rounded-2xl border border-[#C29F53]/45 bg-[#FFFDF7] p-2.5 shadow-[0_22px_52px_-26px_rgba(37,42,38,0.28)] sm:p-4">
            <div
              ref={playerFrameRef}
              className={
                isFullscreen
                  ? 'fixed inset-0 z-[9999] flex h-[100vh] w-[100vw] items-center justify-center bg-[#0B1218]'
                  : 'relative aspect-video w-full overflow-hidden rounded-xl bg-[#10181D]'
              }
            >
              {!videoError ? (
                <>
                  <video
                    ref={videoRef}
                    src={TRAILER_VIDEO_URL}
                    playsInline
                    preload="metadata"
                    onClick={togglePlayPause}
                    onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                    onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onEnded={() => setIsPlaying(false)}
                    onError={() => {
                      setIsPlaying(false);
                      setVideoError(
                        'Не удалось загрузить финальное видео. Проверьте наличие файла /assets/aistudio/WhatsApp_Video_2026-12-16_at_22.48.42_f5457fcd.mp4.',
                      );
                    }}
                    className={
                      isFullscreen
                        ? 'h-full w-full cursor-pointer object-contain'
                        : 'h-full w-full cursor-pointer object-cover'
                    }
                  />

                  {/* Center Play overlay when paused */}
                  {!isPlaying && (
                    <button
                      type="button"
                      onClick={togglePlayPause}
                      aria-label="Воспроизвести финальный трейлер"
                      className="group absolute inset-0 z-10 flex cursor-pointer items-center justify-center bg-[#10181D]/28 transition-colors hover:bg-[#10181D]/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C29F53]"
                    >
                      <span className="flex h-16 w-16 items-center justify-center rounded-full border border-[#F4D46B]/80 bg-[#294E3B]/92 text-[#FFF8E9] shadow-[0_14px_34px_rgba(0,0,0,0.42)] backdrop-blur-sm transition-transform duration-200 group-hover:scale-105 sm:h-20 sm:w-20">
                        <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" />
                      </span>
                    </button>
                  )}

                  {/* Custom Museum Player Control Bar */}
                  <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#0B1218]/92 via-[#0B1218]/68 to-transparent px-3 pt-10 pb-3 sm:px-5 sm:pb-4">
                    <div className="space-y-2.5">
                      {/* Scrubber */}
                      <div className="relative flex items-center">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/25">
                          <div
                            className="h-full rounded-full bg-[#C29F53] transition-[width] duration-100"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={duration || 25}
                          step={0.1}
                          value={currentTime}
                          onChange={(e) => handleSeek(Number(e.target.value))}
                          aria-label="Перемотка видео"
                          className="absolute inset-0 h-5 w-full cursor-pointer opacity-0"
                        />
                      </div>

                      {/* Buttons Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[#FFF8E9]">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <button
                            type="button"
                            onClick={togglePlayPause}
                            aria-label={isPlaying ? 'Поставить на паузу' : 'Воспроизвести'}
                            className="inline-flex h-10 min-w-[40px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#C29F53]/60 bg-[#294E3B]/90 px-3.5 text-xs font-medium text-[#FFF8E9] transition-colors hover:bg-[#335F48] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4D46B] whitespace-nowrap"
                          >
                            {isPlaying ? (
                              <>
                                <Pause className="h-4 w-4 shrink-0" />
                                <span>Пауза</span>
                              </>
                            ) : (
                              <>
                                <Play className="h-4 w-4 shrink-0 fill-current" />
                                <span>Смотреть</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={toggleMute}
                            aria-label={isMuted ? 'Включить звук' : 'Выключить звук'}
                            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/10 text-[#FFF8E9] transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4D46B]"
                          >
                            {isMuted ? (
                              <VolumeX className="h-4 w-4" />
                            ) : (
                              <Volume2 className="h-4 w-4" />
                            )}
                          </button>

                          <span className="font-mono text-xs text-[#E5DEC9] tabular-nums">
                            {formatClock(currentTime)} / {formatClock(duration || 25)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={toggleFullscreen}
                          aria-label={
                            isFullscreen
                              ? 'Выйти из полноэкранного режима'
                              : 'Открыть в полноэкранном режиме'
                          }
                          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#C29F53]/55 bg-[#121D24]/85 px-3.5 text-xs font-medium text-[#FFF8E9] transition-colors hover:border-[#F4D46B] hover:bg-[#1A2A34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4D46B] whitespace-nowrap"
                        >
                          {isFullscreen ? (
                            <>
                              <Minimize2 className="h-4 w-4 text-[#F4D46B]" />
                              <span>Свернуть</span>
                            </>
                          ) : (
                            <>
                              <Maximize2 className="h-4 w-4 text-[#F4D46B]" />
                              <span>На весь экран</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#152028] p-6 text-center text-[#FFF8E9]">
                  <p className="font-serif text-2xl font-semibold">
                    Видеофайл временно недоступен
                  </p>
                  <p className="max-w-lg text-sm leading-relaxed text-[#CBD3DC]">
                    {videoError}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#5B6059]">
            <span>Постановка по драме А. Н. Островского · Финал на берегу Волги</span>
            <span className="text-[#6E5010]">
              Нажмите на экран или кнопку «Смотреть», чтобы начать просмотр
            </span>
          </div>
        </motion.section>

        {/* 3. Описание финальной сцены */}
        <motion.section
          aria-labelledby="finale-scene-heading"
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 items-center gap-8 border-t border-[#C29F53]/30 pt-12 lg:grid-cols-12 lg:gap-10"
        >
          <div className="space-y-5 lg:col-span-7">
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#294E3B]">
                Описание финальной сцены
              </p>
              <h2
                id="finale-scene-heading"
                className="font-serif text-3xl font-semibold leading-tight text-[#252A26] sm:text-4xl"
              >
                Последняя сцена: когда гроза становится символом судьбы
              </h2>
            </div>

            <MuseumFlourishDivider accentColor="#294E3B" />

            <div className="space-y-4 text-[16px] leading-[1.72] text-[#252A26]">
              <p className="editorial-dropcap">
                В финальном эпизоде на берегу Волги встречаются Катерина, Борис, Тихон и
                Кабаниха. Над Калиновом сгущаются тучи, усиливается ветер. Катерина
                произносит слова о свободе, Борис зовёт её, Тихон просит прощения, а
                Кабаниха молчит и опускает глаза.
              </p>
              <p className="text-[#454A44]">
                Камера постепенно отдаляется, оставляя героев на фоне Волги и
                надвигающейся грозы.
              </p>
            </div>
          </div>

          <figure className="lg:col-span-5">
            <div className="portrait-art-frame overflow-hidden">
              <img
                src={VOLGA_CLOUDS_IMAGE_URL}
                alt="Широкая Волга под облачным небом близ старинного города Калинова"
                className="aspect-[4/3] w-full rounded-lg object-cover"
              />
            </div>
            <figcaption className="mt-3 text-center text-xs italic text-[#5B6059]">
              Волжский простор и сгущающиеся облака над старинным Калиновом
            </figcaption>
          </figure>
        </motion.section>

        {/* 4. Литературный анализ: «Что хотел передать Островский?» */}
        <motion.section
          aria-labelledby="ostrovsky-meaning-heading"
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-8 border-t border-[#C29F53]/30 pt-12"
        >
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#6E5010]">
                Литературный анализ
              </p>
              <h2
                id="ostrovsky-meaning-heading"
                className="font-serif text-3xl font-semibold leading-tight text-[#252A26] sm:text-4xl"
              >
                Что хотел передать Островский?
              </h2>
              <p className="text-[15px] leading-relaxed text-[#5B6059]">
                В финальной мизансцене каждое слово, жест и природный образ несут глубокий
                художественный смысл русской классики XIX века.
              </p>
            </div>

            <div className="hidden overflow-hidden rounded-xl border border-[#C29F53]/40 bg-[#FFFDF7] p-1.5 shadow-xs sm:block lg:w-72 shrink-0">
              <img
                src={KALINOV_PANORAMA_IMAGE_URL}
                alt="Панорама старинного волжского города Калинова"
                className="h-24 w-full rounded-lg object-cover"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {OSTROVSKY_SYMBOLS.map((item, idx) => {
              const accentClass =
                item.accentTone === 'emerald'
                  ? 'text-[#294E3B]'
                  : item.accentTone === 'seafoam'
                    ? 'text-[#1F4E63]'
                    : 'text-[#6E5010]';

              return (
                <article
                  key={item.id}
                  className={`album-card rounded-xl p-6 ${
                    idx === 4 ? 'md:col-span-2 lg:col-span-1' : ''
                  }`}
                >
                  <div className="mb-3 flex items-baseline gap-2.5 border-b border-[#C29F53]/25 pb-2.5">
                    <span className="font-mono text-xs font-medium text-[#C29F53] tabular-nums">
                      {item.order}
                    </span>
                    <h3 className={`font-serif text-2xl font-semibold ${accentClass}`}>
                      {item.subject}
                    </h3>
                  </div>
                  <p className="text-[15px] leading-relaxed text-[#252A26]">
                    {item.meaning}
                  </p>
                </article>
              );
            })}
          </div>
        </motion.section>

        {/* 5. Эмоциональный блок + Интерактивность */}
        <motion.section
          aria-labelledby="feel-finale-heading"
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="relative overflow-hidden rounded-2xl border border-[#C29F53]/45 bg-[#FFFDF7] p-7 shadow-[0_18px_46px_-26px_rgba(37,42,38,0.22)] sm:p-10"
        >
          {/* Atmospheric watercolor background layer */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 hidden w-2/5 opacity-25 lg:block"
          >
            <img
              src={WATERCOLOR_VOLGA_IMAGE_URL}
              alt=""
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#FFFDF7] via-[#FFFDF7]/65 to-transparent" />
          </div>

          <div className="relative max-w-3xl space-y-6">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[#294E3B]">
                <Feather className="h-3.5 w-3.5 text-[#C29F53]" />
                <span>Эпилог просмотра</span>
              </div>
              <h2
                id="feel-finale-heading"
                className="font-serif text-3xl font-semibold leading-tight text-[#252A26] sm:text-4xl"
              >
                Почувствуй финал
              </h2>
            </div>

            <blockquote className="font-serif text-xl italic leading-[1.6] text-[#1F4E63] sm:text-2xl">
              «Финал „Грозы“ — это не просто завершение истории Катерины. Это напоминание о
              том, как важно слышать друг друга, уважать чувства человека и не превращать
              любовь в контроль. Иногда самое страшное — не сама гроза, а равнодушие
              людей».
            </blockquote>

            {/* Interactive Actions */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={handleReplayFinale}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg bg-[#294E3B] px-5 py-3 text-sm font-medium text-[#FFF8E9] shadow-xs transition-colors hover:bg-[#1F3D2E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#294E3B] whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4 shrink-0 text-[#F4D46B]" />
                <span>Пересмотреть финал</span>
              </button>

              <button
                type="button"
                onClick={handleToggleDiscussion}
                aria-expanded={discussionOpen}
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg border px-5 py-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C29F53] whitespace-nowrap ${
                  discussionOpen
                    ? 'border-[#294E3B] bg-[#A9BDA0]/25 text-[#294E3B]'
                    : 'border-[#C29F53]/70 bg-[#FFF8E9] text-[#252A26] hover:border-[#294E3B] hover:bg-[#F9F0DB]'
                }`}
              >
                <MessageCircle className="h-4 w-4 shrink-0 text-[#6E5010]" />
                <span>Обсудить сцену</span>
              </button>
            </div>
          </div>

          {/* Interactive Reflection Questions Drawer */}
          <AnimatePresence>
            {discussionOpen && (
              <motion.div
                ref={discussionRef}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="relative overflow-hidden"
              >
                <div className="mt-8 border-t border-[#C29F53]/35 pt-7">
                  <div className="mb-5 space-y-1">
                    <h3 className="font-serif text-2xl font-semibold text-[#252A26]">
                      Вопросы для размышления
                    </h3>
                    <p className="text-sm text-[#5B6059]">
                      Выберите вопрос, чтобы осмыслить мотивы героев и записать собственную
                      мысль.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <ol className="space-y-3 lg:col-span-7">
                      {REFLECTION_QUESTIONS.map((item) => {
                        const isSelected = item.id === activeQuestion.id;
                        return (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => setSelectedQuestionId(item.id)}
                              aria-pressed={isSelected}
                              className={`flex w-full cursor-pointer items-start gap-3.5 rounded-xl border p-4 text-left transition-colors ${
                                isSelected
                                  ? 'border-[#294E3B]/55 bg-[#F9F0DB]/85'
                                  : 'border-[#C29F53]/30 bg-[#FFF8E9]/65 hover:border-[#C29F53]/65 hover:bg-[#F9F0DB]/50'
                              }`}
                            >
                              <span className="font-mono text-sm font-semibold text-[#6E5010] tabular-nums">
                                {item.id}.
                              </span>
                              <span className="font-serif text-lg font-semibold leading-snug text-[#252A26]">
                                {item.question}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ol>

                    <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#C29F53]/35 bg-[#FFF8E9] p-5 lg:col-span-5">
                      <div className="space-y-2.5">
                        <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#294E3B]">
                          Вопрос {activeQuestion.id} · Размышление
                        </p>
                        <p className="font-serif text-xl font-semibold leading-snug text-[#252A26]">
                          {activeQuestion.question}
                        </p>
                        <p className="text-sm leading-relaxed text-[#5B6059]">
                          {activeQuestion.guidingNote}
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor={`reflection-note-${activeQuestion.id}`}
                          className="block text-xs font-medium text-[#6E5010]"
                        >
                          Ваша заметка по сцене
                        </label>
                        <textarea
                          id={`reflection-note-${activeQuestion.id}`}
                          rows={3}
                          value={notesByQuestion[activeQuestion.id] ?? ''}
                          onChange={(e) =>
                            setNotesByQuestion((prev) => ({
                              ...prev,
                              [activeQuestion.id]: e.target.value,
                            }))
                          }
                          placeholder="Сформулируйте ответ своими словами…"
                          className="w-full resize-none rounded-lg border border-[#C29F53]/45 bg-[#FFFDF7] px-3.5 py-2.5 text-sm leading-relaxed text-[#252A26] placeholder:text-[#8A8D84] focus:border-[#294E3B] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>

        {/* Quiet Museum Continuation Strip */}
        <footer className="flex flex-col items-start justify-between gap-4 border-t border-[#C29F53]/30 pt-7 text-sm sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 text-[#5B6059]">
            <BookOpen className="h-4 w-4 text-[#294E3B]" />
            <span>Продолжить знакомство с драмой А. Н. Островского «Гроза»</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onCreateMiniBookFromStorm}
              className="cursor-pointer rounded-lg border border-[#C29F53]/55 bg-[#FFFDF7] px-4 py-2 text-xs font-semibold text-[#252A26] transition-colors hover:border-[#294E3B] hover:text-[#294E3B] whitespace-nowrap"
            >
              Создать свою мини-книгу →
            </button>
            <button
              type="button"
              onClick={() => onNavigate('katerina')}
              className="cursor-pointer rounded-lg border border-[#294E3B]/35 bg-[#A9BDA0]/20 px-4 py-2 text-xs font-semibold text-[#294E3B] transition-colors hover:bg-[#A9BDA0]/35 whitespace-nowrap"
            >
              Эфир с Катериной
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
