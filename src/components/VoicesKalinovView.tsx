import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Disc3,
  ExternalLink,
  Headphones,
  Link2,
  Music,
  Music2,
  RotateCcw,
} from 'lucide-react';
import '../styles/voicesKalinov.css';
import {
  isValidSunoUrl,
  resolveSunoEmbedUrl,
  VOICES_KALINOV_SONGS,
  type VoiceCharacterId,
  type VoiceSongItem,
} from '../data/voicesData';
import { MuseumFlourishDivider } from './MuseumDecorations';
import { VoiceLyricsModal } from './voices/VoiceLyricsModal';

const STORAGE_KEY = 'volzhsky_rassvet_voices_suno_links_v1';

function getInitialLinks(): Record<VoiceCharacterId, string> {
  const defaults: Record<VoiceCharacterId, string> = {
    katerina: VOICES_KALINOV_SONGS[0].sunoUrl,
    boris: VOICES_KALINOV_SONGS[1].sunoUrl,
    kabanikha: VOICES_KALINOV_SONGS[2].sunoUrl,
    tikhon: VOICES_KALINOV_SONGS[3].sunoUrl,
    dikoy: VOICES_KALINOV_SONGS[4].sunoUrl,
  };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<Record<VoiceCharacterId, string>>;
    return {
      katerina: typeof parsed.katerina === 'string' ? parsed.katerina : defaults.katerina,
      boris: typeof parsed.boris === 'string' ? parsed.boris : defaults.boris,
      kabanikha: typeof parsed.kabanikha === 'string' ? parsed.kabanikha : defaults.kabanikha,
      tikhon: typeof parsed.tikhon === 'string' ? parsed.tikhon : defaults.tikhon,
      dikoy: typeof parsed.dikoy === 'string' ? parsed.dikoy : defaults.dikoy,
    };
  } catch {
    return defaults;
  }
}

