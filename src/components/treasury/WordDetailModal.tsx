import { useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Feather,
  History,
  Sparkles,
  X,
} from 'lucide-react';
import type { TreasuryWordItem } from '../../data/treasuryData';
import { MuseumFlourishDivider } from '../MuseumDecorations';

interface WordDetailModalProps {
  word: TreasuryWordItem;
  isInCollection: boolean;
  onToggleCollection: (wordId: string) => void;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  hasMultiple: boolean;
}

export function WordDetailModal({
  word,
  isInCollection,
  onToggleCollection,
  onClose,
  onPrev,
  onNext,
  hasMultiple,
}: WordDetailModalProps) {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowLeft' && hasMultiple) {
        onPrev();
      } else if (event.key === 'ArrowRight' && hasMultiple) {
        onNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [hasMultiple, onClose, onNext, onPrev]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="word-modal-heading"
      onClick={onClose}
      className="treasury-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
    >
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="treasury-modal-sheet relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl text-[#F6EAEF]"
      >
        {/* Top Parchment Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#D4A5B5]/25 px-6 pt-6 pb-5 sm:px-8">
          <div className="space-y-2">
            {/* Unboxed typographic metadata line: 2. Часть речи · 3. Тип лексики */}
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#CFAAB6]">
              <span className="text-[#E5C3CE]">{word.partOfSpeech}</span>
              <span aria-hidden="true" className="text-[#D4A5B5]">
                ·
              </span>
              <span className="capitalize text-[#E2B5C4]">{word.lexiconType}</span>
              {word.attestedInPlayText && (
                <>
                  <span aria-hidden="true" className="text-[#D4A5B5]">
                    ·
                  </span>
                  <span className="text-[#D4A5B5]">Встречается в тексте «Грозы»</span>
                </>
              )}
            </div>

            {/* 1. Слово */}
            <h2
              id="word-modal-heading"
              className="font-serif text-4xl font-semibold leading-tight text-[#F6EAEF] sm:text-5xl"
            >
              {word.stressedWord}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть карточку слова"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#D4A5B5]/40 bg-[#2C131E] text-[#CFAAB6] transition-colors hover:border-[#E5C3CE] hover:text-[#F6EAEF]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Manuscript Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6 sm:px-8">
          {/* 4. Понятное толкование */}
          <section className="space-y-1.5">
            <p className="text-xs font-medium uppercase tracking-[0.15em] text-[#E5C3CE]">
              Значение слова
            </p>
            <p className="font-serif text-xl leading-relaxed text-[#F6EAEF] sm:text-[1.35rem]">
              {word.definition}
            </p>
          </section>

          <MuseumFlourishDivider accentColor="#D4A5B5" />

          {/* 5. Происхождение и этимология */}
          <section className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.15em] text-[#E2B5C4]">
              <History className="h-3.5 w-3.5 text-[#D4A5B5]" />
              <span>Происхождение и этимология</span>
            </div>
            <p className="text-[15px] leading-relaxed text-[#F6EAEF]/90">
              {word.etymology}
            </p>
          </section>

          {/* 6. Современные синонимы + 7. Современное предложение */}
          <div className="grid grid-cols-1 gap-5 border-t border-[#D4A5B5]/20 pt-5 sm:grid-cols-2">
            <section className="space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-[0.15em] text-[#E5C3CE]">
                Современные синонимы
              </p>
              <p className="text-[15px] leading-relaxed text-[#E5C3CE]">
                {word.modernSynonyms.join(' · ')}
              </p>
            </section>

            <section className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.15em] text-[#E5C3CE]">
                <Sparkles className="h-3.5 w-3.5 text-[#D4A5B5]" />
                <span>В современной речи</span>
              </div>
              <p className="text-[15px] italic leading-relaxed text-[#F6EAEF]">
                «{word.modernExample}»
              </p>
            </section>
          </div>

          {/* 8. Связь с персонажами и событиями пьесы «Гроза» */}
          <section className="rounded-xl border border-[#D4A5B5]/30 bg-[#27101A] p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.15em] text-[#E2B5C4]">
              <BookOpen className="h-3.5 w-3.5 text-[#E5C3CE]" />
              <span>Связь с пьесой А. Н. Островского «Гроза»</span>
            </div>
            <p className="text-[15px] leading-relaxed text-[#F6EAEF]/90">
              {word.playConnection}
            </p>
            {word.playExcerpt && (
              <blockquote className="border-t border-[#D4A5B5]/20 pt-2.5 font-serif text-lg italic leading-relaxed text-[#E5C3CE]">
                {word.playExcerpt}
              </blockquote>
            )}
          </section>

          {/* Categories line (unboxed) */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#CFAAB6]">
            <Feather className="h-3.5 w-3.5 text-[#D4A5B5]" />
            <span>Разделы словаря:</span>
            <span className="text-[#F6EAEF]">{word.categories.join(' · ')}</span>
          </div>
        </div>

        {/* Sticky Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D4A5B5]/25 bg-[#220E17] px-6 py-4 sm:px-8">
          {/* 9. Кнопка «Добавить в мою коллекцию» */}
          <button
            type="button"
            onClick={() => onToggleCollection(word.id)}
            aria-pressed={isInCollection}
            className={`inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
              isInCollection
                ? 'border border-[#E5C3CE] bg-[#8B3F59] text-[#F6EAEF] hover:bg-[#9E4B67]'
                : 'border border-[#D4A5B5]/45 bg-[#2C131E] text-[#F6EAEF] hover:border-[#E5C3CE] hover:bg-[#3A1927]'
            }`}
          >
            {isInCollection ? (
              <>
                <BookmarkCheck className="h-4 w-4 shrink-0 text-[#F6EAEF]" />
                <span>В моей коллекции</span>
              </>
            ) : (
              <>
                <Bookmark className="h-4 w-4 shrink-0 text-[#D4A5B5]" />
                <span>Добавить в мою коллекцию</span>
              </>
            )}
          </button>

          {hasMultiple && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onPrev}
                aria-label="Предыдущее слово"
                className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-lg border border-[#D4A5B5]/40 bg-[#2C131E] px-3 text-xs font-medium text-[#F6EAEF] transition-colors hover:border-[#E5C3CE] hover:bg-[#3A1927]"
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Назад</span>
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label="Следующее слово"
                className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-lg border border-[#D4A5B5]/40 bg-[#2C131E] px-3 text-xs font-medium text-[#F6EAEF] transition-colors hover:border-[#E5C3CE] hover:bg-[#3A1927]"
              >
                <span className="hidden sm:inline">Далее</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
