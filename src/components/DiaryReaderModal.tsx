import { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CopyPlus,
  Download,
  List,
  Share2,
  X,
} from 'lucide-react';
import type { DiaryBook, DiaryPage } from '../data/diaryData';

interface DiaryReaderModalProps {
  book: DiaryBook;
  onClose: () => void;
  onCloneToLibrary?: (book: DiaryBook) => void;
  onShareBook?: (book: DiaryBook) => Promise<string | null>;
  autoPrint?: boolean;
  onAutoPrintDone?: () => void;
}

function getPrintLayoutImageClass(size: DiaryPage['imageSize']) {
  if (size === 'small') return 'max-h-44';
  if (size === 'large') return 'max-h-80';
  return 'max-h-60';
}

export function DiaryReaderModal({
  book,
  onClose,
  onCloneToLibrary,
  onShareBook,
  autoPrint = false,
  onAutoPrintDone,
}: DiaryReaderModalProps) {
  // Spread index: 0 = Cover + Author page, 1 = Table of contents, 2.. = Chapters
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [shareUrl, setShareUrl] = useState<string | null>(
    book.shareId ? `${window.location.origin}/?diaryShare=${book.shareId}` : null,
  );
  const [sharing, setSharing] = useState(false);
  const [shareNotice, setShareNotice] = useState<string | null>(null);

  const totalSpreads = 2 + book.pages.length;

  useEffect(() => {
    setSpreadIndex(0);
  }, [book.id]);

  useEffect(() => {
    if (!autoPrint) return;
    const timer = window.setTimeout(() => {
      const prevTitle = document.title;
      document.title = book.title || 'Личный дневник — Волжский рассвет';
      window.print();
      window.setTimeout(() => {
        document.title = prevTitle;
        onAutoPrintDone?.();
      }, 300);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [autoPrint, book.title, onAutoPrintDone]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        setSpreadIndex((prev) => Math.min(totalSpreads - 1, prev + 1));
      }
      if (e.key === 'ArrowLeft') {
        setSpreadIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, totalSpreads]);

  const handlePrintPdf = () => {
    const prevTitle = document.title;
    document.title = book.title || 'Личный дневник — Волжский рассвет';
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 300);
  };

  const handleShareClick = async () => {
    if (!onShareBook || sharing) return;
    setSharing(true);
    setShareNotice(null);
    const link = await onShareBook(book);
    setSharing(false);
    if (link) {
      setShareUrl(link);
      try {
        await navigator.clipboard.writeText(link);
        setShareNotice('Ссылка на книгу скопирована в буфер обмена.');
      } catch {
        setShareNotice('Ссылка создана — вы можете скопировать её ниже.');
      }
    }
  };

  const currentChapter = spreadIndex >= 2 ? book.pages[spreadIndex - 2] : null;

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Режим чтения книги: ${book.title}`}
        className="no-print fixed inset-0 z-50 flex flex-col bg-[#14070D]/85 backdrop-blur-xs"
      >
        {/* Top Reader Toolbar */}
        <div className="border-b border-[#8E4963]/45 bg-[#28111B] px-4 py-3 sm:px-6">
          <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <BookOpen className="h-5 w-5 text-[#E2B5C4] shrink-0" />
              <div className="min-w-0">
                <p className="truncate font-serif text-xl font-semibold text-[#F6EAEF]">
                  «{book.title}»
                </p>
                <p className="truncate text-xs text-[#CFAAB6]">
                  Автор: {book.author} · {book.pages.length}{' '}
                  {book.pages.length === 1 ? 'глава' : 'глав'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSpreadIndex(1)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#8E4963]/50 bg-[#1F0C15] px-3 py-1.5 text-xs font-medium text-[#F6EAEF] hover:border-[#D4A5B5]"
              >
                <List className="h-3.5 w-3.5 text-[#E2B5C4]" />
                <span>Содержание</span>
              </button>

              <button
                type="button"
                onClick={handlePrintPdf}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#5E283D] px-3 py-1.5 text-xs font-medium text-[#F6EAEF] hover:bg-[#73324B]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Скачать в PDF</span>
              </button>

              {onShareBook && (
                <button
                  type="button"
                  disabled={sharing}
                  onClick={() => void handleShareClick()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#8B3F59] px-3 py-1.5 text-xs font-medium text-[#F6EAEF] hover:bg-[#9E4B67] disabled:opacity-50"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>{sharing ? 'Публикация…' : 'Поделиться ссылкой'}</span>
                </button>
              )}

              {onCloneToLibrary && (
                <button
                  type="button"
                  onClick={() => onCloneToLibrary(book)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#D4A5B5]/50 bg-[#3A1927] px-3 py-1.5 text-xs font-medium text-[#E5C3CE] hover:bg-[#8B3F59] hover:text-[#F6EAEF]"
                >
                  <CopyPlus className="h-3.5 w-3.5" />
                  <span>Сохранить к себе</span>
                </button>
              )}

              <button
                type="button"
                aria-label="Закрыть режим чтения"
                onClick={onClose}
                className="inline-flex cursor-pointer items-center justify-center rounded-md border border-[#8E4963]/50 bg-[#2B121D] p-1.5 text-[#F6EAEF] hover:bg-[#3A1927]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {shareUrl && (
            <div className="mx-auto mt-2.5 flex max-w-[1160px] flex-wrap items-center justify-between gap-2 rounded-md border border-[#D4A5B5]/35 bg-[#3A1927] px-3.5 py-2 text-xs text-[#E5C3CE]">
              <span className="truncate font-mono">{shareUrl}</span>
              {shareNotice && <span className="font-medium shrink-0">{shareNotice}</span>}
            </div>
          )}
        </div>

        {/* Main Book Spread Viewport */}
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-8">
          <div className="mx-auto max-w-[1060px]">
            <div className="animate-album-reveal overflow-hidden rounded-xl border border-[#8E4963]/60 bg-[#220E17] shadow-2xl">
              {/* Spread 0: Cover + Author / Title Page */}
              {spreadIndex === 0 && (
                <div className="grid min-h-[540px] grid-cols-1 md:grid-cols-2">
                  {/* Left: Cover Illustration */}
                  <div className="flex flex-col items-center justify-center border-b border-[#8E4963]/35 bg-[#1C0B13] p-8 md:border-b-0 md:border-r">
                    <div className="w-full max-w-[330px] overflow-hidden rounded-lg border-2 border-[#D4A5B5]/55 bg-[#28111B] p-2.5 shadow-md">
                      <img
                        src={book.coverUrl}
                        alt={`Обложка книги ${book.title}`}
                        referrerPolicy="no-referrer"
                        style={{ filter: 'sepia(0.18) hue-rotate(308deg) saturate(0.92)' }}
                        className="aspect-[3/4] w-full rounded object-cover"
                      />
                    </div>
                  </div>

                  {/* Right: Author Title Page */}
                  <div className="flex flex-col justify-between bg-[#28111B] p-8 sm:p-12">
                    <div className="space-y-6">
                      <div className="flex items-center justify-between text-xs uppercase tracking-[0.18em] text-[#CFAAB6]">
                        <span>Литературный альманах</span>
                        <span>{book.createdAt}</span>
                      </div>

                      <div className="h-px w-full bg-[#8E4963]/45" />

                      <div className="space-y-3 pt-4">
                        <p className="text-xs font-medium uppercase tracking-widest text-[#E2B5C4]">
                          По мотивам драмы А. Н. Островского «Гроза»
                        </p>
                        <h1 className="font-serif text-4xl font-semibold leading-tight text-[#F6EAEF]">
                          {book.title}
                        </h1>
                        <p className="font-serif text-xl italic text-[#E5C3CE]">
                          Автор: {book.author}
                        </p>
                      </div>

                      {book.annotation && (
                        <p className="border-t border-[#8E4963]/35 pt-4 text-sm leading-relaxed text-[#CFAAB6]">
                          {book.annotation}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2 border-t border-[#8E4963]/40 pt-5 text-xs text-[#CFAAB6]">
                      {book.plotIdea && (
                        <p>
                          <strong className="text-[#F6EAEF]">Замысел:</strong> {book.plotIdea}
                        </p>
                      )}
                      {book.setting && (
                        <p>
                          <strong className="text-[#F6EAEF]">Место действия:</strong> {book.setting}
                        </p>
                      )}
                      {book.characters.length > 0 && (
                        <p>
                          <strong className="text-[#F6EAEF]">Герои:</strong>{' '}
                          {book.characters.join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Spread 1: Table of Contents */}
              {spreadIndex === 1 && (
                <div className="min-h-[540px] bg-[#28111B] p-8 sm:p-14 flex flex-col justify-between">
                  <div className="mx-auto w-full max-w-2xl space-y-6">
                    <div className="text-center space-y-2 border-b border-[#8E4963]/45 pb-6">
                      <p className="text-xs uppercase tracking-[0.2em] text-[#CFAAB6]">
                        Оглавление книги
                      </p>
                      <h2 className="font-serif text-4xl font-semibold text-[#F6EAEF]">
                        Содержание
                      </h2>
                    </div>

                    <div className="divide-y divide-[#8E4963]/30">
                      {book.pages.map((page, idx) => (
                        <button
                          key={page.id}
                          type="button"
                          onClick={() => setSpreadIndex(idx + 2)}
                          className="flex w-full cursor-pointer items-baseline justify-between gap-4 py-3.5 text-left transition-colors hover:text-[#E5C3CE]"
                        >
                          <span className="font-serif text-xl font-medium text-[#F6EAEF] hover:text-[#E5C3CE]">
                            {page.chapterTitle || `Глава ${idx + 1}`}
                          </span>
                          <span className="font-mono text-xs text-[#E2B5C4] shrink-0 tabular-nums">
                            Стр. {String(idx + 1).padStart(2, '0')}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <p className="pt-8 text-center font-mono text-xs text-[#CFAAB6]">
                    «{book.title}» · {book.author}
                  </p>
                </div>
              )}

              {/* Spread 2..N: Chapter Page */}
              {currentChapter && (
                <div className="min-h-[540px] bg-[#28111B] p-7 sm:p-12 flex flex-col justify-between">
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8E4963]/40 pb-4 text-xs text-[#CFAAB6]">
                      <span>{book.title}</span>
                      <span className="font-mono text-[#E2B5C4] tabular-nums">
                        Стр. {String(spreadIndex - 1).padStart(2, '0')} из{' '}
                        {String(book.pages.length).padStart(2, '0')}
                      </span>
                    </div>

                    <h2 className="font-serif text-3xl font-semibold text-[#F6EAEF] sm:text-4xl">
                      {currentChapter.chapterTitle || `Глава ${spreadIndex - 1}`}
                    </h2>

                    {/* Layout rendering matching Editor choice */}
                    {currentChapter.layout === 'text-only' || !currentChapter.imageUrl ? (
                      <div className="editorial-dropcap mx-auto max-w-3xl whitespace-pre-line text-base leading-[1.85] text-[#EAD3DC]">
                        {currentChapter.text || 'Эта страница пока пуста.'}
                      </div>
                    ) : currentChapter.layout === 'image-top' ? (
                      <div className="space-y-6">
                        <figure
                          className={`mx-auto overflow-hidden rounded-lg border border-[#8E4963]/50 bg-[#1F0C15] p-1.5 ${
                            currentChapter.imageSize === 'small'
                              ? 'max-w-sm'
                              : currentChapter.imageSize === 'large'
                                ? 'max-w-3xl'
                                : 'max-w-xl'
                          }`}
                        >
                          <img
                            src={currentChapter.imageUrl}
                            alt={currentChapter.imageCaption || currentChapter.chapterTitle}
                            referrerPolicy="no-referrer"
                            style={{ filter: 'sepia(0.18) hue-rotate(308deg) saturate(0.92)' }}
                            className="max-h-[380px] w-full rounded object-cover"
                          />
                          {currentChapter.imageCaption && (
                            <figcaption className="px-2 py-1.5 text-center text-xs italic text-[#CFAAB6]">
                              {currentChapter.imageCaption}
                            </figcaption>
                          )}
                        </figure>
                        <div className="editorial-dropcap mx-auto max-w-3xl whitespace-pre-line text-base leading-[1.85] text-[#EAD3DC]">
                          {currentChapter.text || 'Эта страница пока пуста.'}
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-12">
                        <figure
                          className={`overflow-hidden rounded-lg border border-[#8E4963]/50 bg-[#1F0C15] p-1.5 ${
                            currentChapter.layout === 'image-right' ? 'md:order-2' : 'md:order-1'
                          } ${
                            currentChapter.imageSize === 'small'
                              ? 'md:col-span-4'
                              : currentChapter.imageSize === 'large'
                                ? 'md:col-span-7'
                                : 'md:col-span-5'
                          }`}
                        >
                          <img
                            src={currentChapter.imageUrl}
                            alt={currentChapter.imageCaption || currentChapter.chapterTitle}
                            referrerPolicy="no-referrer"
                            style={{ filter: 'sepia(0.18) hue-rotate(308deg) saturate(0.92)' }}
                            className="w-full rounded object-cover"
                          />
                          {currentChapter.imageCaption && (
                            <figcaption className="px-2 py-1.5 text-center text-xs italic text-[#CFAAB6]">
                              {currentChapter.imageCaption}
                            </figcaption>
                          )}
                        </figure>

                        <div
                          className={`editorial-dropcap whitespace-pre-line text-base leading-[1.85] text-[#EAD3DC] ${
                            currentChapter.layout === 'image-right' ? 'md:order-1' : 'md:order-2'
                          } ${
                            currentChapter.imageSize === 'small'
                              ? 'md:col-span-8'
                              : currentChapter.imageSize === 'large'
                                ? 'md:col-span-5'
                                : 'md:col-span-7'
                          }`}
                        >
                          {currentChapter.text || 'Эта страница пока пуста.'}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-10 border-t border-[#8E4963]/35 pt-4 text-center font-mono text-xs text-[#CFAAB6]">
                    — {spreadIndex - 1} —
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Flip Controls */}
        <div className="border-t border-[#8E4963]/45 bg-[#28111B] px-6 py-3.5">
          <div className="mx-auto flex max-w-[1060px] items-center justify-between gap-4">
            <button
              type="button"
              disabled={spreadIndex === 0}
              onClick={() => setSpreadIndex((p) => Math.max(0, p - 1))}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#8E4963]/50 bg-[#1F0C15] px-4 py-2 text-xs font-medium text-[#F6EAEF] hover:border-[#D4A5B5] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Предыдущая страница</span>
            </button>

            <span className="font-mono text-xs text-[#CFAAB6] tabular-nums">
              {spreadIndex === 0
                ? 'Обложка и титульный лист'
                : spreadIndex === 1
                  ? 'Содержание'
                  : `Глава ${spreadIndex - 1} из ${book.pages.length}`}
            </span>

            <button
              type="button"
              disabled={spreadIndex >= totalSpreads - 1}
              onClick={() => setSpreadIndex((p) => Math.min(totalSpreads - 1, p + 1))}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#8B3F59] px-4 py-2 text-xs font-medium text-[#F6EAEF] hover:bg-[#9E4B67] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span>Следующая страница</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Dedicated Printable / PDF Book Document — intentionally clean black-on-white for crisp PDF printing */}
      <div className="print-only-book bg-white p-8 font-sans text-stone-900">
        {/* Cover & Author page */}
        <div className="print-page-break space-y-6 border border-stone-300 p-10 text-center">
          <p className="text-xs uppercase tracking-[0.2em] text-stone-500">
            Литературный проект «Гроза» · Личный дневник
          </p>
          <h1 className="font-serif text-4xl font-semibold text-stone-900">{book.title}</h1>
          <p className="font-serif text-xl italic text-stone-700">Автор: {book.author}</p>
          <div className="mx-auto max-w-xs overflow-hidden border border-stone-300 p-2">
            <img
              src={book.coverUrl}
              alt={book.title}
              className="mx-auto max-h-96 w-full object-cover"
            />
          </div>
          {book.annotation && (
            <p className="mx-auto max-w-xl text-sm leading-relaxed text-stone-600">
              {book.annotation}
            </p>
          )}
          <p className="text-xs text-stone-500">Дата издания: {book.createdAt}</p>
        </div>

        {/* Table of contents */}
        <div className="print-page-break space-y-4 p-8">
          <h2 className="font-serif text-3xl font-semibold border-b border-stone-300 pb-3 text-stone-900">
            Содержание
          </h2>
          <ol className="space-y-2 text-sm text-stone-900">
            {book.pages.map((p, i) => (
              <li key={p.id} className="flex justify-between border-b border-stone-200 pb-1.5">
                <span>
                  {i + 1}. {p.chapterTitle || `Глава ${i + 1}`}
                </span>
                <span className="font-mono">Стр. {i + 1}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Chapters */}
        {book.pages.map((page, idx) => (
          <div key={page.id} className="print-page-break space-y-5 p-8 text-stone-900">
            <div className="flex justify-between border-b border-stone-300 pb-2 text-xs text-stone-500">
              <span>{book.title}</span>
              <span>Стр. {idx + 1}</span>
            </div>
            <h2 className="font-serif text-3xl font-semibold">
              {page.chapterTitle || `Глава ${idx + 1}`}
            </h2>
            {page.layout !== 'text-only' && page.imageUrl && (
              <div className="my-4 text-center">
                <img
                  src={page.imageUrl}
                  alt={page.imageCaption || page.chapterTitle}
                  className={`mx-auto rounded border border-stone-300 object-contain ${getPrintLayoutImageClass(
                    page.imageSize,
                  )}`}
                />
                {page.imageCaption && (
                  <p className="mt-1 text-xs italic text-stone-600">{page.imageCaption}</p>
                )}
              </div>
            )}
            <div className="whitespace-pre-line text-base leading-[1.8]">{page.text}</div>
          </div>
        ))}
      </div>
    </>
  );
}
