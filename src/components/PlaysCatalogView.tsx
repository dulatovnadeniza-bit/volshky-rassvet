import { useMemo, useState } from 'react';
import { ArrowDownUp, BookOpen, Search, X } from 'lucide-react';
import {
  OSTROVSKY_BIOGRAPHY,
  OSTROVSKY_PLAYS_LIBRARY,
  OSTROVSKY_PORTRAIT_URL,
  type PlayDetailItem,
  type PlayGenreFilter,
  type PlayPeriodFilter,
  type PlaySortOrder,
} from '../data/playsLibraryData';
import { PlayCard } from './PlayCard';
import { PlayDetailView } from './PlayDetailView';
import type { AppSection } from './TopBar';

interface PlaysCatalogViewProps {
  viewedPlayIds: string[];
  onMarkPlayViewed: (playId: string) => void;
  onNavigate: (section: AppSection) => void;
  onCreateBookFromPlay: (play: PlayDetailItem) => void;
}

const GENRE_FILTERS: Array<{ id: PlayGenreFilter; label: string }> = [
  { id: 'Все', label: 'Все жанры' },
  { id: 'Драма', label: 'Драма' },
  { id: 'Комедия', label: 'Комедия' },
  { id: 'Весенняя сказка', label: 'Весенняя сказка' },
  { id: 'Сцены', label: 'Сцены' },
];

const PERIOD_FILTERS: Array<{ id: PlayPeriodFilter; label: string }> = [
  { id: 'all', label: 'Все годы (1849–1884)' },
  { id: 'early', label: '1849–1859 · Ранний период' },
  { id: 'middle', label: '1860–1874 · Расцвет и сказка' },
  { id: 'late', label: '1875–1884 · Поздний период' },
];