export function VoicesKalinovView() {
  const [songLinks, setSongLinks] = useState<Record<VoiceCharacterId, string>>(getInitialLinks);
  const [selectedSong, setSelectedSong] = useState<VoiceSongItem | null>(null);
  const [editingLinkId, setEditingLinkId] = useState<VoiceCharacterId | null>(null);
  const [listenedIds, setListenedIds] = useState<VoiceCharacterId[]>([]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(songLinks));
    } catch {
      // Ignore storage quota errors
    }
  }, [songLinks]);

  const handleOpenCard = (song: VoiceSongItem) => {
    setSelectedSong(song);
    setListenedIds((prev) => (prev.includes(song.id) ? prev : [...prev, song.id]));
  };

  const handleChangeUrl = (id: VoiceCharacterId, nextUrl: string) => {
    setSongLinks((prev) => ({ ...prev, [id]: nextUrl }));
  };

  const handleResetUrl = (id: VoiceCharacterId) => {
    const fallback = VOICES_KALINOV_SONGS.find((s) => s.id === id)?.sunoUrl ?? '';
    setSongLinks((prev) => ({ ...prev, [id]: fallback }));
  };

  return (
    <div className="voices-museum-canvas min-h-screen text-[#252A26]">
      <div className="mx-auto max-w-[1360px] space-y-12 px-5 py-10 sm:px-6 lg:py-14">
        {/* Top Epigraph + Literary Header */}
        <motion.header
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="relative overflow-hidden rounded-2xl border border-[#C29F53]/45 bg-[#FFFDF7] p-7 shadow-xs sm:p-10"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 56% 65% at 88% 18%, rgba(244, 212, 107, 0.24), transparent 60%), radial-gradient(ellipse 46% 55% at 14% 86%, rgba(169, 189, 160, 0.28), transparent 58%)',
          }}
        >
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="space-y-4">
              {/* Top required inscription */}
              <p className="font-serif text-base italic tracking-wide text-[#873923] sm:text-lg">
                «У каждого героя своя правда. Услышь её».
              </p>

              <div className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-[#294E3B]">
                <span>Музыкальный зал музея «Волжский рассвет»</span>
                <span aria-hidden="true" className="text-[#C29F53]">
                  ·
                </span>
                <span className="text-[#6E5010]">Драма А. Н. Островского «Гроза»</span>
              </div>

              <div className="space-y-2.5">
                <h1 className="font-serif text-4xl font-semibold tracking-tight text-[#252A26] sm:text-5xl">
                  Голоса Калинова
                </h1>
                <p className="max-w-3xl font-serif text-xl italic text-[#1F4E63] sm:text-2xl">
                  Пять героев. Пять судеб. Пять песен, в которых оживает душа каждого персонажа.
                </p>
              </div>

              <MuseumFlourishDivider accentColor="#C29F53" />
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#C29F53]/45 bg-[#FFF8E9] px-4 py-3 text-xs text-[#294E3B] shrink-0">
              <Music2 className="voices-note-float h-4 w-4 text-[#C29F53] shrink-0" />
              <span className="tabular-nums font-medium">
                5 песен Suno AI · открыто {listenedIds.length} из {VOICES_KALINOV_SONGS.length}
              </span>
            </div>
          </div>
        </motion.header>

        {/* 5 Character Musical Cards (3 top + 2 bottom on large screens, 2 on tablet, 1 on phone) */}
        <section
          aria-label="Музыкальные карточки героев драмы Гроза"
          className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-6"
        >
          {VOICES_KALINOV_SONGS.map((song, index) => {
            const colSpanClass = index < 3 ? 'lg:col-span-2' : 'lg:col-span-3';
            const currentUrl = songLinks[song.id]?.trim() || '';
            const hasValidLink = isValidSunoUrl(currentUrl);
            const embedUrl = resolveSunoEmbedUrl(currentUrl);
            const isEditing = editingLinkId === song.id;
            const isModalActiveForThis = selectedSong?.id === song.id;

            return (
              <motion.article
                key={song.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] }}
                className={`voices-song-card flex flex-col overflow-hidden rounded-2xl border bg-gradient-to-b ${song.cardBorder} ${song.cardGradient} ${colSpanClass}`}
              >
                {/* Portrait + Decorative Musical Motif */}
                <div className="p-4 pb-0">
                  <button
                    type="button"
                    onClick={() => handleOpenCard(song)}
                    className="group relative block w-full cursor-pointer text-left"
                    aria-label={`Открыть карточку ${song.characterName} и прочитать душевные слова`}
                  >
                    <div className="portrait-art-frame overflow-hidden rounded-xl p-1.5">
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-[#C29F53]/30 bg-[#F4E8D4]">
                        <img
                          src={song.portraitUrl}
                          alt={`Портрет героя: ${song.characterName}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                        />

                        {/* Subtle floating musical note corner ornament */}
                        <span
                          aria-hidden="true"
                          className={`voices-note-float absolute top-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#C29F53]/55 ${song.noteBadgeBg} backdrop-blur-xs shadow-xs`}
                        >
                          <Music className={`h-4 w-4 ${song.accentText}`} />
                        </span>
                      </div>
                    </div>
                  </button>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between p-6 space-y-5">
                  <div className="space-y-3.5">
                    {/* Metadata line (unboxed, typographic separator) */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2 text-[#5B6059]">
                        <span className={`font-mono font-semibold tabular-nums ${song.accentText}`}>
                          {song.orderNumber}
                        </span>
                        <span aria-hidden="true" className="text-[#C29F53]">
                          ·
                        </span>
                        <span className="font-medium text-[#252A26]">{song.characterName}</span>
                      </div>
                      <span className="italic text-[#5B6059]">{song.musicStyleTag}</span>
                    </div>

                    <div>
                      <h2 className="font-serif text-2xl font-semibold leading-snug text-[#252A26] sm:text-[1.7rem]">
                        {song.songTitle}
                      </h2>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#5B6059]">
                        {song.description}
                      </p>
                    </div>

                    <div className="voices-gold-rule" aria-hidden="true" />

                    {/* First-person heartfelt lyrics */}
                    <blockquote className="font-serif text-[17px] italic leading-relaxed text-[#252A26]">
                      «{song.heartfeltLyrics}»
                    </blockquote>

                    {/* Suno AI Link Field Toggle + Embedded Player (only shown when valid link is present) */}
                    <div className="space-y-3 pt-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-medium text-[#5B6059]">
                          <Disc3 className="h-3.5 w-3.5 text-[#C29F53]" />
                          <span>
                            {hasValidLink && embedUrl
                              ? 'Встроенный плеер Suno AI'
                              : 'Укажите ссылку Suno AI'}
                          </span>
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            setEditingLinkId((prev) => (prev === song.id ? null : song.id))
                          }
                          className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#1F4E63] hover:underline whitespace-nowrap"
                        >
                          <Link2 className="h-3 w-3" />
                          <span>{isEditing ? 'Скрыть поле' : 'Ссылка Suno'}</span>
                        </button>
                      </div>

                      {isEditing && (
                        <div className="space-y-2 rounded-xl border border-[#C29F53]/40 bg-[#FFFDF7] p-3">
                          <div className="flex items-center justify-between gap-2 text-[11px] text-[#5B6059]">
                            <label htmlFor={`suno-link-${song.id}`}>
                              Поле ссылки Suno AI ({song.characterName})
                            </label>
                            {currentUrl !== song.sunoUrl && (
                              <button
                                type="button"
                                onClick={() => handleResetUrl(song.id)}
                                className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#1F4E63] hover:underline"
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span>Восстановить</span>
                              </button>
                            )}
                          </div>
                          <input
                            id={`suno-link-${song.id}`}
                            type="url"
                            value={songLinks[song.id]}
                            onChange={(e) => handleChangeUrl(song.id, e.target.value)}
                            placeholder="https://suno.com/s/..."
                            className="w-full rounded-lg border border-[#C29F53]/40 bg-[#FFF8E9] px-3 py-2 text-xs text-[#252A26] placeholder:text-[#5B6059]/60 focus:border-[#1F4E63] focus:outline-none"
                          />
                        </div>
                      )}

                      {hasValidLink && embedUrl && !isModalActiveForThis && (
                        <div className="overflow-hidden rounded-xl border border-[#C29F53]/35 bg-[#FFFDF7]">
                          <iframe
                            src={embedUrl}
                            title={`Suno AI плеер — ${song.characterName}: ${song.songTitle}`}
                            width="100%"
                            height="152"
                            allow="autoplay; encrypted-media; clipboard-write"
                            loading="lazy"
                            className="block w-full border-0"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleOpenCard(song)}
                      className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-[#FFF8E9] shadow-xs transition-colors whitespace-nowrap ${song.buttonBg} ${song.buttonHoverBg}`}
                    >
                      <Headphones className="h-4 w-4" />
                      <span>Слушать песню</span>
                    </button>

                    {hasValidLink && (
                      <a
                        href={currentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#C29F53]/55 bg-[#FFFDF7] px-4 py-2.5 text-xs font-semibold text-[#252A26] transition-colors hover:border-[#1F4E63] hover:bg-[#A9D8E8]/20 hover:text-[#1F4E63] whitespace-nowrap shrink-0"
                      >
                        <span>Открыть в Suno AI</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </section>

        {/* Bottom Required Inscription */}
        <footer className="pt-2 text-center">
          <div className="mx-auto max-w-2xl space-y-4">
            <div className="voices-gold-rule" aria-hidden="true" />
            <p className="font-serif text-xl italic text-[#294E3B] sm:text-2xl">
              «Иногда песня рассказывает о человеке больше, чем целая книга».
            </p>
            <div className="voices-gold-rule" aria-hidden="true" />
          </div>
        </footer>
      </div>

      {/* Expanded Character Voice Card with Smooth Lyric Reveal */}
      {selectedSong && (
        <VoiceLyricsModal
          song={selectedSong}
          allSongs={VOICES_KALINOV_SONGS}
          customUrl={songLinks[selectedSong.id]}
          onChangeUrl={handleChangeUrl}
          onResetUrl={handleResetUrl}
          onSelectSong={(next) => handleOpenCard(next)}
          onClose={() => setSelectedSong(null)}
        />
      )}
    </div>
  );
}
