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
        className="treasury-modal-sheet relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl text-[#252A26]"
      >
        {/* Top Parchment Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#C29F53]/35 px-6 pt-6 pb-5 sm:px-8">
          <div className="space-y-2">
            {/* Unboxed typographic metadata line: 2. Часть речи · 3. Тип лексики */}
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#5B6059]">
              <span className="text-[#294E3B]">{word.partOfSpeech}</span>
              <span aria-hidden="true" className="text-[#C29F53]">
                ·
              </span>
              <span className="capitalize text-[#6E5010]">{word.lexiconType}</span>
              {word.attestedInPlayText && (
                <>
                  <span aria-hidden="true" className="text-[#C29F53]">
                    ·
                  </span>
                  <span className="text-[#1F4E63]">Встречается в тексте «Грозы»</span>
                </>
              )}
            </div>

            {/* 1. Слово */}
            <h2
              id="word-modal-heading"
              className="font-serif text-4xl font-semibold leading-tight text-[#252A26] sm:text-5xl"
            >
              {word.stressedWord}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть карточку слова"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#C29F53]/45 bg-[#FFFDF7] text-[#5B6059] transition-colors hover:border-[#294E3B] hover:text-[#252A26]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Manuscript Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6 sm:px-8">
          {/* 4. Понятное толкование */}
          <section className="space-y-1.5">
            <p className="text-xs font-medium uppercase tracking-[0.15em] text-[#294E3B]">
              Значение слова
            </p>
            <p className="font-serif text-xl leading-relaxed text-[#252A26] sm:text-[1.35rem]">
              {word.definition}
            </p>
          </section>

          <MuseumFlourishDivider accentColor="#C29F53" />

          {/* 5. Происхождение и этимология */}
          <section className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.15em] text-[#6E5010]">
              <History className="h-3.5 w-3.5 text-[#C29F53]" />
              <span>Происхождение и этимология</span>
            </div>
            <p className="text-[15px] leading-relaxed text-[#252A26]">
              {word.etymology}
            </p>
          </section>

          {/* 6. Современные синонимы + 7. Современное предложение */}
          <div className="grid grid-cols-1 gap-5 border-t border-[#C29F53]/25 pt-5 sm:grid-cols-2">
            <section className="space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-[0.15em] text-[#294E3B]">
                Современные синонимы
              </p>
              <p className="text-[15px] leading-relaxed text-[#1F4E63]">
                {word.modernSynonyms.join(' · ')}
              </p>
            </section>

            <section className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.15em] text-[#294E3B]">
                <Sparkles className="h-3.5 w-3.5 text-[#C29F53]" />
                <span>В современной речи</span>
              </div>
              <p className="text-[15px] italic leading-relaxed text-[#252A26]">
                «{word.modernExample}»
              </p>
            </section>
          </div>

          {/* 8. Связь с персонажами и событиями пьесы «Гроза» */}
          <section className="rounded-xl border border-[#C29F53]/40 bg-[#FFFDF7] p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.15em] text-[#6E5010]">
              <BookOpen className="h-3.5 w-3.5 text-[#294E3B]" />
              <span>Связь с пьесой А. Н. Островского «Гроза»</span>
            </div>
            <p className="text-[15px] leading-relaxed text-[#252A26]">
              {word.playConnection}
            </p>
            {word.playExcerpt && (
              <blockquote className="border-t border-[#C29F53]/25 pt-2.5 font-serif text-lg italic leading-relaxed text-[#1F4E63]">
                {word.playExcerpt}
              </blockquote>
            )}
          </section>

          {/* Categories line (unboxed) */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B6059]">
            <Feather className="h-3.5 w-3.5 text-[#C29F53]" />
            <span>Разделы словаря:</span>
            <span className="text-[#252A26]">{word.categories.join(' · ')}</span>
          </div>
        </div>

        {/* Sticky Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#C29F53]/35 bg-[#F9F0DB]/85 px-6 py-4 sm:px-8">
          {/* 9. Кнопка «Добавить в мою коллекцию» */}
          <button
            type="button"
            onClick={() => onToggleCollection(word.id)}
            aria-pressed={isInCollection}
            className={`inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
              isInCollection
                ? 'border border-[#294E3B] bg-[#294E3B] text-[#FFF8E9] hover:bg-[#1F3D2E]'
                : 'border border-[#C29F53]/70 bg-[#FFFDF7] text-[#252A26] hover:border-[#294E3B] hover:text-[#294E3B]'
            }`}
          >
            {isInCollection ? (
              <>
                <BookmarkCheck className="h-4 w-4 shrink-0 text-[#F4D46B]" />
                <span>В моей коллекции</span>
              </>
            ) : (
              <>
                <Bookmark className="h-4 w-4 shrink-0 text-[#6E5010]" />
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
                className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-lg border border-[#C29F53]/50 bg-[#FFFDF7] px-3 text-xs font-medium text-[#252A26] transition-colors hover:border-[#294E3B] hover:text-[#294E3B]"
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Назад</span>
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label="Следующее слово"
                className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-lg border border-[#C29F53]/50 bg-[#FFFDF7] px-3 text-xs font-medium text-[#252A26] transition-colors hover:border-[#294E3B] hover:text-[#294E3B]"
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
