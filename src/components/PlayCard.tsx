import { useState } from 'react';
import { ArrowRight, BookOpen, Check, ExternalLink } from 'lucide-react';
import type { PlayDetailItem } from '../data/playsLibraryTypes';

interface PlayCardProps {
  play: PlayDetailItem;
  isViewed: boolean;
  onOpenDetail: (play: PlayDetailItem) => void;
}

export function PlayCard({ play, isViewed, onOpenDetail }: PlayCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article className="album-card album-card-interactive group flex flex-col overflow-hidden rounded-lg">
      {/* Book Cover Artwork */}
      <button
        type="button"
        onClick={() => onOpenDetail(play)}
        className="relative aspect-[3/4] w-full cursor-pointer overflow-hidden border-b border-[#D4A5B5]/25 bg-[#230E18] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5C3CE]"
      >
        {!imgFailed ? (
          <img
            src={play.coverUrl}
            alt={play.coverAlt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            style={{ filter: 'sepia(0.16) hue-rotate(308deg) saturate(0.92) brightness(0.94)' }}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#341624] to-[#230E18] p-6 text-center">
            <BookOpen className="mb-2 h-8 w-8 text-[#E5C3CE]" />
            <p className="font-serif text-xl font-semibold text-[#F6EAEF]">«{play.title}»</p>
            <p className="mt-1 text-xs text-[#CFAAB6]">{play.year}</p>
          </div>
        )}
      </button>

      {/* Book Card Body */}
      <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
        <div className="space-y-2">
          {/* Unboxed clean metadata line */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#CFAAB6]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono font-medium text-[#E5C3CE] tabular-nums">
                {play.year}
              </span>
              <span aria-hidden="true" className="text-[#D4A5B5]/60">
                ·
              </span>
              <span>{play.genreFilter}</span>
              <span aria-hidden="true" className="text-[#D4A5B5]/60">
                ·
              </span>
              <span>{play.actsLabel}</span>
            </div>

            {isViewed && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#E5C3CE]">
                <Check className="h-3.5 w-3.5" />
                <span>Изучено</span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onOpenDetail(play)}
            className="block cursor-pointer text-left"
          >
            <h2 className="font-serif text-2xl font-semibold leading-snug text-[#F6EAEF] transition-colors group-hover:text-[#E5C3CE]">
              «{play.title}»
            </h2>
          </button>

          <p className="text-xs font-medium text-[#D4A5B5]">А. Н. Островский</p>

          <p className="line-clamp-3 text-xs leading-relaxed text-[#CFAAB6]">
            {play.shortAnnotation}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#D4A5B5]/25 pt-3.5">
          <button
            type="button"
            onClick={() => onOpenDetail(play)}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#8B3F59] px-3.5 py-2 text-xs font-medium text-[#F6EAEF] transition-colors hover:bg-[#9E4B67] whitespace-nowrap"
          >
            <span>Подробнее</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <a
            href={play.wikipediaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#D4A5B5]/40 bg-[#27101A] px-3 py-2 text-xs font-medium text-[#F6EAEF] transition-colors hover:border-[#E5C3CE] hover:bg-[#381826] whitespace-nowrap"
          >
            <span>Читать в Википедии</span>
            <ExternalLink className="h-3 w-3 text-[#D4A5B5]" />
          </a>
        </div>
      </div>
    </article>
  );
}
