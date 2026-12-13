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
        className="relative aspect-[3/4] w-full cursor-pointer overflow-hidden border-b border-[#B69A61]/30 bg-[#F1EBDD] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245B4A]"
      >
        {!imgFailed ? (
          <img
            src={play.coverUrl}
            alt={play.coverAlt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F1EBDD] to-[#E9E0CE] p-6 text-center">
            <BookOpen className="mb-2 h-8 w-8 text-[#245B4A]" />
            <p className="font-serif text-xl font-semibold text-[#30332F]">«{play.title}»</p>
            <p className="mt-1 text-xs text-[#777267]">{play.year}</p>
          </div>
        )}
      </button>

      {/* Book Card Body */}
      <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
        <div className="space-y-2">
          {/* Unboxed clean metadata line */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#777267]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono font-medium text-[#344D65] tabular-nums">
                {play.year}
              </span>
              <span aria-hidden="true" className="text-[#B69A61]">
                ·
              </span>
              <span>{play.genreFilter}</span>
              <span aria-hidden="true" className="text-[#B69A61]">
                ·
              </span>
              <span>{play.actsLabel}</span>
            </div>

            {isViewed && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#245B4A]">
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
            <h2 className="font-serif text-2xl font-semibold leading-snug text-[#30332F] transition-colors group-hover:text-[#245B4A]">
              «{play.title}»
            </h2>
          </button>

          <p className="text-xs font-medium text-[#477C78]">А. Н. Островский</p>

          <p className="line-clamp-3 text-xs leading-relaxed text-[#777267]">
            {play.shortAnnotation}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#B69A61]/30 pt-3.5">
          <button
            type="button"
            onClick={() => onOpenDetail(play)}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#245B4A] px-3.5 py-2 text-xs font-medium text-[#F7F3E9] transition-colors hover:bg-[#1C483B] whitespace-nowrap"
          >
            <span>Подробнее</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <a
            href={play.wikipediaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#B69A61]/55 bg-[#FBF8F1] px-3 py-2 text-xs font-medium text-[#30332F] transition-colors hover:border-[#245B4A] hover:text-[#245B4A] whitespace-nowrap"
          >
            <span>Читать в Википедии</span>
            <ExternalLink className="h-3 w-3 text-[#477C78]" />
          </a>
        </div>
      </div>
    </article>
  );
}
