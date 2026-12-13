import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Film,
  FolderOpen,
  Link2,
  Play,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type { AppSection } from './TopBar';

export const DEFAULT_TRAILER_VIDEO_URL =
  '/assets/aistudio/WhatsApp_Video_2026-12-13_at_04.29.25_5a8edc71.mp4';

interface TrailerQuoteItem {
  id: 'grave' | 'nature' | 'rupture';
  orderLabel: string;
  emotionLabel: string;
  timeSec: number;
  timeLabel: string;
  quote: string;
  thesis: string;
  analysis: string;
}

const TRAILER_QUOTES: TrailerQuoteItem[] = [
  {
    id: 'grave',
    orderLabel: '01',
    emotionLabel: 'Отчаяние и точка невозврата',
    timeSec: 10,
    timeLabel: '0:10',
    quote: '«Мне что домой, что в могилу — всё равно»',
    thesis: 'Точка невозврата и невыносимость жизни в доме Кабанихи.',
    analysis:
      'После признания и общественного позора купеческий дом окончательно теряет для Катерины смысл убежища. Покорное возвращение под постоянный надзор и упрёки Кабанихи героиня ощущает как духовную смерть, поэтому грань между прежней неволей и гибелью стирается.',
  },
  {
    id: 'nature',
    orderLabel: '02',
    emotionLabel: 'Светлая печаль и жажда покоя',
    timeSec: 38,
    timeLabel: '0:38',
    quote: '«Весной на ней травка вырастает мягкая…»',
    thesis: 'Светлая поэтичная мечта Катерины о покое и единении с природой.',
    analysis:
      'Даже на пороге трагического решения речь героини наполнена живыми, нежными образами: тёплое солнце, дождь, мягкая трава, пение птиц и расцветающие цветы. Катерина тянется не к мраку, а к естественной гармонии, чистоте и тишине вольного мира.',
  },
  {
    id: 'rupture',
    orderLabel: '03',
    emotionLabel: 'Внутренний бунт и отрешение',
    timeSec: 63,
    timeLabel: '1:03',
    quote: '«И дом мне противен, и стены мне противны…»',
    thesis: 'Окончательный разрыв героини с «тёмным царством».',
    analysis:
      'Троекратный повтор слова «противен» передаёт предельное отторжение фальшивого уклада Калинова, где внешнее благочестие прикрывает жестокость. Катерина отвергает лицемерное существование («ходят, говорят…») и отказывается притворяться ради выживания.',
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
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [videoSrc, setVideoSrc] = useState<string>(DEFAULT_TRAILER_VIDEO_URL);
  const [sourceKind, setSourceKind] = useState<'default' | 'upload' | 'path'>('default');
  const [sourceName, setSourceName] = useState<string>('Фрагмент сцены: Монолог Катерины');
  const [pathInput, setPathInput] = useState<string>('');
  const [loaderOpen, setLoaderOpen] = useState<boolean>(false);

  const [videoError, setVideoError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const [activeQuoteId, setActiveQuoteId] = useState<TrailerQuoteItem['id']>('grave');

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  const currentPlaybackQuoteId = (() => {
    if (sourceKind !== 'default') return null;
    if (currentTime >= 56) return 'rupture';
    if (currentTime >= 25) return 'nature';
    if (currentTime >= 5) return 'grave';
    return null;
  })();

  const handleSelectQuote = (item: TrailerQuoteItem) => {
    setActiveQuoteId(item.id);
    const video = videoRef.current;
    if (!video || videoError) return;

    if (sourceKind === 'default' || (duration > 0 && item.timeSec < duration)) {
      try {
        video.currentTime = item.timeSec;
        void video.play().catch(() => {
          // User gesture restrictions handled gracefully; timecode is still updated
        });
      } catch {
        // Ignore seek errors on unready media
      }
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      setVideoError('Пожалуйста, выберите видеофайл (MP4, WebM или MOV).');
      return;
    }

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    const previewUrl = URL.createObjectURL(file);
    objectUrlRef.current = previewUrl;
    setVideoError(null);
    setVideoSrc(previewUrl);
    setSourceKind('upload');
    setSourceName(file.name);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
    event.target.value = '';
  };

  const handleApplyPath = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = pathInput.trim();
    if (!trimmed) {
      setVideoError('Укажите путь к локальному файлу или корректный адрес видео.');
      return;
    }
    if (!/^(\/|https?:\/\/|blob:)/i.test(trimmed)) {
      setVideoError(
        'Путь должен начинаться с «/» (например, /assets/video.mp4) или «https://».',
      );
      return;
    }

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    setVideoError(null);
    setVideoSrc(trimmed);
    setSourceKind('path');
    setSourceName(trimmed);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
  };

  const handleResetToDefault = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setVideoError(null);
    setVideoSrc(DEFAULT_TRAILER_VIDEO_URL);
    setSourceKind('default');
    setSourceName('Фрагмент сцены: Монолог Катерины');
    setPathInput('');
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
  };

  const activeQuote =
    TRAILER_QUOTES.find((q) => q.id === activeQuoteId) ?? TRAILER_QUOTES[0];

  return (
    <div className="relative min-h-[calc(100vh-68px)] overflow-hidden bg-gradient-to-b from-[#090F19] via-[#0E1624] to-[#0B111C] text-[#EFECE4]">
      {/* Subtle nocturnal atmospheric highlights */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 70% 45% at 24% 12%, rgba(71, 124, 120, 0.16), transparent 60%), radial-gradient(ellipse 55% 40% at 82% 24%, rgba(182, 154, 97, 0.10), transparent 62%)',
        }}
      />

      <div className="relative mx-auto max-w-[1360px] space-y-10 px-6 py-10 lg:py-14">
        {/* Page Header */}
        <motion.header
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-5 border-b border-[#B69A61]/25 pb-8"
        >
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium uppercase tracking-[0.16em] text-[#98A6B3]">
            <span>Трейлер проекта</span>
            <span aria-hidden="true" className="text-[#B69A61]">
              ·
            </span>
            <span>А. Н. Островский «Гроза»</span>
            <span aria-hidden="true" className="text-[#B69A61]">
              ·
            </span>
            <span>Действие V, явление IV</span>
          </div>

          <div className="space-y-2.5">
            <h1 className="font-serif text-4xl font-semibold leading-[1.06] tracking-[0.01em] text-[#F7F3E9] sm:text-5xl lg:text-[3.35rem]">
              Трейлер проекта: Голос Катерины
            </h1>
            <p className="font-serif text-xl italic text-[#9DC2BE] sm:text-2xl">
              Трейлер к драме А. Н. Островского «Гроза»: Монолог Катерины
            </p>
          </div>

          <div className="flex items-center gap-3" aria-hidden="true">
            <div className="h-px w-16 bg-[#B69A61]/65" />
            <div className="h-1.5 w-1.5 rotate-45 border border-[#B69A61]" />
            <div className="h-px max-w-[200px] flex-1 bg-[#B69A61]/30" />
          </div>

          <p className="max-w-4xl text-[15px] leading-relaxed tracking-[0.01em] text-[#CBD3DC] sm:text-base">
            В этом ключевом фрагменте разворачивается внутренняя трагедия главной героини,
            оказавшейся на грани отчаяния между жестокими законами «тёмного царства»
            Калинова и жаждой внутренней свободы. В полумраке ночной сцены Катерина
            произносит свой прощальный монолог: для неё возвращение в ненавистный дом
            равносильно гибели, а единственным утешением кажется покой среди живой
            природы — под тёплым солнцем, травой и пением птиц. Эта сцена передаёт
            главную эмоциональную вершину пьесы и помогает глубже прочувствовать выбор
            героини перед надвигающейся грозой.
          </p>
        </motion.header>

        {/* Main 2-column stage: Cinema Player + Scene Card (left) & Interactive Quotes Deck (right) */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left 7 columns: Hero Video Player + "О чём эта сцена" */}
          <motion.section
            aria-label="Видеоплеер трейлера и описание сцены"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6 lg:col-span-7"
          >
            {/* Cinema Frame */}
            <div className="rounded-xl border border-[#B69A61]/35 bg-[#070B12] p-3 shadow-[0_24px_64px_-20px_rgba(71,124,120,0.28),0_0_42px_-16px_rgba(182,154,97,0.18)] sm:p-4">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-[#B69A61]/20 bg-[#04070C] sm:aspect-video">
                {!videoError ? (
                  <video
                    ref={videoRef}
                    src={videoSrc}
                    controls
                    playsInline
                    preload="metadata"
                    onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                    onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onEnded={() => setIsPlaying(false)}
                    onError={() => {
                      setIsPlaying(false);
                      setVideoError(
                        'Не удалось загрузить видеофайл по указанному источнику. Проверьте путь или загрузите видео с устройства.',
                      );
                    }}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-gradient-to-b from-[#0D1523] to-[#070B12] p-6 text-center">
                    <AlertCircle className="h-9 w-9 text-[#D99B78]" />
                    <div className="max-w-md space-y-1.5">
                      <p className="font-serif text-xl font-semibold text-[#F7F3E9]">
                        Видеофайл не воспроизводится
                      </p>
                      <p className="text-sm leading-relaxed text-[#A7B3C0]">{videoError}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleResetToDefault}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#B69A61]/55 bg-[#152033] px-4 py-2 text-sm font-medium text-[#F7F3E9] transition-colors hover:bg-[#1E2D45]"
                    >
                      <RotateCcw className="h-4 w-4 text-[#B69A61]" />
                      <span>Вернуть видео проекта</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Player footer strip & source switch */}
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs text-[#9AA6B4]">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Film className="h-4 w-4 shrink-0 text-[#B69A61]" />
                  <span className="truncate font-medium text-[#E5E0D5]" title={sourceName}>
                    {sourceName}
                  </span>
                  <span aria-hidden="true" className="text-[#B69A61]">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-[#9DC2BE] shrink-0">
                    {formatClock(currentTime)} / {formatClock(duration || 74)}
                  </span>
                  <span aria-hidden="true" className="hidden sm:inline text-[#B69A61]">
                    ·
                  </span>
                  <span className="hidden sm:inline text-[#9AA6B4] shrink-0">
                    {isPlaying ? 'Идёт воспроизведение' : 'Готово к просмотру'}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {sourceKind !== 'default' && (
                    <button
                      type="button"
                      onClick={handleResetToDefault}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#E5E0D5] transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-[#B69A61]" />
                      <span>Видео проекта</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setLoaderOpen((prev) => !prev)}
                    aria-expanded={loaderOpen}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#B69A61]/45 bg-[#131D2D] px-3 py-1.5 text-xs font-medium text-[#EFECE4] transition-colors hover:border-[#B69A61] hover:bg-[#19263A] whitespace-nowrap shrink-0"
                  >
                    <FolderOpen className="h-3.5 w-3.5 text-[#B69A61]" />
                    <span>{loaderOpen ? 'Скрыть подключение' : 'Подключить своё видео'}</span>
                  </button>
                </div>
              </div>

              {/* Local file upload & custom path bar */}
              {loaderOpen && (
                <div className="mt-3 space-y-3 rounded-lg border border-[#B69A61]/25 bg-[#0D1522] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-[#F7F3E9]">
                        Локальный видеофайл или путь к записи
                      </p>
                      <p className="text-xs text-[#98A6B3]">
                        Откройте видео с устройства для предпросмотра в браузере или укажите путь к файлу.
                      </p>
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#245B4A] px-3.5 py-2 text-xs font-medium text-[#F7F3E9] transition-colors hover:bg-[#1C483B] whitespace-nowrap shrink-0">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Выбрать видеофайл</span>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="video/*"
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <form
                    onSubmit={handleApplyPath}
                    className="flex flex-col gap-2 sm:flex-row sm:items-center"
                  >
                    <div className="relative flex-1">
                      <Link2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7E8C9B]" />
                      <input
                        type="text"
                        value={pathInput}
                        onChange={(e) => setPathInput(e.target.value)}
                        placeholder="Например: /assets/aistudio/katerina_monologue.mp4"
                        aria-label="Путь к локальному видеофайлу или URL"
                        className="w-full rounded-md border border-white/15 bg-[#070B12] py-2 pl-9 pr-3 text-xs text-[#F7F3E9] placeholder:text-[#6E7C8B] focus:border-[#B69A61] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="cursor-pointer rounded-md border border-[#B69A61]/55 bg-[#172336] px-4 py-2 text-xs font-medium text-[#F7F3E9] transition-colors hover:bg-[#1F2F48] whitespace-nowrap shrink-0"
                    >
                      Подключить путь
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Card: О чём эта сцена */}
            <article className="rounded-xl border border-[#B69A61]/30 bg-[#121B29]/95 p-6 shadow-sm sm:p-7">
              <div className="mb-3 flex items-center gap-2.5">
                <BookOpen className="h-4 w-4 text-[#B69A61]" />
                <h2 className="font-serif text-2xl font-semibold tracking-[0.01em] text-[#F7F3E9]">
                  О чём эта сцена
                </h2>
              </div>
              <p className="text-[15px] leading-relaxed tracking-[0.01em] text-[#D7DEE6]">
                «В этом ключевом фрагменте разворачивается внутренняя трагедия Катерины,
                оказавшейся на грани отчаяния между жестокими законами Калинова и жаждой
                свободы. В полумраке ночной сцены героиня произносит свой прощальный
                монолог: возвращение в ненавистный дом для неё равносильно гибели, а
                единственным утешением кажется покой среди живой природы — под солнцем,
                мягкой травой и пением птиц».
              </p>
            </article>
          </motion.section>

          {/* Right 5 columns: Interactive block «Цитаты и эмоции сцены» */}
          <motion.aside
            aria-label="Цитаты и эмоции сцены"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4 lg:col-span-5"
          >
            <div className="space-y-1.5">
              <h2 className="font-serif text-3xl font-semibold tracking-[0.01em] text-[#F7F3E9]">
                Цитаты и эмоции сцены
              </h2>
              <p className="text-sm leading-relaxed text-[#A3B0BD]">
                Выберите реплику из монолога, чтобы изучить её смысл и перейти к нужному
                фрагменту сцены.
              </p>
            </div>

            <div className="space-y-3.5">
              {TRAILER_QUOTES.map((item) => {
                const isSelected = activeQuote.id === item.id;
                const isLiveMoment = currentPlaybackQuoteId === item.id && isPlaying;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectQuote(item)}
                    aria-pressed={isSelected}
                    className={`group block w-full cursor-pointer rounded-xl border p-5 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B69A61] ${
                      isSelected
                        ? 'border-[#B69A61]/75 bg-[#172336] shadow-[0_14px_34px_-16px_rgba(182,154,97,0.28)]'
                        : 'border-[#B69A61]/20 bg-[#111927]/85 hover:border-[#B69A61]/45 hover:bg-[#152031]'
                    }`}
                  >
                    {/* Unboxed typographic metadata line */}
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2 text-[#98A6B3]">
                        <span className="font-mono font-medium text-[#B69A61] tabular-nums">
                          {item.orderLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={isSelected ? 'text-[#A9C2BF]' : ''}>
                          {item.emotionLabel}
                        </span>
                      </div>
                      <span className="font-mono text-[#9DC2BE] tabular-nums">
                        {isLiveMoment ? `Сейчас · ${item.timeLabel}` : item.timeLabel}
                      </span>
                    </div>

                    <blockquote className="font-serif text-[1.35rem] font-semibold leading-snug tracking-[0.01em] text-[#F7F3E9] group-hover:text-[#FFF8EB]">
                      {item.quote}
                    </blockquote>

                    <p className="mt-2 text-sm leading-relaxed text-[#C2CBD5]">
                      {item.thesis}
                    </p>

                    {isSelected ? (
                      <div className="mt-4 space-y-3 border-t border-[#B69A61]/25 pt-3.5">
                        <p className="text-[13.5px] leading-relaxed text-[#D8DFE7]">
                          {item.analysis}
                        </p>
                        {sourceKind === 'default' && !videoError && (
                          <div className="flex items-center gap-2 text-xs font-medium text-[#B69A61]">
                            <Play className="h-3.5 w-3.5" />
                            <span>Перейти к фрагменту на {item.timeLabel}</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#98A6B3] transition-colors group-hover:text-[#B69A61]">
                        <span>Открыть разбор для школьников</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.aside>
        </div>

        {/* Next Step Callout Banner */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-xl border border-[#B69A61]/40 bg-gradient-to-r from-[#131C2B] via-[#172335] to-[#13202A] p-7 shadow-[0_18px_48px_-24px_rgba(0,0,0,0.6)] sm:p-9"
        >
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#B69A61]">
                Следующий шаг проекта
              </p>
              <h2 className="font-serif text-3xl font-semibold tracking-[0.01em] text-[#F7F3E9]">
                Откройте собственную страницу по мотивам «Грозы»
              </h2>
              <p className="text-sm leading-relaxed text-[#C2CBD5]">
                Перенесите эмоции монолога в творческую мастерскую: придумайте продолжение
                истории Катерины, подберите иллюстрации и сохраните свою книгу.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 shrink-0">
              <button
                type="button"
                onClick={onCreateMiniBookFromStorm}
                className="inline-flex cursor-pointer items-center gap-2.5 rounded-md bg-[#B69A61] px-6 py-3.5 text-sm font-semibold text-[#0B111B] shadow-sm transition-colors duration-150 hover:bg-[#C8AD74] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F3E9] whitespace-nowrap shrink-0"
              >
                <span>Создать свою мини-книгу по мотивам «Грозы» →</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('katerina')}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-white/20 bg-white/5 px-5 py-3.5 text-sm font-medium text-[#EFECE4] transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                <span>Поговорить с Катериной</span>
              </button>
            </div>
          </div>
        </motion.section>
      </div>
    </div>
  );
}
