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
    <div className="treasury-canvas min-h-screen text-[#252A26]">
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
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium uppercase tracking-[0.16em] text-[#5B6059]">
                <span className="text-[#294E3B]">Лексический зал</span>
                <span aria-hidden="true" className="text-[#C29F53]">
                  ·
                </span>
                <span>Русский язык XIX века</span>
                <span aria-hidden="true" className="text-[#C29F53]">
                  ·
                </span>
                <span className="text-[#6E5010]">По миру А. Н. Островского</span>
              </div>

              <div className="space-y-2.5">
                <h1 className="font-serif text-4xl font-semibold leading-[1.06] tracking-tight text-[#252A26] sm:text-5xl">
                  Словарная сокровищница
                </h1>
                <p className="font-serif text-xl italic text-[#1F4E63] sm:text-2xl">
                  Открой забытые слова эпохи Островского
                </p>
              </div>

              <MuseumFlourishDivider accentColor="#C29F53" />

              <p className="max-w-2xl text-[15px] leading-relaxed text-[#252A26]">
                Изучайте устаревшую лексику, историзмы, бытовые и духовные понятия
                XIX столетия: проверяйте точное происхождение слов, сравнивайте их с
                современными синонимами и находите связь с героями драмы «Гроза».
              </p>

              {/* Progress summary line (unboxed, clean tabular numbers) */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#5B6059]">
                <span className="font-mono tabular-nums">
                  В словаре: <strong className="text-[#252A26]">{TREASURY_WORDS.length}</strong> слов
                </span>
                <span aria-hidden="true" className="text-[#C29F53]">
                  ·
                </span>
                <span className="font-mono tabular-nums">
                  Изучено вами: <strong className="text-[#294E3B]">{studiedSet.size}</strong>
                </span>
                <span aria-hidden="true" className="text-[#C29F53]">
                  ·
                </span>
                <span className="font-mono tabular-nums">
                  В коллекции:{' '}
                  <strong className="text-[#6E5010]">{collectionSet.size}</strong>
                </span>
                {progress.treasuryQuizBest && (
                  <>
                    <span aria-hidden="true" className="text-[#C29F53]">
                      ·
                    </span>
                    <span className="font-mono tabular-nums text-[#1F4E63]">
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
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#294E3B] px-5 py-2.5 text-sm font-medium text-[#FFF8E9] shadow-xs transition-colors hover:bg-[#1F3D2E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#294E3B] whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-[#F4D46B]" />
                  <span>Случайное слово дня</span>
                </button>

                <button
                  type="button"
                  onClick={handleJumpToQuiz}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[#C29F53]/70 bg-[#FFFDF7] px-4 py-2.5 text-sm font-medium text-[#252A26] transition-colors hover:border-[#294E3B] hover:text-[#294E3B] whitespace-nowrap"
                >
                  <HelpCircle className="h-4 w-4 shrink-0 text-[#6E5010]" />
                  <span>Мини-викторина</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyCollection((prev) => !prev)}
                  aria-pressed={onlyCollection}
                  className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    onlyCollection
                      ? 'border-[#294E3B] bg-[#A9BDA0]/30 text-[#294E3B]'
                      : 'border-[#C29F53]/50 bg-[#FFF8E9] text-[#5B6059] hover:border-[#C29F53] hover:text-[#252A26]'
                  }`}
                >
                  <Bookmark className="h-4 w-4 shrink-0 text-[#C29F53]" />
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
                />
              </div>

              {/* Compact Word of the Day strip */}
              <button
                type="button"
                onClick={() => handleOpenWord(wordOfDay)}
                className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#C29F53]/45 bg-[#FFFDF7] px-4 py-3 text-left transition-colors hover:border-[#294E3B]"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#6E5010]">
                    Слово дня · {wordOfDay.lexiconType}
                  </p>
                  <p className="truncate font-serif text-xl font-semibold text-[#252A26]">
                    {wordOfDay.stressedWord}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#294E3B]">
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
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6E5010]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск слова по названию, значению или пьесе…"
                aria-label="Поиск по словарной сокровищнице"
                className="h-11 w-full rounded-xl border border-[#C29F53]/55 bg-[#FFFDF7] pr-10 pl-10 text-sm text-[#252A26] placeholder:text-[#8A8D84] focus:border-[#294E3B] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Очистить поиск"
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#5B6059] hover:text-[#252A26]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-[#5B6059]">
              <Feather className="h-3.5 w-3.5 text-[#C29F53]" />
              <span className="font-mono tabular-nums">
                Показано слов: <strong className="text-[#252A26]">{filteredWords.length}</strong>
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
                      ? 'border-[#294E3B] bg-[#294E3B] text-[#FFF8E9]'
                      : 'border-[#C29F53]/40 bg-[#FFFDF7] text-[#5B6059] hover:border-[#C29F53] hover:text-[#252A26]'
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
            <div className="rounded-2xl border border-[#C29F53]/40 bg-[#FFFDF7] p-10 text-center space-y-3">
              <BookOpen className="mx-auto h-8 w-8 text-[#C29F53]" />
              <h2 className="font-serif text-2xl font-semibold text-[#252A26]">
                {onlyCollection
                  ? 'Ваша коллекция пока пуста'
                  : 'Подходящих слов не найдено'}
              </h2>
              <p className="mx-auto max-w-md text-sm text-[#5B6059]">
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
                className="cursor-pointer rounded-lg border border-[#294E3B] bg-[#294E3B] px-4 py-2 text-xs font-medium text-[#FFF8E9] hover:bg-[#1F3D2E]"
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
                      className="cursor-pointer space-y-3 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#294E3B]"
                    >
                      {/* Unboxed metadata row */}
                      <div className="flex items-center justify-between gap-2 text-xs text-[#5B6059]">
                        <span className="capitalize text-[#6E5010]">
                          {item.lexiconType}
                        </span>
                        {item.attestedInPlayText ? (
                          <span className="text-[#1F4E63]">Из текста «Грозы»</span>
                        ) : (
                          <span>Эпоха XIX века</span>
                        )}
                      </div>

                      <div>
                        <h2 className="font-serif text-3xl font-semibold leading-tight text-[#252A26]">
                          {item.stressedWord}
                        </h2>
                        <p className="mt-0.5 text-xs text-[#294E3B]">
                          {item.partOfSpeech}
                        </p>
                      </div>

                      <p className="line-clamp-3 text-[14.5px] leading-relaxed text-[#252A26]">
                        {item.definition}
                      </p>

                      <p className="text-xs italic text-[#5B6059]">
                        Синонимы: {item.modernSynonyms.slice(0, 3).join(', ')}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#C29F53]/25 pt-3.5">
                      <button
                        type="button"
                        onClick={() => handleOpenWord(item)}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#294E3B] transition-colors hover:text-[#1F4E63]"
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
                            ? 'border-[#294E3B]/50 bg-[#A9BDA0]/25 text-[#294E3B]'
                            : 'border-[#C29F53]/40 bg-[#FFF8E9] text-[#5B6059] hover:border-[#C29F53] hover:text-[#252A26]'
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
