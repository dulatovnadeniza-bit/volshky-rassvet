import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Feather,
  Film,
  Gamepad2,
  Music2,
  Pause,
  Play,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  HERO_VOLGA_DAWN_URL,
  INTRO_VOICEOVER_URL,
  MUSEUM_THEATER_VIGNETTE_URL,
  SECTION_ILLUSTRATIONS,
} from '../data/ostrovskyData';
import { OSTROVSKY_PLAYS_LIBRARY } from '../data/playsLibraryData';
import {
  InteractiveMuseumKeepsakes,
  MuseumFlourishDivider,
} from './MuseumDecorations';
import type { AppSection } from './TopBar';
import type { UserProgress } from '../utils/progress';

interface HomeViewProps {
  onNavigate: (section: AppSection) => void;
  progress: UserProgress;
}

export function HomeView({ onNavigate, progress }: HomeViewProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hallsRef = useRef<HTMLElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [heroImageFailed, setHeroImageFailed] = useState(false);
  const [vignetteFailed, setVignetteFailed] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const handleEnded = () => setIsPlaying(false);
    const handleError = () => {
      setIsPlaying(false);
      setAudioError('Не удалось воспроизвести аудиоэпиграф.');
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
        setAudioError('Воспроизведение заблокировано браузером. Попробуйте нажать ещё раз.');
      }
    }
  };

  const completedSpeechCount = Object.keys(progress.speechCompleted).length;

  return (
    <div className="space-y-16 pb-20 lg:space-y-20">
      {/* Sunlit Summer Kalinov Hero */}
      <section className="relative overflow-hidden border-b border-[#C29F53]/35 bg-[#FFF8E9]">
        {/* Soft pastel watercolor ambient washes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 58% 60% at 84% 18%, rgba(169, 216, 232, 0.36), transparent 60%), radial-gradient(ellipse 46% 52% at 14% 22%, rgba(244, 212, 107, 0.25), transparent 58%), radial-gradient(ellipse 42% 45% at 45% 88%, rgba(217, 198, 232, 0.22), transparent 55%)',
          }}
        />

        <div className="relative mx-auto grid max-w-[1360px] grid-cols-1 items-stretch gap-10 px-6 py-12 lg:grid-cols-12 lg:py-16">
          <div className="animate-album-reveal flex flex-col justify-between gap-7 lg:col-span-5">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[#5B6059]">
                <span className="text-[#1F4E63]">Литературный музей</span>
                <span aria-hidden="true" className="text-[#C29F53]">
                  ·
                </span>
                <span>Летний Калинов</span>
                <span aria-hidden="true" className="text-[#C29F53]">
                  ·
                </span>
                <span>1859</span>
              </div>

              <div className="space-y-2.5">
                <h1 className="font-serif text-5xl font-semibold leading-[1.02] tracking-tight text-[#252A26] sm:text-6xl lg:text-[4.15rem]">
                  Волжский рассвет
                </h1>
                <p className="font-serif text-2xl italic text-[#1F4E63] sm:text-[1.65rem]">
                  Откройте мир Островского по-новому
                </p>
              </div>

              <MuseumFlourishDivider accentColor="#C29F53" />

              <p className="editorial-dropcap max-w-[54ch] text-[15.5px] leading-relaxed text-[#252A26] sm:text-base">
                Современный интерактивный литературный музей, вдохновлённый солнечными
                волжскими берегами, драмой «Гроза», живой речью XIX века и русским театром.
                Листайте собрание пьес, беседуйте с героями, исследуйте предметы в объективе
                камеры и создавайте собственную книгу.
              </p>

              {/* Voiceover prologue player */}
              <div className="rounded-xl border border-[#A9D8E8]/70 bg-gradient-to-r from-[#FFFDF7] to-[#A9D8E8]/20 px-5 py-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#1F4E63]">
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Звуковой пролог музея</span>
                    </div>
                    <p className="font-serif text-lg italic text-[#252A26]">
                      «Катерина — это не просто имя из пьесы…»
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={toggleVoiceover}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#1F4E63] bg-[#FFFDF7] px-4 py-2 text-sm font-medium text-[#1F4E63] transition-colors hover:bg-[#1F4E63] hover:text-[#FFF8E9] whitespace-nowrap shrink-0"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-4 w-4" />
                        <span>Пауза</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" />
                        <span>Слушать пролог</span>
                      </>
                    )}
                  </button>
                </div>
                {audioError && (
                  <p className="mt-2 text-xs text-[#873923]">{audioError}</p>
                )}
                <audio ref={audioRef} src={INTRO_VOICEOVER_URL} preload="metadata" />
              </div>
            </div>

            {/* Hero Primary & Secondary Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (hallsRef.current) {
                    hallsRef.current.scrollIntoView({ behavior: 'smooth' });
                  } else {
                    onNavigate('plays');
                  }
                }}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#294E3B] px-6 py-3.5 text-sm font-semibold text-[#FFF8E9] shadow-sm transition-colors hover:bg-[#1F4E63] whitespace-nowrap shrink-0"
              >
                <span>Погрузиться в историю</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('plays')}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#A9BDA0] bg-[#A9BDA0]/28 px-4 py-3 text-sm font-medium text-[#294E3B] transition-colors hover:bg-[#A9BDA0]/45 whitespace-nowrap shrink-0"
              >
                <span>Пьесы Островского</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('heroes')}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#F4D46B] bg-[#F4D46B]/30 px-4 py-3 text-sm font-medium text-[#6E5010] transition-colors hover:bg-[#F4D46B]/50 whitespace-nowrap shrink-0"
              >
                <span>Ожившие герои</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('katerina')}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E99A7D] bg-[#E99A7D]/25 px-4 py-3 text-sm font-medium text-[#873923] transition-colors hover:bg-[#E99A7D]/45 whitespace-nowrap shrink-0"
              >
                <span>Ожившая Катерина</span>
              </button>
            </div>
          </div>

          {/* Large Hero Watercolor Panorama of Summer Kalinov on the Volga */}
          <div className="animate-album-reveal flex flex-col lg:col-span-7">
            <figure className="flex flex-1 flex-col">
              <div className="portrait-art-frame flex flex-1 flex-col rounded-2xl p-3">
                <div className="relative flex-1 overflow-hidden rounded-xl border border-[#C29F53]/30 min-h-[300px] lg:min-h-[480px]">
                  {!heroImageFailed ? (
                    <img
                      src={HERO_VOLGA_DAWN_URL}
                      alt="Художественная иллюстрация летнего города Калинова на высоком берегу Волги"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImageFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#A9D8E8]/40 via-[#FFF8E9] to-[#F4D46B]/30 p-8 text-center">
                      <BookOpen className="mb-3 h-10 w-10 text-[#1F4E63]" />
                      <p className="font-serif text-2xl text-[#252A26]">Волжский рассвет</p>
                      <p className="mt-1 text-sm text-[#5B6059]">
                        Город Калинов на высоком берегу Волги
                      </p>
                    </div>
                  )}
                </div>
              </div>
              <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-xs italic text-[#5B6059]">
                <span>
                  Экспозиция I — Летний Калинов, купеческие дома и волжский простор
                </span>
                <span className="font-mono not-italic text-[#1F4E63] tabular-nums">
                  Волга · 1859 · Акварель
                </span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Interactive Literary & Theatrical Keepsakes */}
      <InteractiveMuseumKeepsakes onNavigate={onNavigate} />

      {/* 4-Column Color-Accented Museum Summary Strip */}
      <section className="mx-auto max-w-[1360px] px-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#A9BDA0]/65 bg-gradient-to-br from-[#FFFDF7] to-[#A9BDA0]/25 p-5 space-y-1">
            <p className="font-mono text-2xl font-semibold text-[#294E3B] tabular-nums">
              {OSTROVSKY_PLAYS_LIBRARY.length} пьес
            </p>
            <p className="text-sm font-semibold text-[#252A26]">Пьесы Островского</p>
            <p className="text-xs leading-relaxed text-[#5B6059]">
              Полная электронная библиотека с историей, героями и сюжетом по действиям.
            </p>
          </div>

          <div className="rounded-xl border border-[#E99A7D]/65 bg-gradient-to-br from-[#FFFDF7] to-[#E99A7D]/25 p-5 space-y-1">
            <p className="font-mono text-2xl font-semibold text-[#873923] tabular-nums">
              5 героев
            </p>
            <p className="text-sm font-semibold text-[#252A26]">Ожившие герои и Катерина</p>
            <p className="text-xs leading-relaxed text-[#5B6059]">
              Говорящие 5-секундные видеопортреты героев «Грозы» и живой диалог с Катериной.
            </p>
          </div>

          <div className="rounded-xl border border-[#A9D8E8]/75 bg-gradient-to-br from-[#FFFDF7] to-[#A9D8E8]/28 p-5 space-y-1">
            <p className="font-mono text-2xl font-semibold text-[#1F4E63] tabular-nums">
              10 образов
            </p>
            <p className="text-sm font-semibold text-[#252A26]">Распознавание объектов</p>
            <p className="text-xs leading-relaxed text-[#5B6059]">
              Живая камера TensorFlow.js, Teachable Machine и музейные зарисовки эпохи.
            </p>
          </div>

          <div className="rounded-xl border border-[#D9C6E8]/75 bg-gradient-to-br from-[#FFFDF7] to-[#D9C6E8]/30 p-5 space-y-1">
            <p className="font-mono text-2xl font-semibold text-[#51366B] tabular-nums">
              {completedSpeechCount} / 6 · {Object.keys(progress.quizAnswers).length} / 10
            </p>
            <p className="text-sm font-semibold text-[#252A26]">Игры и разбор речи</p>
            <p className="text-xs leading-relaxed text-[#5B6059]">
              Филологические задания, речевые загадки и итоговый тест по драматургии.
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Museum Halls — Each Section with Its Own Color Accent */}
      <section ref={hallsRef} className="mx-auto max-w-[1360px] px-6 space-y-8 scroll-mt-24">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#5B6059]">
              Литературный музей · 7 экспозиций
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#252A26] sm:text-4xl">
              Залы цифрового музея «Волжский рассвет»
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#5B6059]">
            У каждого зала — собственная атмосфера летнего Калинова и своя цветовая тема: от
            шалфейной библиотеки до коралловой театральной сцены.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* 1. Пьесы Островского — Шалфейный (#A9BDA0) */}
          <button
            type="button"
            onClick={() => onNavigate('plays')}
            className="album-card album-card-interactive group flex cursor-pointer flex-col overflow-hidden rounded-2xl border-[#A9BDA0]/70 text-left"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#A9BDA0]/40 bg-[#A9BDA0]/20">
              <img
                src={SECTION_ILLUSTRATIONS.plays}
                alt="Акварельная иллюстрация: Пьесы Островского"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between bg-gradient-to-b from-[#FFFDF7] to-[#A9BDA0]/16 p-6 space-y-4">
              <div className="space-y-2">
                <p className="font-mono text-xs font-medium text-[#294E3B]">
                  Зал I · Шалфейная библиотека
                </p>
                <h3 className="font-serif text-2xl font-semibold text-[#252A26] group-hover:text-[#294E3B]">
                  Пьесы Островского
                </h3>
                <p className="text-sm leading-relaxed text-[#5B6059]">
                  Интерактивная библиотека 20 произведений: хронология, разбор по действиям,
                  портреты персонажей и переход к созданию книги.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#294E3B]">
                <span>Открыть библиотеку</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>

          {/* 2. Ожившие герои — Персиково-коралловый (#E99A7D / #F7D9C4) */}
          <button
            type="button"
            onClick={() => onNavigate('heroes')}
            className="album-card album-card-interactive group flex cursor-pointer flex-col overflow-hidden rounded-2xl border-[#E99A7D]/70 text-left"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#E99A7D]/40 bg-[#F7D9C4]/35">
              <img
                src={SECTION_ILLUSTRATIONS.heroes}
                alt="Акварельная галерея героев драмы «Гроза»"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between bg-gradient-to-b from-[#FFFDF7] to-[#F7D9C4]/35 p-6 space-y-4">
              <div className="space-y-2">
                <p className="font-mono text-xs font-medium text-[#873923]">
                  Зал II · Галерея персонажей «Грозы»
                </p>
                <h3 className="font-serif text-2xl font-semibold text-[#252A26] group-hover:text-[#873923]">
                  Ожившие герои
                </h3>
                <p className="text-sm leading-relaxed text-[#5B6059]">
                  Пять главных героев Калинова — Катерина, Кабаниха, Тихон, Борис и Дикой — с
                  живыми 5-секундными видеомонологами знакомства.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#873923]">
                <span>Познакомиться с героями</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>

          {/* 3. Распознавание объектов — Небесно-голубой (#A9D8E8) */}
          <button
            type="button"
            onClick={() => onNavigate('items')}
            className="album-card album-card-interactive group flex cursor-pointer flex-col overflow-hidden rounded-2xl border-[#A9D8E8]/80 text-left"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#A9D8E8]/45 bg-[#A9D8E8]/22">
              <img
                src={SECTION_ILLUSTRATIONS.items}
                alt="Акварельная зарисовка предметов XIX века"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between bg-gradient-to-b from-[#FFFDF7] to-[#A9D8E8]/18 p-6 space-y-4">
              <div className="space-y-2">
                <p className="font-mono text-xs font-medium text-[#1F4E63]">
                  Зал III · Небесный кабинет вещей
                </p>
                <h3 className="font-serif text-2xl font-semibold text-[#252A26] group-hover:text-[#1F4E63]">
                  Распознавание объектов
                </h3>
                <p className="text-sm leading-relaxed text-[#5B6059]">
                  Распознавание физических предметов в реальном времени через камеру
                  (TensorFlow.js / Teachable Machine), фотопоиск и 10 символов «Грозы».
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F4E63]">
                <span>Открыть распознавание</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>

          {/* 4. Личный дневник — Лавандовый (#D9C6E8) */}
          <button
            type="button"
            onClick={() => onNavigate('diary')}
            className="album-card album-card-interactive group flex cursor-pointer flex-col overflow-hidden rounded-2xl border-[#D9C6E8]/80 text-left"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#D9C6E8]/45 bg-[#D9C6E8]/22">
              <img
                src="/src/assets/images/watercolor_diary_hero_1797109643142.jpg"
                alt="Акварель мастерской Личный дневник"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between bg-gradient-to-b from-[#FFFDF7] to-[#D9C6E8]/20 p-6 space-y-4">
              <div className="space-y-2">
                <p className="font-mono text-xs font-medium text-[#51366B]">
                  Зал IV · Лавандовая мастерская
                </p>
                <h3 className="font-serif text-2xl font-semibold text-[#252A26] group-hover:text-[#51366B]">
                  Личный дневник
                </h3>
                <p className="text-sm leading-relaxed text-[#5B6059]">
                  Создайте собственную иллюстрированную книгу по мотивам «Грозы»: макеты
                  страниц, акварельная галерея, ИИ-редактор и экспорт в PDF.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#51366B]">
                <span>Написать свою книгу</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>

          {/* 5. Игры: Разбор речи — Солнечно-жёлтый (#F4D46B) */}
          <button
            type="button"
            onClick={() => onNavigate('speech')}
            className="album-card album-card-interactive group flex cursor-pointer flex-col overflow-hidden rounded-2xl border-[#F4D46B]/75 text-left"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#F4D46B]/45 bg-[#F4D46B]/22">
              <img
                src={SECTION_ILLUSTRATIONS.speech}
                alt="Акварельная зарисовка: перо и рукопись"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between bg-gradient-to-b from-[#FFFDF7] to-[#F4D46B]/18 p-6 space-y-4">
              <div className="space-y-2">
                <p className="font-mono text-xs font-medium text-[#6E5010]">
                  Зал V · Игра в стиле XIX века
                </p>
                <h3 className="font-serif text-2xl font-semibold text-[#252A26] group-hover:text-[#6E5010]">
                  Игры · Разбор речи героя
                </h3>
                <p className="text-sm leading-relaxed text-[#5B6059]">
                  Находите намеренные речевые ошибки и анахронизмы в репликах героев,
                  открывайте подсказки и получайте разбор филолога.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6E5010]">
                <span>Начать игру</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>

          {/* 6. Игры и Тест — Небесно-лавандовый микс */}
          <button
            type="button"
            onClick={() => onNavigate('quiz')}
            className="album-card album-card-interactive group flex cursor-pointer flex-col overflow-hidden rounded-2xl border-[#A9D8E8]/75 text-left"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#A9D8E8]/40 bg-[#D9C6E8]/20">
              <img
                src={SECTION_ILLUSTRATIONS.quiz}
                alt="Акварельная иллюстрация: лавровый венок и карта Волги"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between bg-gradient-to-b from-[#FFFDF7] to-[#D9C6E8]/18 p-6 space-y-4">
              <div className="space-y-2">
                <p className="font-mono text-xs font-medium text-[#1F4E63]">
                  Зал VI · Викторина и достижения
                </p>
                <h3 className="font-serif text-2xl font-semibold text-[#252A26] group-hover:text-[#1F4E63]">
                  Игры · Литературный тест
                </h3>
                <p className="text-sm leading-relaxed text-[#5B6059]">
                  Проверьте знание текста, быта Калинова и творчества Островского в формате
                  интерактивной викторины с дневником прогресса.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F4E63]">
                <span>Пройти тест</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>
        </div>

        {/* Featured Wide Card: Интерактивная Гроза & Трейлер сцены */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <button
            type="button"
            onClick={() => onNavigate('katerina')}
            className="album-card album-card-interactive group flex cursor-pointer flex-col justify-between rounded-2xl border-[#E99A7D]/70 bg-gradient-to-br from-[#FFFDF7] via-[#FFF8E9] to-[#F4D46B]/22 p-7 text-left lg:col-span-7"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#873923]">
                <span className="font-mono font-medium">
                  Зал VII · Интерактивная Гроза · Солнечно-коралловая сцена
                </span>
                <Sparkles className="h-4 w-4 text-[#C29F53]" />
              </div>
              <h3 className="font-serif text-3xl font-semibold text-[#252A26] group-hover:text-[#873923]">
                Интерактивная Гроза — Ожившая Катерина
              </h3>
              <p className="text-sm leading-relaxed text-[#5B6059]">
                Ожившая видеосцена с Катериной: задавайте любые вопросы, слушайте живой женский
                голос Gemini TTS и почувствуйте внутренний мир героини.
              </p>
              <blockquote className="border-y border-[#E99A7D]/40 py-3 font-serif text-lg italic text-[#1F4E63]">
                «Я хочу рассказать вам о своей жизни, чувствах и переживаниях…»
              </blockquote>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#873923]">
              <span>Открыть «Интерактивную Грозу»</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('trailer')}
            className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-[#C29F53]/50 bg-gradient-to-br from-[#101827] via-[#172336] to-[#1D2D3D] p-7 text-left text-[#FFF8E9] shadow-sm transition-transform duration-200 hover:-translate-y-0.5 lg:col-span-5"
          >
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-mono text-xs text-[#F4D46B]">
                <Film className="h-4 w-4" />
                <span>Кинозал музея · 02:13</span>
              </div>
              <h3 className="font-serif text-3xl font-semibold text-[#FFF8E9] group-hover:text-[#F4D46B]">
                Трейлер постановки «Гроза»
              </h3>
              <p className="text-sm leading-relaxed text-[#D0DBE6]">
                Атмосферный трейлер по драме А. Н. Островского: жизнь Калинова, гнёт Кабанихи,
                тайное свидание и роковая гроза.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#F4D46B]">
              <span>Смотреть трейлер</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>
        </div>

        {/* Musical Hall Card: Голоса Калинова */}
        <button
          type="button"
          onClick={() => onNavigate('voices')}
          className="album-card album-card-interactive group flex w-full cursor-pointer flex-col justify-between gap-5 rounded-2xl border-[#C29F53]/65 bg-gradient-to-r from-[#FFFDF7] via-[#FFF8E9] to-[#A9BDA0]/24 p-7 text-left md:flex-row md:items-center"
        >
          <div className="max-w-3xl space-y-2.5">
            <div className="flex items-center gap-2 font-mono text-xs font-medium text-[#294E3B]">
              <Music2 className="h-4 w-4 text-[#C29F53]" />
              <span>Музыкальный зал · 5 песен героев «Грозы» · Suno AI</span>
            </div>
            <h3 className="font-serif text-3xl font-semibold text-[#252A26] group-hover:text-[#294E3B]">
              Голоса Калинова
            </h3>
            <p className="text-sm leading-relaxed text-[#5B6059]">
              Пять героев, пять судеб и пять песен Катерины, Бориса, Кабанихи, Тихона и Дикого
              с душевными словами от первого лица и встроенными плеерами Suno AI.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#294E3B] whitespace-nowrap shrink-0">
            <span>Слушать «Голоса Калинова»</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>
      </section>

      {/* Литературный музей — Theater & Manuscript Editorial Spread */}
      <section className="mx-auto max-w-[1360px] px-6">
        <div className="overflow-hidden rounded-2xl border border-[#C29F53]/45 bg-gradient-to-br from-[#FFFDF7] via-[#FFF8E9] to-[#F9F0DB] p-7 shadow-sm sm:p-10">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#873923]">
                  Литературный музей · Кураторское слово
                </p>
                <h2 className="font-serif text-3xl font-semibold text-[#252A26] sm:text-4xl">
                  Живая история Калинова, театра и рукописей
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#A9BDA0]/55 bg-[#FFFDF7] p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-[#294E3B]">
                    <Feather className="h-4 w-4" />
                    <h3 className="font-serif text-xl font-semibold text-[#252A26]">
                      Точность источников
                    </h3>
                  </div>
                  <p className="text-xs leading-relaxed text-[#5B6059]">
                    Все даты публикаций и премьер 20 пьес Островского выверены, а анализ предметов
                    отличает прямую цитату «Грозы» от исторической ассоциации.
                  </p>
                </div>

                <div className="rounded-xl border border-[#D9C6E8]/65 bg-[#FFFDF7] p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-[#51366B]">
                    <Gamepad2 className="h-4 w-4" />
                    <h3 className="font-serif text-xl font-semibold text-[#252A26]">
                      Учёба через действие
                    </h3>
                  </div>
                  <p className="text-xs leading-relaxed text-[#5B6059]">
                    Диалоги с героями, живая камера TensorFlow.js, речевые игры и авторский
                    дневник превращают чтение классики в личное исследование.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-[#5B6059]">
                <Compass className="h-4 w-4 text-[#1F4E63]" />
                <span>
                  Диалог с Катериной, озвучка, камера и литературные задания готовы к работе.
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="portrait-art-frame rounded-2xl p-2.5">
                <div className="overflow-hidden rounded-xl border border-[#C29F53]/30">
                  {!vignetteFailed ? (
                    <img
                      src={MUSEUM_THEATER_VIGNETTE_URL}
                      alt="Театральный занавес, раскрытая книга, перо и летние цветы музея"
                      referrerPolicy="no-referrer"
                      onError={() => setVignetteFailed(true)}
                      className="aspect-[16/10] w-full object-cover"
                    />
                  ) : (
                    <div className="flex aspect-[16/10] items-center justify-center bg-[#F9F0DB] p-6 text-center font-serif text-xl text-[#252A26]">
                      Литературный музей А. Н. Островского
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
