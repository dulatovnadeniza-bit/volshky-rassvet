import { useState } from 'react';
import { motion } from 'motion/react';
import { Film, Play } from 'lucide-react';
import '../styles/heroesGallery.css';
import { ALIVE_HEROES_LIST, type AliveHeroItem } from '../data/heroesData';
import { MuseumFlourishDivider } from './MuseumDecorations';
import { HeroIntroModal } from './heroes/HeroIntroModal';

interface HeroesGalleryViewProps {
  onCharacterChatted?: (characterId: string) => void;
}

export function HeroesGalleryView({ onCharacterChatted }: HeroesGalleryViewProps) {
  const [selectedHero, setSelectedHero] = useState<AliveHeroItem | null>(null);
  const [metHeroes, setMetHeroes] = useState<string[]>([]);

  const handleOpenHero = (hero: AliveHeroItem) => {
    setSelectedHero(hero);
    setMetHeroes((prev) => (prev.includes(hero.id) ? prev : [...prev, hero.id]));
    onCharacterChatted?.(hero.id);
  };

  return (
    <div className="heroes-museum-canvas min-h-screen text-[#F6EAEF]">
      <div className="mx-auto max-w-[1360px] px-5 py-10 sm:px-6 lg:py-14 space-y-12">
        {/* Museum Header Banner */}
        <motion.header
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-2xl border border-[#D4A5B5]/35 bg-[#28111B] p-7 sm:p-10 shadow-md"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 55% 65% at 88% 20%, rgba(139, 63, 89, 0.28), transparent 62%), radial-gradient(ellipse 48% 55% at 14% 85%, rgba(212, 165, 181, 0.14), transparent 58%)',
          }}
        >
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-[#E5C3CE]">
                <span>Литературный музей-галерея</span>
                <span aria-hidden="true" className="text-[#D4A5B5]">
                  ·
                </span>
                <span className="text-[#CFAAB6]">Пьеса А. Н. Островского «Гроза»</span>
              </div>

              <div className="space-y-2">
                <h1 className="font-serif text-4xl font-semibold tracking-tight text-[#F6EAEF] sm:text-5xl">
                  Ожившие герои · персонажи грозы
                </h1>
                <p className="max-w-2xl font-serif text-xl italic text-[#E5C3CE] sm:text-2xl">
                  Познакомьтесь с героями Калинова. Каждый из них готов рассказать свою историю
                </p>
              </div>

              <MuseumFlourishDivider accentColor="#D4A5B5" />
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#D4A5B5]/35 bg-[#361624] px-4 py-3 text-xs text-[#F6EAEF] shrink-0">
              <Film className="h-4 w-4 shrink-0 text-[#E5C3CE]" />
              <span className="tabular-nums font-medium">
                5 живых видеопортретов · просмотрено {metHeroes.length} из {ALIVE_HEROES_LIST.length}
              </span>
            </div>
          </div>
        </motion.header>

        {/* 5-Character Balanced Gallery Grid (3 cards top row, 2 cards bottom row on desktop) */}
        <section
          aria-label="Галерея пяти оживших героев пьесы Гроза"
          className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-6"
        >
          {ALIVE_HEROES_LIST.map((hero, index) => {
            const colSpanClass = index < 3 ? 'lg:col-span-2' : 'lg:col-span-3';
            return (
              <motion.article
                key={hero.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => handleOpenHero(hero)}
                className={`heroes-card-frame group flex cursor-pointer flex-col overflow-hidden rounded-2xl border bg-gradient-to-b ${hero.accentBorder} ${hero.accentGradient} ${colSpanClass}`}
              >
                {/* Framed Realistic Portrait */}
                <div className="p-4 pb-0">
                  <div className="portrait-art-frame overflow-hidden rounded-xl p-1.5">
                    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg border border-[#D4A5B5]/35 bg-[#1B0B12] shadow-inner">
                      <img
                        src={hero.portraitUrl}
                        alt={`Портрет героя: ${hero.name}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                  </div>
                </div>

                {/* Card Content */}
                <div className="flex flex-1 flex-col justify-between p-6 space-y-5">
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <p className={`text-xs font-medium ${hero.accentInk}`}>
                        {hero.role}
                      </p>
                      <h2 className="font-serif text-2xl font-semibold leading-snug text-[#F6EAEF]">
                        {hero.name}
                      </h2>
                    </div>

                    <p className="text-sm leading-relaxed text-[#CFAAB6]">
                      {hero.description}
                    </p>

                    {/* Clean unboxed behavior / mimicry traits */}
                    <p className="border-t border-[#D4A5B5]/25 pt-3 text-xs leading-relaxed text-[#CFAAB6]">
                      <span className="font-medium text-[#F6EAEF]">Мимика и манера: </span>
                      {hero.emotions.join(' · ')}
                    </p>
                  </div>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenHero(hero);
                      }}
                      className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-[#F6EAEF] shadow-sm transition-colors ${hero.buttonBg} ${hero.buttonHoverBg}`}
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>Познакомиться</span>
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </section>
      </div>

      {/* Individual 5-Second Character Video Modal */}
      {selectedHero && (
        <HeroIntroModal
          hero={selectedHero}
          allHeroes={ALIVE_HEROES_LIST}
          onSelectHero={(nextHero) => handleOpenHero(nextHero)}
          onClose={() => setSelectedHero(null)}
        />
      )}
    </div>
  );
}
