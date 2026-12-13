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
        className="no-print fixed inset-0 z-50 flex flex-col bg-[#30332F]/70 backdrop-blur-xs"
      >
        {/* Top Reader Toolbar */}
        <div className="border-b border-[#B69A61]/40 bg-[#F7F3E9] px-4 py-3 sm:px-6">
          <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <BookOpen className="h-5 w-5 text-[#245B4A] shrink-0" />
              <div className="min-w-0">
                <p className="truncate font-serif text-xl font-semibold text-[#30332F]">
                  «{book.title}»
                </p>
                <p className="truncate text-xs text-[#777267]">
                  Автор: {book.author} · {book.pages.length}{' '}
                  {book.pages.length === 1 ? 'глава' : 'глав'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSpreadIndex(1)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#B69A61]/45 bg-[#FBF8F1] px-3 py-1.5 text-xs font-medium text-[#30332F] hover:border-[#245B4A]"
              >
                <List className="h-3.5 w-3.5 text-[#245B4A]" />
                <span>Содержание</span>
              </button>

              <button
                type="button"
                onClick={handlePrintPdf}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#344D65] px-3 py-1.5 text-xs font-medium text-[#F7F3E9] hover:bg-[#283D51]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Скачать в PDF</span>
              </button>

              {onShareBook && (
                <button
                  type="button"
                  disabled={sharing}
                  onClick={() => void handleShareClick()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#245B4A] px-3 py-1.5 text-xs font-medium text-[#F7F3E9] hover:bg-[#1C483B] disabled:opacity-50"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>{sharing ? 'Публикация…' : 'Поделиться ссылкой'}</span>
                </button>
              )}

              {onCloneToLibrary && (
                <button
                  type="button"
                  onClick={() => onCloneToLibrary(book)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#B8755B]/55 bg-[#B8755B]/12 px-3 py-1.5 text-xs font-medium text-[#8C4E37] hover:bg-[#B8755B] hover:text-[#F7F3E9]"
                >
                  <CopyPlus className="h-3.5 w-3.5" />
                  <span>Сохранить к себе</span>
                </button>
              )}

              <button
                type="button"
                aria-label="Закрыть режим чтения"
                onClick={onClose}
                className="inline-flex cursor-pointer items-center justify-center rounded-md border border-[#B69A61]/45 bg-[#F1EBDD] p-1.5 text-[#30332F] hover:bg-[#E9E0CE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {shareUrl && (
            <div className="mx-auto mt-2.5 flex max-w-[1160px] flex-wrap items-center justify-between gap-2 rounded-md border border-[#245B4A]/30 bg-[#245B4A]/8 px-3.5 py-2 text-xs text-[#245B4A]">
              <span className="truncate font-mono">{shareUrl}</span>
              {shareNotice && <span className="font-medium shrink-0">{shareNotice}</span>}
            </div>
          )}
        </div>

        {/* Main Book Spread Viewport */}
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-8">
          <div className="mx-auto max-w-[1060px]">
            <div className="animate-album-reveal overflow-hidden rounded-xl border border-[#B69A61]/60 bg-[#F7F3E9] shadow-2xl">
              {/* Spread 0: Cover + Author / Title Page */}
              {spreadIndex === 0 && (
                <div className="grid min-h-[540px] grid-cols-1 md:grid-cols-2">
                  {/* Left: Cover Illustration */}
                  <div className="flex flex-col items-center justify-center border-b border-[#B69A61]/35 bg-[#F1EBDD] p-8 md:border-b-0 md:border-r">
                    <div className="w-full max-w-[330px] overflow-hidden rounded-lg border-2 border-[#B69A61]/70 bg-[#FBF8F1] p-2.5 shadow-md">
                      <img
                        src={book.coverUrl}
                        alt={`Обложка книги ${book.title}`}
                        referrerPolicy="no-referrer"
                        className="aspect-[3/4] w-full rounded object-cover"
                      />
                    </div>
                  </div>

                  {/* Right: Author Title Page */}
                  <div className="flex flex-col justify-between bg-[#FBF8F1] p-8 sm:p-12">
                    <div className="space-y-6">
                      <div className="flex items-center justify-between text-xs uppercase tracking-[0.18em] text-[#777267]">
                        <span>Литературный альманах</span>
                        <span>{book.createdAt}</span>
                      </div>

                      <div className="h-px w-full bg-[#B69A61]/40" />

                      <div className="space-y-3 pt-4">
                        <p className="text-xs font-medium uppercase tracking-widest text-[#477C78]">
                          По мотивам драмы А. Н. Островского «Гроза»
                        </p>
                        <h1 className="font-serif text-4xl font-semibold leading-tight text-[#30332F]">
                          {book.title}
                        </h1>
                        <p className="font-serif text-xl italic text-[#245B4A]">
                          Автор: {book.author}
                        </p>
                      </div>

                      {book.annotation && (
                        <p className="border-t border-[#B69A61]/30 pt-4 text-sm leading-relaxed text-[#777267]">
                          {book.annotation}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2 border-t border-[#B69A61]/35 pt-5 text-xs text-[#777267]">
                      {book.plotIdea && (
                        <p>
                          <strong className="text-[#30332F]">Замысел:</strong> {book.plotIdea}
                        </p>
                      )}
                      {book.setting && (
                        <p>
                          <strong className="text-[#30332F]">Место действия:</strong> {book.setting}
                        </p>
                      )}
                      {book.characters.length > 0 && (
                        <p>
                          <strong className="text-[#30332F]">Герои:</strong>{' '}
                          {book.characters.join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Spread 1: Table of Contents */}
              {spreadIndex === 1 && (
                <div className="min-h-[540px] bg-[#FBF8F1] p-8 sm:p-14 flex flex-col justify-between">
                  <div className="mx-auto w-full max-w-2xl space-y-6">
                    <div className="text-center space-y-2 border-b border-[#B69A61]/40 pb-6">
                      <p className="text-xs uppercase tracking-[0.2em] text-[#777267]">
                        Оглавление книги
                      </p>
                      <h2 className="font-serif text-4xl font-semibold text-[#30332F]">
                        Содержание
                      </h2>
                    </div>

                    <div className="divide-y divide-[#B69A61]/25">
                      {book.pages.map((page, idx) => (
                        <button
                          key={page.id}
                          type="button"
                          onClick={() => setSpreadIndex(idx + 2)}
                          className="flex w-full cursor-pointer items-baseline justify-between gap-4 py-3.5 text-left transition-colors hover:text-[#245B4A]"
                        >
                          <span className="font-serif text-xl font-medium text-[#30332F] hover:text-[#245B4A]">
                            {page.chapterTitle || `Глава ${idx + 1}`}
                          </span>
                          <span className="font-mono text-xs text-[#477C78] shrink-0 tabular-nums">
                            Стр. {String(idx + 1).padStart(2, '0')}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <p className="pt-8 text-center font-mono text-xs text-[#777267]">
                    «{book.title}» · {book.author}
                  </p>
                </div>
              )}

              {/* Spread 2..N: Chapter Page */}
              {currentChapter && (
                <div className="min-h-[540px] bg-[#FBF8F1] p-7 sm:p-12 flex flex-col justify-between">
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#B69A61]/35 pb-4 text-xs text-[#777267]">
                      <span>{book.title}</span>
                      <span className="font-mono text-[#477C78] tabular-nums">
                        Стр. {String(spreadIndex - 1).padStart(2, '0')} из{' '}
                        {String(book.pages.length).padStart(2, '0')}
                      </span>
                    </div>

                    <h2 className="font-serif text-3xl font-semibold text-[#30332F] sm:text-4xl">
                      {currentChapter.chapterTitle || `Глава ${spreadIndex - 1}`}
                    </h2>

                    {/* Layout rendering matching Editor choice */}
                    {currentChapter.layout === 'text-only' || !currentChapter.imageUrl ? (
                      <div className="editorial-dropcap mx-auto max-w-3xl whitespace-pre-line text-base leading-[1.85] text-[#30332F]">
                        {currentChapter.text || 'Эта страница пока пуста.'}
                      </div>
                    ) : currentChapter.layout === 'image-top' ? (
                      <div className="space-y-6">
                        <figure
                          className={`mx-auto overflow-hidden rounded-lg border border-[#B69A61]/45 bg-[#F1EBDD] p-1.5 ${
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
                            className="max-h-[380px] w-full rounded object-cover"
                          />
                          {currentChapter.imageCaption && (
                            <figcaption className="px-2 py-1.5 text-center text-xs italic text-[#777267]">
                              {currentChapter.imageCaption}
                            </figcaption>
                          )}
                        </figure>
                        <div className="editorial-dropcap mx-auto max-w-3xl whitespace-pre-line text-base leading-[1.85] text-[#30332F]">
                          {currentChapter.text || 'Эта страница пока пуста.'}
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-12">
                        <figure
                          className={`overflow-hidden rounded-lg border border-[#B69A61]/45 bg-[#F1EBDD] p-1.5 ${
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
                            className="w-full rounded object-cover"
                          />
                          {currentChapter.imageCaption && (
                            <figcaption className="px-2 py-1.5 text-center text-xs italic text-[#777267]">
                              {currentChapter.imageCaption}
                            </figcaption>
                          )}
                        </figure>

                        <div
                          className={`editorial-dropcap whitespace-pre-line text-base leading-[1.85] text-[#30332F] ${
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

                  <div className="mt-10 border-t border-[#B69A61]/30 pt-4 text-center font-mono text-xs text-[#777267]">
                    — {spreadIndex - 1} —
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Flip Controls */}
        <div className="border-t border-[#B69A61]/40 bg-[#F7F3E9] px-6 py-3.5">
          <div className="mx-auto flex max-w-[1060px] items-center justify-between gap-4">
            <button
              type="button"
              disabled={spreadIndex === 0}
              onClick={() => setSpreadIndex((p) => Math.max(0, p - 1))}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#B69A61]/45 bg-[#FBF8F1] px-4 py-2 text-xs font-medium text-[#30332F] hover:border-[#245B4A] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Предыдущая страница</span>
            </button>

            <span className="font-mono text-xs text-[#777267] tabular-nums">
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
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#245B4A] px-4 py-2 text-xs font-medium text-[#F7F3E9] hover:bg-[#1C483B] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span>Следующая страница</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Dedicated Printable / PDF Book Document */}
      <div className="print-only-book p-8 font-sans text-[#30332F]">
        {/* Cover & Author page */}
        <div className="print-page-break space-y-6 border border-[#B69A61] p-10 text-center">
          <p className="text-xs uppercase tracking-[0.2em] text-[#777267]">
            Волжский рассвет · Личный дневник
          </p>
          <h1 className="font-serif text-4xl font-semibold">{book.title}</h1>
          <p className="font-serif text-xl italic text-[#245B4A]">Автор: {book.author}</p>
          <div className="mx-auto max-w-xs overflow-hidden border border-[#B69A61] p-2">
            <img
              src={book.coverUrl}
              alt={book.title}
              className="mx-auto max-h-96 w-full object-cover"
            />
          </div>
          {book.annotation && (
            <p className="mx-auto max-w-xl text-sm leading-relaxed text-[#777267]">
              {book.annotation}
            </p>
          )}
          <p className="text-xs text-[#777267]">Дата издания: {book.createdAt}</p>
        </div>

        {/* Table of contents */}
        <div className="print-page-break space-y-4 p-8">
          <h2 className="font-serif text-3xl font-semibold border-b border-[#B69A61] pb-3">
            Содержание
          </h2>
          <ol className="space-y-2 text-sm">
            {book.pages.map((p, i) => (
              <li key={p.id} className="flex justify-between border-b border-[#E9E0CE] pb-1.5">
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
          <div key={page.id} className="print-page-break space-y-5 p-8">
            <div className="flex justify-between border-b border-[#B69A61] pb-2 text-xs text-[#777267]">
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
                  className={`mx-auto rounded border border-[#B69A61] object-contain ${getPrintLayoutImageClass(
                    page.imageSize,
                  )}`}
                />
                {page.imageCaption && (
                  <p className="mt-1 text-xs italic text-[#777267]">{page.imageCaption}</p>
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
