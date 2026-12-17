import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AliveHeroItem } from '../../data/heroesData';

interface HeroIntroModalProps {
  hero: AliveHeroItem;
  allHeroes: AliveHeroItem[];
  onSelectHero: (hero: AliveHeroItem) => void;
  onClose: () => void;
}

const CLIP_DURATION_SECONDS = 5;

export function HeroIntroModal({
  hero,
  allHeroes,
  onSelectHero,
  onClose,
}: HeroIntroModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [hasEnded, setHasEnded] = useState(false);
  const [autoplayNotice, setAutoplayNotice] = useState<string | null>(null);

  const stopAndResetVideo = useCallback(() => {
    const vid = videoRef.current;
    if (vid) {
      vid.pause();
      vid.currentTime = 0;
    }
    setIsPlaying(false);
  }, []);

  const startPlaybackFromZero = useCallback(async () => {
    const vid = videoRef.current;
    if (!vid) return;
    setAutoplayNotice(null);
    setHasEnded(false);
    setElapsed(0);
    vid.currentTime = 0;
    vid.muted = isMuted;

    try {
      await vid.play();
      setIsPlaying(true);
    } catch {
      // If unmuted autoplay is restricted, fall back cleanly to muted playback and notify user
      vid.muted = true;
      setIsMuted(true);
      try {
        await vid.play();
        setIsPlaying(true);
        setAutoplayNotice('Звук временно приглушён браузером — нажмите «Включить звук».');
      } catch {
        setIsPlaying(false);
        setAutoplayNotice('Нажмите «Воспроизвести», чтобы запустить видео знакомства.');
      }
    }
  }, [isMuted]);

  // Reset and auto-play whenever selected hero changes
  useEffect(() => {
    let active = true;
    const vid = videoRef.current;
    if (vid) {
      vid.pause();
      vid.currentTime = 0;
      vid.muted = isMuted;
    }
    setHasEnded(false);
    setElapsed(0);
    setAutoplayNotice(null);

    const timer = window.setTimeout(() => {
      if (active) {
        void startPlaybackFromZero();
      }
    }, 40);

    return () => {
      active = false;
      window.clearTimeout(timer);
      if (vid) {
        vid.pause();
        vid.currentTime = 0;
      }
    };
    // Intentionally trigger solely on hero.id change so mute toggle doesn't restart the clip
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hero.id]);

  // Close on Escape and prevent background scroll while modal is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopAndResetVideo();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      stopAndResetVideo();
    };
  }, [onClose, stopAndResetVideo]);

  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid) return;
    const t = vid.currentTime;
    if (t >= CLIP_DURATION_SECONDS) {
      vid.pause();
      vid.currentTime = CLIP_DURATION_SECONDS;
      setElapsed(CLIP_DURATION_SECONDS);
      setIsPlaying(false);
      setHasEnded(true);
    } else {
      setElapsed(t);
    }
  };

  const handleVideoEnded = () => {
    setElapsed(CLIP_DURATION_SECONDS);
    setIsPlaying(false);
    setHasEnded(true);
  };

  const handleTogglePlay = async () => {
    const vid = videoRef.current;
    if (!vid) return;
    setAutoplayNotice(null);

    if (isPlaying) {
      vid.pause();
      setIsPlaying(false);
      return;
    }

    if (hasEnded || vid.currentTime >= CLIP_DURATION_SECONDS - 0.05) {
      await startPlaybackFromZero();
      return;
    }

    try {
      vid.muted = isMuted;
      await vid.play();
      setIsPlaying(true);
    } catch {
      setAutoplayNotice('Не удалось запустить воспроизведение.');
    }
  };

  const handleReplay = () => {
    void startPlaybackFromZero();
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    setAutoplayNotice(null);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
  };

  const currentIdx = allHeroes.findIndex((h) => h.id === hero.id);
  const prevHero = allHeroes[(currentIdx - 1 + allHeroes.length) % allHeroes.length];
  const nextHero = allHeroes[(currentIdx + 1) % allHeroes.length];

  const handleSwitchHero = (target: AliveHeroItem) => {
    stopAndResetVideo();
    onSelectHero(target);
  };

  const progressPercent = Math.min(100, Math.round((elapsed / CLIP_DURATION_SECONDS) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hero-modal-title"
      className="heroes-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          stopAndResetVideo();
          onClose();
        }
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="heroes-modal-sheet relative max-h-[92vh] w-full max-w-[980px] overflow-y-auto rounded-2xl p-5 sm:p-7"
      >
        {/* Top Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#C29F53]/35 pb-4">
          <div className="space-y-1">
            <p className={`text-xs font-medium uppercase tracking-[0.16em] ${hero.accentInk}`}>
              Знакомство с героем · 5 секунд
            </p>
            <h2
              id="hero-modal-title"
              className="font-serif text-2xl font-semibold text-[#252A26] sm:text-3xl"
            >
              {hero.name}
            </h2>
            <p className="text-xs text-[#5B6059]">{hero.role}</p>
          </div>

          <button
            type="button"
            aria-label="Закрыть окно знакомства"
            onClick={() => {
              stopAndResetVideo();
              onClose();
            }}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#C29F53]/45 bg-[#FFFDF7] text-[#252A26] transition-colors hover:border-[#873923] hover:text-[#873923]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Main 2-Column Content: Large Real Video Portrait + Intro Speech & Controls */}
        <div className="mt-6 grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
          {/* Left: Large 5-Second Real Lip-Synced Video Portrait */}
          <div className="space-y-3 lg:col-span-7">
            <div className="heroes-video-frame rounded-2xl p-2.5 sm:p-3">
              <div className="heroes-video-surface relative aspect-video w-full overflow-hidden rounded-xl border border-[#C29F53]/35">
                <video
                  ref={videoRef}
                  key={hero.videoUrl}
                  src={hero.videoUrl}
                  poster={hero.portraitUrl}
                  playsInline
                  preload="auto"
                  muted={isMuted}
                  onTimeUpdate={handleTimeUpdate}
                  onEnded={handleVideoEnded}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {/* 5-second Timeline Progress Bar */}
            <div className="space-y-1.5 px-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E9DEC7]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#A9D8E8] via-[#C29F53] to-[#E99A7D] transition-all duration-100"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-[#5B6059] tabular-nums">
                <span>
                  {isPlaying
                    ? 'Герой говорит…'
                    : hasEnded
                      ? 'Знакомство завершено'
                      : 'Пауза'}
                </span>
                <span className="font-mono text-[#1F4E63]">
                  {elapsed.toFixed(1)} / {CLIP_DURATION_SECONDS}.0 сек
                </span>
              </div>
            </div>

            {/* Required Playback Controls */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => void handleTogglePlay()}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#294E3B] px-4 py-2.5 text-xs font-semibold text-[#FFF8E9] transition-colors hover:bg-[#1F4E63] whitespace-nowrap shrink-0"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-4 w-4" />
                    <span>Пауза</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    <span>Воспроизвести</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#C29F53]/55 bg-[#FFFDF7] px-4 py-2.5 text-xs font-medium text-[#252A26] transition-colors hover:border-[#1F4E63] hover:bg-[#A9D8E8]/25 hover:text-[#1F4E63] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Повторить</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                aria-pressed={isMuted}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isMuted
                    ? 'border-[#E99A7D] bg-[#F7D9C4]/50 text-[#873923]'
                    : 'border-[#A9D8E8]/80 bg-[#A9D8E8]/20 text-[#1F4E63] hover:bg-[#A9D8E8]/35'
                }`}
              >
                {isMuted ? (
                  <>
                    <VolumeX className="h-4 w-4" />
                    <span>Включить звук</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4" />
                    <span>Отключить звук</span>
                  </>
                )}
              </button>
            </div>

            {autoplayNotice && (
              <p className="text-xs italic text-[#873923]">{autoplayNotice}</p>
            )}
          </div>

          {/* Right: Short Speech Quote, Character Info & Emotions */}
          <div className="flex flex-col justify-between gap-5 lg:col-span-5">
            <div className="space-y-4">
              <div className="rounded-xl border border-[#C29F53]/40 bg-[#FFFDF7] p-5 space-y-2">
                <p className="text-xs font-medium uppercase tracking-wider text-[#5B6059]">
                  Реплика знакомства
                </p>
                <blockquote className="font-serif text-xl italic leading-relaxed text-[#252A26]">
                  «{hero.introSpeech}»
                </blockquote>
              </div>

              <div className="rounded-xl border border-[#A9BDA0]/55 bg-[#A9BDA0]/14 p-5 space-y-2.5">
                <p className="text-xs font-medium uppercase tracking-wider text-[#294E3B]">
                  Характер и мимика героя
                </p>
                <ul className="space-y-1.5 text-sm text-[#252A26]">
                  {hero.emotions.map((trait) => (
                    <li key={trait} className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#C29F53]"
                      />
                      <span>{trait}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="text-sm leading-relaxed text-[#5B6059]">{hero.description}</p>
            </div>

            {/* Character Switcher inside Modal */}
            <div className="flex items-center justify-between gap-3 border-t border-[#C29F53]/30 pt-4">
              <button
                type="button"
                onClick={() => handleSwitchHero(prevHero)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#C29F53]/50 bg-[#FFFDF7] px-3.5 py-2 text-xs font-medium text-[#252A26] transition-colors hover:border-[#1F4E63] hover:text-[#1F4E63]"
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="truncate max-w-[120px]">{prevHero.shortTitle}</span>
              </button>

              <button
                type="button"
                onClick={() => handleSwitchHero(nextHero)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#C29F53]/50 bg-[#FFFDF7] px-3.5 py-2 text-xs font-medium text-[#252A26] transition-colors hover:border-[#1F4E63] hover:text-[#1F4E63]"
              >
                <span className="truncate max-w-[120px]">{nextHero.shortTitle}</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
