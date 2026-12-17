import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Feather,
  HelpCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import '../styles/treasury.css';
import {
  TREASURY_CATEGORIES,
  TREASURY_HERO_IMAGE_URL,
  TREASURY_WORDS,
  type TreasuryCategory,
  type TreasuryWordItem,
} from '../data/treasuryData';
import type { UserProgress } from '../utils/progress';
import { MuseumFlourishDivider } from './MuseumDecorations';
import { TreasuryQuizPanel } from './treasury/TreasuryQuizPanel';
import { WordDetailModal } from './treasury/WordDetailModal';

interface VocabularyTreasuryViewProps {
  progress: UserProgress;
  onToggleCollection: (wordId: string) => void;
  onMarkStudied: (wordId: string) => void;
  onSaveQuizResult: (score: number, total: number) => void;
}

function getDailyWordIndex(): number {
  const now = new Date();
  const daySeed =
    now.getFullYear() * 1000 + (now.getMonth() + 1) * 40 + now.getDate();
  return daySeed % TREASURY_WORDS.length;
}

export function VocabularyTreasuryView({
  progress,
  onToggleCollection,
  onMarkStudied,
  onSaveQuizResult,
}: VocabularyTreasuryViewProps) {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<TreasuryCategory>('Все');
  const [onlyCollection, setOnlyCollection] = useState<boolean>(false);
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null);
  const [wordOfDayId, setWordOfDayId] = useState<string>(
    () => TREASURY_WORDS[getDailyWordIndex()].id,
  );

  const wordsById = useMemo(
    () => new Map(TREASURY_WORDS.map((w) => [w.id, w])),
    [],
  );

  const collectionSet = useMemo(
    () => new Set(progress.treasuryCollection),
    [progress.treasuryCollection],
  );

  const studiedSet = useMemo(
    () => new Set(progress.treasuryStudied),
    [progress.treasuryStudied],
  );

  const filteredWords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TREASURY_WORDS.filter((item) => {
      if (onlyCollection && !collectionSet.has(item.id)) return false;
      if (activeCategory !== 'Все' && !item.categories.includes(activeCategory)) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        item.word,
        item.partOfSpeech,
        item.lexiconType,
        item.definition,
        item.etymology,
        item.modernSynonyms.join(' '),
        item.playConnection,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [activeCategory, collectionSet, onlyCollection, searchQuery]);

  const selectedWord = useMemo(
    () => (selectedWordId ? wordsById.get(selectedWordId) ?? null : null),
    [selectedWordId, wordsById],
  );

  const wordOfDay = wordsById.get(wordOfDayId) ?? TREASURY_WORDS[0];

  const handleOpenWord = (word: TreasuryWordItem) => {
    setSelectedWordId(word.id);
    onMarkStudied(word.id);
  };

  const handleRandomWordOfDay = () => {
    const pool = TREASURY_WORDS.filter((w) => w.id !== wordOfDayId);
    const chosen = pool[Math.floor(Math.random() * pool.length)] ?? TREASURY_WORDS[0];
    setWordOfDayId(chosen.id);
    handleOpenWord(chosen);
  };

  const handleStepWord = (direction: -1 | 1) => {
    if (!selectedWord) return;
    const list = filteredWords.length > 0 ? filteredWords : TREASURY_WORDS;
    const idx = list.findIndex((w) => w.id === selectedWord.id);
    const baseIdx = idx >= 0 ? idx : 0;
    const nextIdx = (baseIdx + direction + list.length) % list.length;
    const nextWord = list[nextIdx];
    if (nextWord) {
      handleOpenWord(nextWord);
    }
  };

  const handleJumpToQuiz = () => {
    const el = document.getElementById('treasury-quiz-section');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="treasury-canvas min-h-screen text-[#F6EAEF]">
      <div className="mx-auto max-w-[1360px] space-y-12 px-5 py-10 sm:px-6 lg:py-14">
        {/* 1. Literary Museum Hero Header with Inkwell/Books & Attached Artwork */}
        <motion.header
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="treasury-parchment-hero overflow-hidden rounded-2xl p-6 sm:p-9 lg:p-10"
        >
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Left Copy & Museum Progress */}
            <div className="space-y-6 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium uppercase tracking-[0.16em] text-[#CFAAB6]">
                <span className="text-[#E5C3CE]">Лексический зал</span>
                <span aria-hidden="true" className="text-[#D4A5B5]">
                  ·
                </span>
                <span>Русский язык XIX века</span>
                <span aria-hidden="true" className="text-[#D4A5B5]">
                  ·
                </span>
                <span className="text-[#E2B5C4]">По миру А. Н. Островского</span>
              </div>

              <div className="space-y-2.5">
                <h1 className="font-serif text-4xl font-semibold leading-[1.06] tracking-tight text-[#F6EAEF] sm:text-5xl">
                  Словарная сокровищница
                </h1>
                <p className="font-serif text-xl italic text-[#E5C3CE] sm:text-2xl">
                  Открой забытые слова эпохи Островского
                </p>
              </div>

              <MuseumFlourishDivider accentColor="#D4A5B5" />

              <p className="max-w-2xl text-[15px] leading-relaxed text-[#F6EAEF]/90">
                Изучайте устаревшую лексику, историзмы, бытовые и духовные понятия
                XIX столетия: проверяйте точное происхождение слов, сравнивайте их с
                современными синонимами и находите связь с героями драмы «Гроза».
              </p>

              {/* Progress summary line (unboxed, clean tabular numbers) */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#CFAAB6]">
                <span className="font-mono tabular-nums">
                  В словаре: <strong className="text-[#F6EAEF]">{TREASURY_WORDS.length}</strong> слов
                </span>
                <span aria-hidden="true" className="text-[#D4A5B5]">
                  ·
                </span>
                <span className="font-mono tabular-nums">
                  Изучено вами: <strong className="text-[#E5C3CE]">{studiedSet.size}</strong>
                </span>
                <span aria-hidden="true" className="text-[#D4A5B5]">
                  ·
                </span>
                <span className="font-mono tabular-nums">
                  В коллекции:{' '}
                  <strong className="text-[#E2B5C4]">{collectionSet.size}</strong>
                </span>
                {progress.treasuryQuizBest && (
                  <>
                    <span aria-hidden="true" className="text-[#D4A5B5]">
                      ·
                    </span>
                    <span className="font-mono tabular-nums text-[#E5C3CE]">
                      Викторина: {progress.treasuryQuizBest.score}/
                      {progress.treasuryQuizBest.total}
                    </span>
                  </>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleRandomWordOfDay}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#8B3F59] px-5 py-2.5 text-sm font-medium text-[#F6EAEF] shadow-sm transition-colors hover:bg-[#9E4B67] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5C3CE] whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-[#F6EAEF]" />
                  <span>Случайное слово дня</span>
                </button>

                <button
                  type="button"
                  onClick={handleJumpToQuiz}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[#D4A5B5]/45 bg-[#2C131E] px-4 py-2.5 text-sm font-medium text-[#F6EAEF] transition-colors hover:border-[#E5C3CE] hover:bg-[#3A1927] whitespace-nowrap"
                >
                  <HelpCircle className="h-4 w-4 shrink-0 text-[#E5C3CE]" />
                  <span>Мини-викторина</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyCollection((prev) => !prev)}
                  aria-pressed={onlyCollection}
                  className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    onlyCollection
                      ? 'border-[#E5C3CE] bg-[#8B3F59]/45 text-[#F6EAEF]'
                      : 'border-[#D4A5B5]/35 bg-[#230E18] text-[#CFAAB6] hover:border-[#D4A5B5] hover:text-[#F6EAEF]'
                  }`}
                >
                  <Bookmark className="h-4 w-4 shrink-0 text-[#E5C3CE]" />
                  <span>Моя коллекция ({collectionSet.size})</span>
                </button>
              </div>
            </div>

            {/* Right Framed Artwork + Current Word of the Day Preview */}
            <div className="space-y-4 lg:col-span-5">
              <div className="portrait-art-frame overflow-hidden">
                <img
                  src={TREASURY_HERO_IMAGE_URL}
                  alt="Катерина с книгой, чернильницей и пером приглашает изучать русский язык XIX века"
                  className="aspect-[16/11] w-full rounded-lg object-cover object-top"
                  style={{ filter: 'sepia(0.18) hue-rotate(308deg) saturate(0.9)' }}
                />
              </div>

              {/* Compact Word of the Day strip */}
              <button
                type="button"
                onClick={() => handleOpenWord(wordOfDay)}
                className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#D4A5B5]/35 bg-[#26101A] px-4 py-3 text-left transition-colors hover:border-[#E5C3CE]"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#D4A5B5]">
                    Слово дня · {wordOfDay.lexiconType}
                  </p>
                  <p className="truncate font-serif text-xl font-semibold text-[#F6EAEF]">
                    {wordOfDay.stressedWord}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#E5C3CE]">
                  <span>Открыть</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </button>
            </div>
          </div>
        </motion.header>

        {/* 2. Search & Category Filter Controls */}
        <section aria-label="Поиск и фильтрация слов" className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-xl">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#D4A5B5]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск слова по названию, значению или пьесе…"
                aria-label="Поиск по словарной сокровищнице"
                className="h-11 w-full rounded-xl border border-[#D4A5B5]/35 bg-[#26101A] pr-10 pl-10 text-sm text-[#F6EAEF] placeholder:text-[#CFAAB6]/65 focus:border-[#E5C3CE] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Очистить поиск"
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#CFAAB6] hover:text-[#F6EAEF]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-[#CFAAB6]">
              <Feather className="h-3.5 w-3.5 text-[#D4A5B5]" />
              <span className="font-mono tabular-nums">
                Показано слов: <strong className="text-[#F6EAEF]">{filteredWords.length}</strong>
              </span>
            </div>
          </div>

          {/* Interactive Category Tabs */}
          <div
            role="tablist"
            aria-label="Категории словаря"
            className="flex flex-wrap gap-2"
          >
            {TREASURY_CATEGORIES.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(category)}
                  className={`cursor-pointer rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                    isActive
                      ? 'border-[#E5C3CE] bg-[#8B3F59] text-[#F6EAEF]'
                      : 'border-[#D4A5B5]/30 bg-[#26101A] text-[#CFAAB6] hover:border-[#D4A5B5]/60 hover:text-[#F6EAEF]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Dictionary Word Cards Grid */}
        <section aria-label="Сетка карточек слов">
          {filteredWords.length === 0 ? (
            <div className="rounded-2xl border border-[#D4A5B5]/30 bg-[#28111B] p-10 text-center space-y-3">
              <BookOpen className="mx-auto h-8 w-8 text-[#D4A5B5]" />
              <h2 className="font-serif text-2xl font-semibold text-[#F6EAEF]">
                {onlyCollection
                  ? 'Ваша коллекция пока пуста'
                  : 'Подходящих слов не найдено'}
              </h2>
              <p className="mx-auto max-w-md text-sm text-[#CFAAB6]">
                {onlyCollection
                  ? 'Откройте любое слово из словаря и нажмите «Добавить в мою коллекцию», чтобы сохранить его здесь.'
                  : 'Попробуйте изменить поисковый запрос или выбрать другую категорию.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('Все');
                  setOnlyCollection(false);
                }}
                className="cursor-pointer rounded-lg border border-[#D4A5B5]/45 bg-[#8B3F59] px-4 py-2 text-xs font-medium text-[#F6EAEF] hover:bg-[#9E4B67]"
              >
                Показать все слова
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredWords.map((item) => {
                const isSaved = collectionSet.has(item.id);
                const isStudied = studiedSet.has(item.id);

                return (
                  <article
                    key={item.id}
                    className="treasury-word-card flex flex-col justify-between rounded-xl p-6"
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => handleOpenWord(item)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleOpenWord(item);
                        }
                      }}
                      className="cursor-pointer space-y-3 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E5C3CE]"
                    >
                      {/* Unboxed metadata row */}
                      <div className="flex items-center justify-between gap-2 text-xs text-[#CFAAB6]">
                        <span className="capitalize text-[#E5C3CE]">
                          {item.lexiconType}
                        </span>
                        {item.attestedInPlayText ? (
                          <span className="text-[#D4A5B5]">Из текста «Грозы»</span>
                        ) : (
                          <span>Эпоха XIX века</span>
                        )}
                      </div>

                      <div>
                        <h2 className="font-serif text-3xl font-semibold leading-tight text-[#F6EAEF]">
                          {item.stressedWord}
                        </h2>
                        <p className="mt-0.5 text-xs text-[#D4A5B5]">
                          {item.partOfSpeech}
                        </p>
                      </div>

                      <p className="line-clamp-3 text-[14.5px] leading-relaxed text-[#F6EAEF]/90">
                        {item.definition}
                      </p>

                      <p className="text-xs italic text-[#CFAAB6]">
                        Синонимы: {item.modernSynonyms.slice(0, 3).join(', ')}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#D4A5B5]/20 pt-3.5">
                      <button
                        type="button"
                        onClick={() => handleOpenWord(item)}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#E5C3CE] transition-colors hover:text-[#F6EAEF]"
                      >
                        <span>
                          {isStudied ? 'Перечитать карточку' : 'Открыть статью'}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleCollection(item.id)}
                        aria-label={
                          isSaved
                            ? `Убрать слово ${item.word} из коллекции`
                            : `Добавить слово ${item.word} в коллекцию`
                        }
                        aria-pressed={isSaved}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          isSaved
                            ? 'border-[#E5C3CE]/55 bg-[#8B3F59]/45 text-[#F6EAEF]'
                            : 'border-[#D4A5B5]/30 bg-[#230E18] text-[#CFAAB6] hover:border-[#D4A5B5] hover:text-[#F6EAEF]'
                        }`}
                      >
                        {isSaved ? (
                          <>
                            <BookmarkCheck className="h-3.5 w-3.5" />
                            <span>В коллекции</span>
                          </>
                        ) : (
                          <>
                            <Bookmark className="h-3.5 w-3.5" />
                            <span>Сохранить</span>
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* 4. Interactive Word Meaning Mini-Quiz */}
        <TreasuryQuizPanel
          bestResult={progress.treasuryQuizBest}
          wordsById={wordsById}
          onCompleteQuiz={onSaveQuizResult}
          onOpenWord={handleOpenWord}
        />
      </div>

      {/* Detailed Word Card Modal */}
      {selectedWord && (
        <WordDetailModal
          word={selectedWord}
          isInCollection={collectionSet.has(selectedWord.id)}
          onToggleCollection={onToggleCollection}
          onClose={() => setSelectedWordId(null)}
          onPrev={() => handleStepWord(-1)}
          onNext={() => handleStepWord(1)}
          hasMultiple={(filteredWords.length > 0 ? filteredWords : TREASURY_WORDS).length > 1}
        />
      )}
    </div>
  );
}
