import { useEffect } from 'react';
import { motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Link2,
  Music2,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  isValidSunoUrl,
  resolveSunoEmbedUrl,
  type VoiceSongItem,
} from '../../data/voicesData';

interface VoiceLyricsModalProps {
  song: VoiceSongItem;
  allSongs: VoiceSongItem[];
  customUrl: string;
  onChangeUrl: (id: VoiceSongItem['id'], nextUrl: string) => void;
  onResetUrl: (id: VoiceSongItem['id']) => void;
  onSelectSong: (song: VoiceSongItem) => void;
  onClose: () => void;
}

export function VoiceLyricsModal({
  song,
  allSongs,
  customUrl,
  onChangeUrl,
  onResetUrl,
  onSelectSong,
  onClose,
}: VoiceLyricsModalProps) {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const activeUrl = customUrl.trim();
  const hasValidLink = isValidSunoUrl(activeUrl);
  const embedUrl = resolveSunoEmbedUrl(activeUrl);

  const currentIdx = allSongs.findIndex((s) => s.id === song.id);
  const prevSong = allSongs[(currentIdx - 1 + allSongs.length) % allSongs.length];
  const nextSong = allSongs[(currentIdx + 1) % allSongs.length];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-modal-title"
      className="voices-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <motion.div
        key={song.id}
        initial={{ opacity: 0, scale: 0.97, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="voices-modal-sheet relative max-h-[92vh] w-full max-w-[960px] overflow-y-auto rounded-2xl p-5 sm:p-8"
      >
        {/* Top Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#C29F53]/35 pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[#5B6059]">
              <span className={song.accentText}>Голос {song.orderNumber}</span>
              <span aria-hidden="true" className="text-[#C29F53]">
                ·
              </span>
              <span>{song.characterRole}</span>
            </div>
            <h2
              id="voice-modal-title"
              className="font-serif text-3xl font-semibold text-[#252A26] sm:text-4xl"
            >
              {song.characterName} — {song.songTitle}
            </h2>
            <p className="text-xs italic text-[#5B6059]">{song.musicStyleTag}</p>
          </div>

          <button
            type="button"
            aria-label="Закрыть карточку песни"
            onClick={onClose}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#C29F53]/45 bg-[#FFFDF7] text-[#252A26] transition-colors hover:border-[#873923] hover:text-[#873923]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Main 2-Column Content */}
        <div className="mt-6 grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
          {/* Left: Portrait + Suno Link Control */}
          <div className="space-y-4 lg:col-span-5">
            <div className="portrait-art-frame overflow-hidden rounded-2xl p-2">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#C29F53]/30 bg-[#F4E8D4]">
                <img
                  src={song.portraitUrl}
                  alt={`Портрет героя: ${song.characterName}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[#5B6059]">{song.description}</p>

            {/* Editable per-character Suno AI link field */}
            <div className="space-y-2 rounded-xl border border-[#C29F53]/35 bg-[#FFFDF7]/90 p-3.5">
              <div className="flex items-center justify-between gap-2 text-xs text-[#5B6059]">
                <label
                  htmlFor={`modal-suno-url-${song.id}`}
                  className="flex items-center gap-1.5 font-medium text-[#252A26]"
                >
                  <Link2 className="h-3.5 w-3.5 text-[#C29F53]" />
                  <span>Ссылка на песню в Suno AI</span>
                </label>
                {activeUrl !== song.sunoUrl && (
                  <button
                    type="button"
                    onClick={() => onResetUrl(song.id)}
                    className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#1F4E63] hover:underline"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Вернуть исходную</span>
                  </button>
                )}
              </div>
              <input
                id={`modal-suno-url-${song.id}`}
                type="url"
                value={customUrl}
                onChange={(e) => onChangeUrl(song.id, e.target.value)}
                placeholder="https://suno.com/s/..."
                className="w-full rounded-lg border border-[#C29F53]/40 bg-[#FFF8E9] px-3 py-2 text-xs text-[#252A26] placeholder:text-[#5B6059]/60 focus:border-[#1F4E63] focus:outline-none"
              />
            </div>
          </div>

          {/* Right: Smoothly Appearing Heartfelt Words + Suno Player */}
          <div className="flex flex-col justify-between gap-5 lg:col-span-7">
            <motion.div
              key={`lyrics-${song.id}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-2xl border border-[#C29F53]/45 bg-[#FFFDF7] p-5 sm:p-6 space-y-3"
            >
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[#6E5010]">
                <Music2 className="h-4 w-4 text-[#C29F53]" />
                <span>Душевные слова героя</span>
              </div>

              <div className="voices-gold-rule" aria-hidden="true" />

              <blockquote className="font-serif text-xl italic leading-relaxed text-[#252A26] sm:text-2xl">
                «{song.heartfeltLyrics}»
              </blockquote>

              <div className="voices-gold-rule" aria-hidden="true" />
            </motion.div>

            {/* Built-in Suno AI Player (only shown when link is valid and supported) */}
            {hasValidLink && embedUrl && (
              <div className="space-y-3 rounded-2xl border border-[#C29F53]/40 bg-[#FFFDF7] p-4">
                <div className="flex items-center justify-between gap-2 text-xs text-[#5B6059]">
                  <span className="font-medium text-[#294E3B]">
                    Встроенный плеер Suno AI
                  </span>
                  <span className="font-mono text-[#1F4E63]">{song.songTitle}</span>
                </div>
                <div className="overflow-hidden rounded-xl border border-[#C29F53]/30 bg-[#FFF8E9]">
                  <iframe
                    src={embedUrl}
                    title={`Плеер Suno AI — ${song.characterName}: ${song.songTitle}`}
                    width="100%"
                    height="152"
                    allow="autoplay; encrypted-media; clipboard-write"
                    loading="lazy"
                    className="block w-full border-0"
                  />
                </div>
              </div>
            )}

            {/* Action Link + Character Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              {hasValidLink ? (
                <a
                  href={activeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-[#FFF8E9] shadow-xs transition-colors whitespace-nowrap ${song.buttonBg} ${song.buttonHoverBg}`}
                >
                  <span>Открыть в Suno AI</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              ) : (
                <p className="text-xs italic text-[#5B6059]">
                  Укажите ссылку Suno AI, чтобы открыть встроенный плеер и переход к треку.
                </p>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectSong(prevSong)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#C29F53]/50 bg-[#FFFDF7] px-3.5 py-2 text-xs font-medium text-[#252A26] transition-colors hover:border-[#1F4E63] hover:text-[#1F4E63]"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>{prevSong.characterName}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSong(nextSong)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#C29F53]/50 bg-[#FFFDF7] px-3.5 py-2 text-xs font-medium text-[#252A26] transition-colors hover:border-[#1F4E63] hover:text-[#1F4E63]"
                >
                  <span>{nextSong.characterName}</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
