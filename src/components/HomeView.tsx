import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Pause,
  Play,
  SkipForward,
  Video,
  Volume2,
} from 'lucide-react';
import { INTRO_VOICEOVER_URL, MUSEUM_THEATER_VIGNETTE_URL } from '../data/ostrovskyData';
import { AstrolabeMotifSvg } from './MuseumDecorations';
import type { AppSection } from './TopBar';
import type { UserProgress } from '../utils/progress';

interface HomeViewProps {
  onNavigate: (section: AppSection) => void;
  progress: UserProgress;
}

const WAVEFORM_BARS = [
  16, 28, 20, 42, 32, 54, 72, 46, 86, 60, 96, 68, 84, 52, 70, 38, 56, 26, 40, 22, 30, 14,
];

export function HomeView({ onNavigate, progress }: HomeViewProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const handleEnded = () => setIsPlaying(false);
    const handleError = () => {
      setIsPlaying(false);
      setAudioError('Не удалось воспроизвести аудиопролог.');
    };
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);
    return () => {
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
    };
  }, []);

  const toggleVoiceover = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setAudioError(null);
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setAudioError('Нажмите ещё раз, чтобы разрешить воспроизведение звука.');
      }
    }
  };

  const answeredQuizCount = Object.keys(progress.quizAnswers).length;

  return (
    <div className="flex-1 bg-[#1A0B12] text-[#F6EAEF] pb-12">
      {/* FULL-BLEED DARK ROSE COLLAGE HERO */}
      <section className="relative overflow-hidden border-b border-[#D4A5B5]/30 bg-[#230E18]">
        {/* Background Stormy Volga Panorama */}
        <div className="relative min-h-[340px] sm:min-h-[390px] lg:min-h-[430px] grid grid-cols-1 lg:grid-cols-12">
          {/* Left Storm & Title Stage */}
          <div className="relative lg:col-span-7 flex flex-col justify-center overflow-hidden px-6 py-10 sm:px-10 lg:py-12">
            <img
              src="/src/assets/images/hero_volga_dawn_1797105774362.jpg"
              alt="Грозовое небо над Волгой"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
              style={{ filter: 'hue-rotate(298deg) saturate(0.95) brightness(0.75) contrast(1.12)' }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 68% 65% at 56% 42%, rgba(164, 78, 110, 0.34), transparent 65%), linear-gradient(125deg, rgba(26, 11, 18, 0.86) 0%, rgba(46, 18, 31, 0.58) 55%, rgba(26, 11, 18, 0.78) 100%)',
              }}
            />

            {/* Archival Astrolabe Drafting Motifs */}
            <AstrolabeMotifSvg className="pointer-events-none absolute -top-6 -left-6 h-36 w-36 text-[#E5C3CE]/30" />
            <AstrolabeMotifSvg className="pointer-events-none absolute -bottom-8 left-10 h-32 w-32 text-[#D4A5B5]/25" />

            {/* Subtle Rose-Silver Lightning Flash */}
            <svg
              viewBox="0 0 180 280"
              aria-hidden="true"
              className="pointer-events-none absolute right-[12%] top-0 h-full w-40 text-[#F6EAEF]/70 drop-shadow-[0_0_14px_rgba(229,188,201,0.55)]"
              fill="none"
            >
              <path
                d="M112 0L84 96H110L74 196L98 196L62 276"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M95 62L66 105M90 142L122 174"
                stroke="currentColor"
                strokeWidth="1"
                opacity="0.55"
              />
            </svg>

            {/* Title Typography */}
            <div className="relative z-10 max-w-xl space-y-3">
              <p className="text-xs sm:text-sm font-medium uppercase tracking-[0.28em] text-[#E5C3CE]">
                А. Н. Островский
              </p>
              <h1 className="font-serif text-6xl sm:text-7xl lg:text-[5.5rem] font-bold leading-[0.94] tracking-[0.03em] text-transparent bg-clip-text bg-gradient-to-b from-[#FFF5F8] via-[#E9C9D5] to-[#B77B91] drop-shadow-[0_8px_24px_rgba(12,4,8,0.85)]">
                ГРОЗА
              </h1>

              {/* Audio Prologue Bar */}
              <div className="pt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={toggleVoiceover}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D4A5B5]/55 bg-[#2F1320]/90 px-4 py-2 text-xs sm:text-sm font-medium text-[#F6EAEF] shadow-sm transition-colors hover:bg-[#8B3F59]"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-4 w-4 text-[#E5C3CE]" />
                      <span>Пауза пролога</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 text-[#E5C3CE]" />
                      <span>Слушать пролог</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('plays')}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#8B3F59] px-4 py-2 text-xs sm:text-sm font-medium text-[#F6EAEF] shadow-sm transition-colors hover:bg-[#9E4B67]"
                >
                  <Volume2 className="h-4 w-4 opacity-85" />
                  <span>Пьеса Островского</span>
                </button>
                <audio ref={audioRef} src={INTRO_VOICEOVER_URL} preload="metadata" />
              </div>
              {audioError && <p className="text-xs text-[#F0B8C7]">{audioError}</p>}
            </div>
          </div>

          {/* Right Collage Ensemble (Woodgrain Chamber + Torn-Paper Seam + 5 Heroes) */}
          <div className="relative lg:col-span-5 min-h-[250px] lg:min-h-full overflow-hidden bg-[#2D131E] dark-rose-woodgrain">
            {/* Torn-paper diagonal edge highlight separating storm & chamber */}
            <svg
              viewBox="0 0 60 400"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 bottom-0 z-20 hidden h-full w-8 lg:block"
            >
              <polygon
                points="0,0 24,0 14,35 28,72 12,115 26,158 15,205 29,246 13,292 25,336 16,374 26,400 0,400"
                fill="#220E17"
                opacity="0.72"
              />
              <polyline
                points="24,0 14,35 28,72 12,115 26,158 15,205 29,246 13,292 25,336 16,374 26,400"
                fill="none"
                stroke="#E5C3CE"
                strokeWidth="2.5"
                strokeOpacity="0.65"
              />
            </svg>

            {/* Warm rustic chamber tone */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(135deg, rgba(55, 22, 36, 0.72) 0%, rgba(36, 14, 24, 0.92) 100%)',
              }}
            />

            {/* 5 Key Character Portraits Ensemble */}
            <div className="relative z-10 grid h-full grid-cols-5 items-end gap-1.5 px-2.5 pt-6 sm:px-4">
              {[
                {
                  name: 'Катерина',
                  src: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.24_8df3063d.jpeg',
                  target: 'katerina' as AppSection,
                  heightClass: 'h-[88%]',
                  title: 'Эфир Катерины прямой эфир',
                },
                {
                  name: 'Борис',
                  src: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10__1__6dc665c3.jpeg',
                  target: 'heroes' as AppSection,
                  heightClass: 'h-[94%]',
                  title: 'Ожившие герои персонажи грозы',
                },
                {
                  name: 'Кабаниха',
                  src: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10_3dd91fbf.jpeg',
                  target: 'heroes' as AppSection,
                  heightClass: 'h-[84%]',
                  title: 'Ожившие герои персонажи грозы',
                },
                {
                  name: 'Тихон',
                  src: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.11_a211fe1d.jpeg',
                  target: 'heroes' as AppSection,
                  heightClass: 'h-[86%]',
                  title: 'Ожившие герои персонажи грозы',
                },
                {
                  name: 'Дикой',
                  src: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10__2__b198c453.jpeg',
                  target: 'heroes' as AppSection,
                  heightClass: 'h-[90%]',
                  title: 'Ожившие герои персонажи грозы',
                },
              ].map((hero) => (
                <button
                  key={hero.name}
                  type="button"
                  onClick={() => onNavigate(hero.target)}
                  title={hero.title}
                  className={`group relative ${hero.heightClass} cursor-pointer overflow-hidden rounded-t-xl border border-[#D4A5B5]/40 bg-[#1F0C15] shadow-lg transition-transform hover:-translate-y-1`}
                >
                  <img
                    src={hero.src}
                    alt={hero.name}
                    className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-16 items-end justify-center bg-gradient-to-t from-[#16080E]/95 via-[#1A0B12]/65 to-transparent pb-2 px-1">
                    <span className="truncate font-serif text-[10px] sm:text-[11px] font-medium tracking-wide text-[#F6EAEF] drop-shadow-sm">
                      {hero.name}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* MULTI-PAGE DESIGN BOARD GRID */}
      <div className="mx-auto max-w-[1380px] space-y-5 px-4 pt-6 sm:px-6">
        {/* ROW 1 — 4 Feature Section Panels */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* Card 2: Пьеса Островского */}
          <button
            type="button"
            onClick={() => onNavigate('plays')}
            className="album-card album-card-interactive group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl p-4 text-left"
          >
            <AstrolabeMotifSvg className="pointer-events-none absolute -top-5 -right-5 h-24 w-24 text-[#D4A5B5]/25" />
            <h2 className="relative z-10 font-serif text-xl font-semibold text-[#F6EAEF] group-hover:text-[#E5C3CE]">
              Пьеса Островского
            </h2>
            <div className="relative mt-3 grid grid-cols-12 gap-2 items-stretch">
              <div className="col-span-7 overflow-hidden rounded-lg border border-[#D4A5B5]/30 bg-[#1B0B12]">
                <img
                  src="/src/assets/images/portrait_ostrovsky_1797110642986.jpg"
                  alt="А. Н. Островский в кабинете"
                  className="h-32 w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  style={{ filter: 'sepia(0.22) hue-rotate(306deg) saturate(0.88)' }}
                />
              </div>
              <div className="col-span-5 flex flex-col justify-between rounded-lg border border-[#D4A5B5]/35 bg-gradient-to-br from-[#F2DCE4] to-[#D4A5B5] p-2.5 text-[#2C131E] shadow-inner">
                <div className="space-y-1">
                  <div className="h-1 w-3/4 rounded bg-[#5C243A]/55" />
                  <div className="h-1 w-full rounded bg-[#5C243A]/35" />
                  <div className="h-1 w-5/6 rounded bg-[#5C243A]/35" />
                  <div className="h-1 w-2/3 rounded bg-[#5C243A]/35" />
                </div>
                <div className="space-y-1 pt-2 border-t border-[#5C243A]/25">
                  <div className="h-1 w-4/5 rounded bg-[#5C243A]/45" />
                  <div className="h-1 w-3/5 rounded bg-[#5C243A]/30" />
                </div>
              </div>
            </div>
          </button>

          {/* Card 3: Ожившие герои персонажи грозы */}
          <button
            type="button"
            onClick={() => onNavigate('heroes')}
            className="album-card album-card-interactive group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl p-4 text-left"
          >
            <div className="relative z-10">
              <h2 className="font-serif text-xl font-semibold text-[#F6EAEF] group-hover:text-[#E5C3CE]">
                Ожившие герои
              </h2>
              <p className="text-xs text-[#CFAAB6]">персонажи грозы</p>
            </div>
            <div className="relative mt-3 grid grid-cols-5 gap-1 overflow-hidden rounded-lg border border-[#D4A5B5]/35 bg-[#1B0B12] p-1">
              {[
                {
                  src: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.24_8df3063d.jpeg',
                  alt: 'Катерина',
                },
                {
                  src: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10_3dd91fbf.jpeg',
                  alt: 'Кабаниха',
                },
                {
                  src: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10__2__b198c453.jpeg',
                  alt: 'Дикой',
                },
                {
                  src: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.11_a211fe1d.jpeg',
                  alt: 'Тихон',
                },
                {
                  src: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10__1__6dc665c3.jpeg',
                  alt: 'Борис',
                },
              ].map((hero) => (
                <div key={hero.alt} className="relative aspect-[3/4] overflow-hidden rounded-sm">
                  <img
                    src={hero.src}
                    alt={hero.alt}
                    className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#16080E]/90 via-[#1A0B12]/55 to-transparent px-0.5 py-1 text-center">
                    <span className="block truncate text-[9px] font-medium text-[#F6EAEF]">
                      {hero.alt}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </button>

          {/* Card 4: Голоса Калины и песни героев */}
          <button
            type="button"
            onClick={() => onNavigate('voices')}
            className="album-card album-card-interactive group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl p-4 text-left"
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-serif text-xl font-semibold leading-tight text-[#F6EAEF] group-hover:text-[#E5C3CE]">
                Голоса Калины
                <span className="block text-sm font-normal text-[#CFAAB6]">
                  и песни героев
                </span>
              </h2>
              <div className="h-12 w-20 shrink-0 overflow-hidden rounded-md border border-[#D4A5B5]/35 bg-[#1B0B12]">
                <img
                  src="/src/assets/images/watercolor_heroes_album_1797109088513.jpg"
                  alt="Голоса героев"
                  className="h-full w-full object-cover opacity-85"
                  style={{ filter: 'hue-rotate(300deg) saturate(0.8)' }}
                />
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-[#D4A5B5]/25 bg-[#1B0B12]/70 px-3 py-4">
              {/* Crisp Dark-Rose Audio Waveform */}
              <div className="flex flex-1 items-center justify-center gap-[3px] h-16" aria-hidden="true">
                {WAVEFORM_BARS.map((heightPct, idx) => (
                  <span
                    key={idx}
                    className="w-1 rounded-full bg-gradient-to-t from-[#9E4B67] via-[#E5C3CE] to-[#F6EAEF] transition-all duration-300 group-hover:brightness-110"
                    style={{ height: `${heightPct}%` }}
                  />
                ))}
              </div>
              <div className="flex -space-x-2 shrink-0">
                {[
                  {
                    src: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.24_8df3063d.jpeg',
                    alt: 'Катерина',
                  },
                  {
                    src: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10__1__6dc665c3.jpeg',
                    alt: 'Борис',
                  },
                  {
                    src: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10_3dd91fbf.jpeg',
                    alt: 'Кабаниха',
                  },
                  {
                    src: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.11_a211fe1d.jpeg',
                    alt: 'Тихон',
                  },
                  {
                    src: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10__2__b198c453.jpeg',
                    alt: 'Дикой',
                  },
                ].map((hero) => (
                  <img
                    key={hero.alt}
                    src={hero.src}
                    alt={hero.alt}
                    className="h-9 w-9 rounded-full border border-[#D4A5B5]/60 object-cover object-top shadow-xs"
                  />
                ))}
              </div>
            </div>
          </button>

          {/* Card 5: Эфир Катерины прямой эфир */}
          <button
            type="button"
            onClick={() => onNavigate('katerina')}
            className="album-card album-card-interactive group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl p-4 text-left"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#F6EAEF] group-hover:text-[#E5C3CE]">
                  Эфир Катерины
                </h2>
                <p className="text-xs text-[#CFAAB6]">прямой эфир</p>
              </div>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#D4A5B5]/40 bg-[#3B1827] text-[#F6EAEF]">
                <Video className="h-4 w-4" />
              </span>
            </div>

            <div className="mt-3 overflow-hidden rounded-lg border border-[#D4A5B5]/35 bg-[#1B0B12]">
              <div className="relative h-28 overflow-hidden">
                <img
                  src="/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.24_8df3063d.jpeg"
                  alt="Катерина в прямом эфире"
                  className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="flex items-center gap-2 border-t border-[#D4A5B5]/25 bg-[#26101A] px-2.5 py-2 text-[#E5C3CE]">
                <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
                <SkipForward className="h-3.5 w-3.5 shrink-0" />
                <Volume2 className="h-3.5 w-3.5 shrink-0" />
                <div className="h-1 flex-1 rounded-full bg-[#4B2133]">
                  <div className="h-full w-2/5 rounded-full bg-[#E5C3CE]" />
                </div>
              </div>
            </div>
          </button>
        </div>

        {/* ROW 2 — 6 Compact Section Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {/* Card 6: Распознавание объектов */}
          <button
            type="button"
            onClick={() => onNavigate('items')}
            className="album-card album-card-interactive group flex cursor-pointer flex-col justify-between rounded-xl p-4 text-left"
          >
            <h2 className="font-serif text-lg font-semibold leading-snug text-[#F6EAEF] group-hover:text-[#E5C3CE]">
              Распознавание объектов
            </h2>
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              {/* 6 Victorian/Kalinov symbol tiles */}
              {[
                // Rosary beads
                <svg key="beads" viewBox="0 0 36 36" className="h-8 w-8 text-[#E5C3CE]" fill="none">
                  <circle cx="18" cy="14" r="8" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 2.5" />
                  <path d="M18 22V28M15 26H21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>,
                // Lace shawl
                <svg key="shawl" viewBox="0 0 36 36" className="h-8 w-8 text-[#F6EAEF]" fill="none">
                  <path d="M7 11H29L18 27L7 11Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                  <path d="M12 15H24M15 19H21" stroke="currentColor" strokeWidth="1" opacity="0.65" />
                </svg>,
                // Walking cane
                <svg key="cane" viewBox="0 0 36 36" className="h-8 w-8 text-[#D4A5B5]" fill="none">
                  <path d="M22 10C22 7 18 7 18 10V29" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>,
                // Key / Lock casket
                <svg key="casket" viewBox="0 0 36 36" className="h-8 w-8 text-[#CFAAB6]" fill="none">
                  <rect x="8" y="13" width="20" height="13" rx="2" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M8 18H28M18 16V21" stroke="currentColor" strokeWidth="1.3" />
                </svg>,
                // Oil lantern
                <svg key="lantern" viewBox="0 0 36 36" className="h-8 w-8 text-[#E5C3CE]" fill="none">
                  <rect x="13" y="13" width="10" height="13" rx="2" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M15 13C15 10 21 10 21 13M11 26H25" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                  <circle cx="18" cy="19.5" r="2" fill="currentColor" />
                </svg>,
                // Pocket sundial / compass
                <svg key="sundial" viewBox="0 0 36 36" className="h-8 w-8 text-[#F6EAEF]" fill="none">
                  <circle cx="18" cy="19" r="8" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M18 9V11M18 19L22 15" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>,
              ].map((iconEl, i) => (
                <div
                  key={i}
                  className="flex aspect-square items-center justify-center rounded-md border border-[#D4A5B5]/25 bg-[#230E18]"
                >
                  {iconEl}
                </div>
              ))}
            </div>
          </button>

          {/* Card 7: Личный дневник */}
          <button
            type="button"
            onClick={() => onNavigate('diary')}
            className="album-card album-card-interactive group flex cursor-pointer flex-col justify-between rounded-xl p-4 text-left"
          >
            <h2 className="font-serif text-lg font-semibold leading-snug text-[#F6EAEF] group-hover:text-[#E5C3CE]">
              Личный дневник
            </h2>
            <div className="relative mt-3 overflow-hidden rounded-lg border border-[#D4A5B5]/35 bg-[#26101A]">
              <img
                src="/src/assets/images/watercolor_diary_hero_1797109643142.jpg"
                alt="Раскрытый дневник"
                className="h-32 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                style={{ filter: 'sepia(0.28) hue-rotate(306deg) saturate(0.85) brightness(0.9)' }}
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1A0B12]/70 via-transparent to-transparent" />
            </div>
          </button>

          {/* Card 8: Игры и разбор речи героя */}
          <button
            type="button"
            onClick={() => onNavigate('speech')}
            className="album-card album-card-interactive group flex cursor-pointer flex-col justify-between rounded-xl p-4 text-left"
          >
            <h2 className="font-serif text-lg font-semibold leading-snug text-[#F6EAEF] group-hover:text-[#E5C3CE]">
              Игры и разбор речи героя
            </h2>
            <div className="mt-3 space-y-2">
              <div className="rounded-lg rounded-bl-none border border-[#D4A5B5]/30 bg-[#3C1B2A] px-3 py-2 text-xs text-[#F6EAEF]">
                Катерине, Борису?
              </div>
              <div className="rounded-lg rounded-br-none border border-[#D4A5B5]/30 bg-[#4E2436] px-3 py-2 text-xs text-[#F6EAEF]">
                Кабанихе и другим героям!
              </div>
              <div className="flex items-center justify-end rounded-lg border border-[#D4A5B5]/30 bg-[#27101A] px-3 py-1.5 text-[#E5C3CE]">
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
          </button>

          {/* Card 9: Трейлер постановка Гроза */}
          <button
            type="button"
            onClick={() => onNavigate('trailer')}
            className="album-card album-card-interactive group flex cursor-pointer flex-col justify-between rounded-xl p-4 text-left"
          >
            <div>
              <h2 className="font-serif text-lg font-semibold leading-snug text-[#F6EAEF] group-hover:text-[#E5C3CE]">
                Трейлер
              </h2>
              <p className="text-xs text-[#CFAAB6]">постановка Гроза</p>
            </div>
            <div className="relative mt-3 overflow-hidden rounded-lg border border-[#D4A5B5]/35 bg-[#190910]">
              <img
                src={MUSEUM_THEATER_VIGNETTE_URL}
                alt="Трейлер постановки Гроза"
                className="h-32 w-full object-cover opacity-70 transition-transform duration-300 group-hover:scale-105"
                style={{ filter: 'sepia(0.25) hue-rotate(305deg) saturate(0.85) brightness(0.75)' }}
              />
              <div className="absolute inset-0 flex items-center justify-center bg-[#1A0B12]/35">
                <span className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#E5C3CE] bg-[#2C131E]/85 text-[#F6EAEF] shadow-md transition-transform group-hover:scale-110">
                  <Play className="h-5 w-5 fill-current ml-0.5" />
                </span>
              </div>
            </div>
          </button>

          {/* Card 10: Игры и тест */}
          <button
            type="button"
            onClick={() => onNavigate('quiz')}
            className="album-card album-card-interactive group relative flex cursor-pointer flex-col justify-between rounded-xl p-4 text-left"
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-serif text-lg font-semibold leading-snug text-[#F6EAEF] group-hover:text-[#E5C3CE]">
                Игры и тест
              </h2>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E5C3CE]/65 bg-gradient-to-br from-[#9E4B67] to-[#5C243A] font-mono text-xs font-bold text-[#F6EAEF] shadow-sm">
                {answeredQuizCount}
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {[true, false, false, false].map((checked, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 rounded-md border border-[#D4A5B5]/25 bg-[#230E18] px-2.5 py-1.5"
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
                      checked
                        ? 'border-[#E5C3CE] bg-[#8B3F59] text-[#F6EAEF]'
                        : 'border-[#D4A5B5]/45'
                    }`}
                  >
                    {checked && <Check className="h-3 w-3" />}
                  </span>
                  <div className="h-1.5 flex-1 rounded-full bg-[#4B2133]" />
                </div>
              ))}
            </div>
          </button>

          {/* Card 11: Словарная сокровищница */}
          <button
            type="button"
            onClick={() => onNavigate('treasury')}
            className="album-card album-card-interactive group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl p-4 text-left"
          >
            <AstrolabeMotifSvg className="pointer-events-none absolute -top-4 -right-4 h-20 w-20 text-[#D4A5B5]/25" />
            <h2 className="relative z-10 font-serif text-lg font-semibold leading-snug text-[#F6EAEF] group-hover:text-[#E5C3CE]">
              Словарная сокровищница
            </h2>
            <div className="relative mt-3 flex h-32 items-center justify-center overflow-hidden rounded-lg border border-[#D4A5B5]/35 bg-[#230E18] p-2">
              <div className="grid h-full w-full grid-cols-2 gap-1 rounded-md border border-[#D4A5B5]/45 bg-gradient-to-br from-[#F3DEE6] via-[#E5C3CE] to-[#D19EB0] p-2 text-[#2C131E] shadow-inner transition-transform duration-300 group-hover:scale-[1.03]">
                <div className="space-y-1.5 border-r border-[#5C243A]/25 pr-1.5">
                  <div className="h-1.5 w-3/4 rounded bg-[#5C243A]/65" />
                  <div className="h-1 w-full rounded bg-[#5C243A]/35" />
                  <div className="h-1 w-5/6 rounded bg-[#5C243A]/35" />
                  <div className="h-1 w-full rounded bg-[#5C243A]/35" />
                  <div className="h-1 w-2/3 rounded bg-[#5C243A]/35" />
                </div>
                <div className="space-y-1.5 pl-1.5">
                  <div className="h-1.5 w-4/5 rounded bg-[#5C243A]/65" />
                  <div className="h-1 w-full rounded bg-[#5C243A]/35" />
                  <div className="h-1 w-3/4 rounded bg-[#5C243A]/35" />
                  <div className="h-1 w-full rounded bg-[#5C243A]/35" />
                  <div className="h-1 w-1/2 rounded bg-[#5C243A]/35" />
                </div>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