export function PlaysCatalogView({
  viewedPlayIds,
  onMarkPlayViewed,
  onNavigate,
  onCreateBookFromPlay,
}: PlaysCatalogViewProps) {
  const [selectedPlayId, setSelectedPlayId] = useState<string | null>(null);
  const [genreFilter, setGenreFilter] = useState<PlayGenreFilter>('Все');
  const [periodFilter, setPeriodFilter] = useState<PlayPeriodFilter>('all');
  const [exactYearFilter, setExactYearFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<PlaySortOrder>('asc');
  const [searchQuery, setSearchQuery] = useState('');
  const [portraitFailed, setPortraitFailed] = useState(false);

  const uniqueYears = useMemo(() => {
    const years = Array.from(new Set(OSTROVSKY_PLAYS_LIBRARY.map((p) => p.year)));
    return years.sort((a, b) => a - b);
  }, []);

  const selectedPlay = useMemo(
    () => OSTROVSKY_PLAYS_LIBRARY.find((p) => p.id === selectedPlayId) ?? null,
    [selectedPlayId],
  );

  const filteredPlays = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = OSTROVSKY_PLAYS_LIBRARY.filter((play) => {
      if (genreFilter !== 'Все' && play.genreFilter !== genreFilter) return false;

      if (periodFilter === 'early' && (play.year < 1849 || play.year > 1859)) return false;
      if (periodFilter === 'middle' && (play.year < 1860 || play.year > 1874)) return false;
      if (periodFilter === 'late' && play.year < 1875) return false;

      if (exactYearFilter !== 'all' && String(play.year) !== exactYearFilter) return false;

      if (!q) return true;

      return (
        play.title.toLowerCase().includes(q) ||
        String(play.year).includes(q) ||
        play.yearWritten.toLowerCase().includes(q) ||
        play.genre.toLowerCase().includes(q) ||
        play.setting.toLowerCase().includes(q) ||
        play.shortAnnotation.toLowerCase().includes(q) ||
        play.characters.some((c) => c.name.toLowerCase().includes(q))
      );
    });

    return matched.sort((a, b) => (sortOrder === 'asc' ? a.year - b.year : b.year - a.year));
  }, [genreFilter, periodFilter, exactYearFilter, sortOrder, searchQuery]);

  const handleOpenDetail = (play: PlayDetailItem) => {
    setSelectedPlayId(play.id);
    onMarkPlayViewed(play.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetFilters = () => {
    setGenreFilter('Все');
    setPeriodFilter('all');
    setExactYearFilter('all');
    setSearchQuery('');
  };

  if (selectedPlay) {
    return (
      <PlayDetailView
        play={selectedPlay}
        onBack={() => {
          setSelectedPlayId(null);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigate={onNavigate}
        onCreateBookFromPlay={onCreateBookFromPlay}
      />
    );
  }

  return (
    <div className="animate-album-reveal pb-20 space-y-12">
      {/* Main Library Hero: Portrait + Biography + Stats */}
      <section
        className="border-b border-[#D4A5B5]/25 bg-[#220E17]"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 60% 60% at 88% 20%, rgba(139, 63, 89, 0.28), transparent 62%), radial-gradient(ellipse 45% 45% at 15% 75%, rgba(212, 165, 181, 0.14), transparent 58%)',
        }}
      >
        <div className="mx-auto grid max-w-[1360px] grid-cols-1 items-center gap-10 px-6 py-10 lg:grid-cols-12 lg:py-14">
          <div className="space-y-6 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium uppercase tracking-[0.18em] text-[#E5C3CE]">
              <span>Пьеса Островского · Литературная коллекция</span>
              <span aria-hidden="true" className="text-[#D4A5B5]">
                ·
              </span>
              <span className="text-[#CFAAB6]">{OSTROVSKY_BIOGRAPHY.dates}</span>
            </div>

            <div className="space-y-2">
              <h1 className="font-serif text-4xl font-semibold leading-tight text-[#F6EAEF] sm:text-5xl">
                Мир пьес Александра Островского
              </h1>
              <p className="font-serif text-xl italic text-[#E5C3CE] sm:text-2xl">
                Откройте для себя произведения великого русского драматурга
              </p>
            </div>

            <p className="max-w-3xl text-[15px] leading-relaxed text-[#F6EAEF]/90">
              {OSTROVSKY_BIOGRAPHY.summary}
            </p>

            {/* Highlights list */}
            <ul className="grid grid-cols-1 gap-2 border-t border-[#D4A5B5]/25 pt-4 text-xs text-[#CFAAB6] sm:grid-cols-2">
              {OSTROVSKY_BIOGRAPHY.highlights.map((item) => (
                <li key={item} className="leading-relaxed">
                  {item}
                </li>
              ))}
            </ul>

            {/* Clean Typographic Counters */}
            <div className="flex flex-wrap items-center gap-8 border-t border-[#D4A5B5]/25 pt-4 text-sm">
              <div>
                <span className="font-mono text-2xl font-medium text-[#E5C3CE] tabular-nums">
                  {OSTROVSKY_PLAYS_LIBRARY.length}
                </span>{' '}
                <span className="text-[#CFAAB6]">произведений в библиотеке</span>
              </div>
              <div>
                <span className="font-mono text-2xl font-medium text-[#D4A5B5] tabular-nums">
                  {viewedPlayIds.length} / {OSTROVSKY_PLAYS_LIBRARY.length}
                </span>{' '}
                <span className="text-[#CFAAB6]">изучено вами</span>
              </div>
            </div>
          </div>

          {/* Author Portrait */}
          <div className="lg:col-span-4">
            <figure className="mx-auto max-w-[340px]">
              <div className="portrait-art-frame rounded-2xl p-2.5">
                <div className="overflow-hidden rounded-xl border border-[#D4A5B5]/30">
                  {!portraitFailed ? (
                    <img
                      src={OSTROVSKY_PORTRAIT_URL}
                      alt="Портрет Александра Николаевича Островского"
                      referrerPolicy="no-referrer"
                      onError={() => setPortraitFailed(true)}
                      className="aspect-[3/4] w-full object-cover"
                      style={{ filter: 'sepia(0.18) hue-rotate(308deg) saturate(0.9)' }}
                    />
                  ) : (
                    <div className="flex aspect-[3/4] w-full flex-col items-center justify-center bg-[#2B121D] p-6 text-center">
                      <BookOpen className="mb-2 h-10 w-10 text-[#E5C3CE]" />
                      <p className="font-serif text-xl font-semibold text-[#F6EAEF]">
                        {OSTROVSKY_BIOGRAPHY.fullName}
                      </p>
                    </div>
                  )}
                </div>
              </div>
              <figcaption className="mt-2.5 flex items-center justify-between text-xs italic text-[#CFAAB6]">
                <span>{OSTROVSKY_BIOGRAPHY.fullName}</span>
                <span className="font-mono not-italic text-[#E5C3CE] tabular-nums">
                  {OSTROVSKY_BIOGRAPHY.dates}
                </span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Search, Filters & Chronological Sorting */}
      <section className="mx-auto max-w-[1360px] px-6 space-y-8">
        <div className="album-card rounded-lg p-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Search Box */}
            <div className="relative lg:col-span-5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#CFAAB6]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск по названию, персонажу или году..."
                aria-label="Поиск пьесы"
                className="w-full rounded-md border border-[#D4A5B5]/35 bg-[#1F0C15] py-2.5 pl-10 pr-9 text-sm text-[#F6EAEF] placeholder:text-[#CFAAB6]/65 focus:border-[#E5C3CE] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Очистить поиск"
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#CFAAB6] hover:text-[#F6EAEF]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Period Filter */}
            <div className="lg:col-span-3">
              <select
                aria-label="Фильтр по периоду"
                value={periodFilter}
                onChange={(e) => setPeriodFilter(e.target.value as PlayPeriodFilter)}
                className="w-full rounded-md border border-[#D4A5B5]/35 bg-[#1F0C15] px-3.5 py-2.5 text-sm text-[#F6EAEF] focus:border-[#E5C3CE] focus:outline-none"
              >
                {PERIOD_FILTERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Exact Year Filter */}
            <div className="lg:col-span-2">
              <select
                aria-label="Фильтр по конкретному году"
                value={exactYearFilter}
                onChange={(e) => setExactYearFilter(e.target.value)}
                className="w-full rounded-md border border-[#D4A5B5]/35 bg-[#1F0C15] px-3.5 py-2.5 text-sm text-[#F6EAEF] focus:border-[#E5C3CE] focus:outline-none tabular-nums"
              >
                <option value="all">Любой год</option>
                {uniqueYears.map((yr) => (
                  <option key={yr} value={String(yr)}>
                    {yr} год
                  </option>
                ))}
              </select>
            </div>

            {/* Chronological Sort Button */}
            <div className="lg:col-span-2">
              <button
                type="button"
                onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#D4A5B5]/40 bg-[#2C131E] px-3.5 py-2.5 text-xs font-medium text-[#F6EAEF] transition-colors hover:border-[#E5C3CE] hover:bg-[#3A1927]"
              >
                <ArrowDownUp className="h-3.5 w-3.5 text-[#E5C3CE]" />
                <span>{sortOrder === 'asc' ? 'Хронология: 1849 ↑' : 'Хронология: 1884 ↓'}</span>
              </button>
            </div>
          </div>

          {/* Genre Filter Tabs & Counter */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#D4A5B5]/25 pt-3.5">
            <div
              role="tablist"
              aria-label="Фильтр по жанрам"
              className="flex flex-wrap items-center gap-1 rounded-lg border border-[#D4A5B5]/30 bg-[#1F0C15] p-1"
            >
              {GENRE_FILTERS.map((g) => {
                const active = genreFilter === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setGenreFilter(g.id)}
                    className={`cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#8B3F59] text-[#F6EAEF]'
                        : 'text-[#CFAAB6] hover:text-[#F6EAEF]'
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 text-xs text-[#CFAAB6] tabular-nums">
              <span>
                Показано:{' '}
                <strong className="font-mono text-[#F6EAEF]">{filteredPlays.length}</strong> из{' '}
                {OSTROVSKY_PLAYS_LIBRARY.length}
              </span>
              {(genreFilter !== 'Все' ||
                periodFilter !== 'all' ||
                exactYearFilter !== 'all' ||
                searchQuery.trim()) && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="cursor-pointer font-medium text-[#E5C3CE] underline"
                >
                  Сбросить фильтры
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Book Cards Grid */}
        {filteredPlays.length === 0 ? (
          <div className="album-card rounded-lg p-12 text-center space-y-3">
            <p className="font-serif text-3xl text-[#F6EAEF]">Произведения не найдены</p>
            <p className="text-sm text-[#CFAAB6]">
              Попробуйте изменить поисковый запрос (название, имя героя или год) либо сбросьте
              фильтры.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-2 inline-flex cursor-pointer items-center rounded-md bg-[#8B3F59] px-4 py-2 text-xs font-medium text-[#F6EAEF] hover:bg-[#9E4B67]"
            >
              Показать все {OSTROVSKY_PLAYS_LIBRARY.length} пьес
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredPlays.map((play) => (
              <PlayCard
                key={play.id}
                play={play}
                isViewed={viewedPlayIds.includes(play.id)}
                onOpenDetail={handleOpenDetail}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
