import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  CopyPlus,
  Download,
  Edit3,
  Eye,
  Feather,
  Image as ImageIcon,
  Layers,
  Library,
  Plus,
  Save,
  Settings,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import {
  createBookFromTemplate,
  createNewDiaryBook,
  DIARY_CHARACTERS,
  DIARY_COVER_OPTIONS,
  DIARY_EXAMPLE_BOOKS,
  DIARY_HERO_ILLUSTRATION_URL,
  DIARY_ILLUSTRATION_CATEGORIES,
  DIARY_ILLUSTRATION_LIBRARY,
  DIARY_SETTINGS,
  DIARY_TEMPLATES,
  formatRussianDate,
  loadDiaryBooks,
  PLOT_OPTIONS,
  saveDiaryBooks,
  type DiaryBook,
  type DiaryIllustrationCategory,
  type DiaryImageSize,
  type DiaryPage,
  type DiaryPageLayout,
  type DiaryTemplate,
} from '../data/diaryData';
import type { PlayDetailItem } from '../data/playsLibraryTypes';
import { DiaryReaderModal } from './DiaryReaderModal';

type DiaryMode = 'landing' | 'setup' | 'editor' | 'library' | 'examples';

type AiActionKey =
  | 'plot'
  | 'title'
  | 'opening'
  | 'continue'
  | 'dialogue'
  | 'character'
  | 'twist'
  | 'ending'
  | 'grammar'
  | 'style'
  | 'custom';

interface PersonalDiaryViewProps {
  initialSharedBookId?: string | null;
  onClearSharedId?: () => void;
  seedFromPlay?: PlayDetailItem | null;
  onConsumePlaySeed?: () => void;
}

const AI_ASSIST_ACTIONS: Array<{ key: Exclude<AiActionKey, 'custom'>; label: string; hint: string }> = [
  { key: 'plot', label: 'Идея сюжета', hint: 'Завязки и развилки в духе Калинова' },
  { key: 'title', label: 'Придумать название', hint: 'Варианты поэтичного заглавия' },
  { key: 'opening', label: 'Начать историю', hint: 'Первые строки для вдохновения' },
  { key: 'continue', label: 'Продолжить текст', hint: 'Следующие шаги сцены и детали' },
  { key: 'dialogue', label: 'Диалог героев', hint: 'Реплики в речи XIX века' },
  { key: 'character', label: 'Описать персонажа', hint: 'Портрет, манеры и переживания' },
  { key: 'twist', label: 'Сюжетный поворот', hint: 'Неожиданное событие или тайна' },
  { key: 'ending', label: 'Идея финала', hint: 'Направления достойной развязки' },
  { key: 'grammar', label: 'Проверить ошибки', hint: 'Орфография, пунктуация и речевые нормы' },
  { key: 'style', label: 'Улучшить стиль', hint: 'Выразительность и образность языка' },
];

const LAYOUT_OPTIONS: Array<{ id: DiaryPageLayout; label: string }> = [
  { id: 'image-top', label: 'Иллюстрация сверху' },
  { id: 'image-left', label: 'Слева от текста' },
  { id: 'image-right', label: 'Справа от текста' },
  { id: 'text-only', label: 'Только текст' },
];

const IMAGE_SIZE_OPTIONS: Array<{ id: DiaryImageSize; label: string }> = [
  { id: 'small', label: 'Малая' },
  { id: 'medium', label: 'Средняя' },
  { id: 'large', label: 'Крупная' },
];

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать файл изображения.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Пустой файл изображения.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Файл не является корректным изображением.'));
      img.onload = () => {
        const maxSide = 1200;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.fillStyle = '#220E17';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function PersonalDiaryView({
  initialSharedBookId,
  onClearSharedId,
  seedFromPlay,
  onConsumePlaySeed,
}: PersonalDiaryViewProps) {
  const [books, setBooks] = useState<DiaryBook[]>(() => loadDiaryBooks());
  const [mode, setMode] = useState<DiaryMode>('landing');

  // Book setup form state (used both for creating a new book and editing book metadata)
  const [editingMetadataBookId, setEditingMetadataBookId] = useState<string | null>(null);
  const [setupTitle, setSetupTitle] = useState('');
  const [setupAuthor, setSetupAuthor] = useState('');
  const [setupAnnotation, setSetupAnnotation] = useState('');
  const [setupCoverUrl, setSetupCoverUrl] = useState(DIARY_COVER_OPTIONS[0].imageUrl);
  const [setupPlotChoice, setSetupPlotChoice] = useState(PLOT_OPTIONS[0]);
  const [setupCustomPlot, setSetupCustomPlot] = useState('');
  const [setupCharacters, setSetupCharacters] = useState<string[]>([
    'Катерина Кабанова',
    'Механик Кулигин',
  ]);
  const [setupCustomCharacter, setSetupCustomCharacter] = useState('');
  const [setupSetting, setSetupSetting] = useState(DIARY_SETTINGS[0]);
  const [setupError, setSetupError] = useState<string | null>(null);

  // Active editor book & page index
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Gallery / Illustration picker modal state ('page' | 'cover' | null)
  const [galleryTarget, setGalleryTarget] = useState<'page' | 'cover' | null>(null);
  const [galleryCategory, setGalleryCategory] = useState<DiaryIllustrationCategory | 'Все'>('Все');
  const [aiImagePrompt, setAiImagePrompt] = useState('');
  const [aiImageLoading, setAiImageLoading] = useState(false);
  const [aiImageError, setAiImageError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  // AI Author Assistant panel state
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiLoadingAction, setAiLoadingAction] = useState<AiActionKey | null>(null);
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiCustomQuestion, setAiCustomQuestion] = useState('');
  const [copiedAi, setCopiedAi] = useState(false);

  // Reader modal, sharing & delete confirm state
  const [readerBook, setReaderBook] = useState<DiaryBook | null>(null);
  const [readerAutoPrint, setReaderAutoPrint] = useState(false);
  const [readerIsExternal, setReaderIsExternal] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [libraryBanner, setLibraryBanner] = useState<string | null>(null);
  const [sharedLoading, setSharedLoading] = useState(false);
  const [sharedError, setSharedError] = useState<string | null>(null);

  const pageUploadInputRef = useRef<HTMLInputElement | null>(null);
  const coverUploadInputRef = useRef<HTMLInputElement | null>(null);

  // Persist books cleanly whenever books state changes
  useEffect(() => {
    saveDiaryBooks(books);
  }, [books]);

  // Load shared book if ?diaryShare=<id> was opened
  useEffect(() => {
    if (!initialSharedBookId) return;
    let cancelled = false;
    setSharedLoading(true);
    setSharedError(null);
    fetch(`/api/diary/share/${encodeURIComponent(initialSharedBookId)}`)
      .then(async (resp) => {
        const data = (await resp.json()) as { book?: DiaryBook; error?: string };
        if (!resp.ok || !data.book) {
          throw new Error(data.error || 'Не удалось открыть книгу по ссылке.');
        }
        if (!cancelled) {
          setReaderBook(data.book);
          setReaderIsExternal(true);
          setReaderAutoPrint(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setSharedError(
            err instanceof Error ? err.message : 'Не удалось загрузить книгу по ссылке.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setSharedLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialSharedBookId]);

  // Create a pre-populated book draft when navigated from a play detail page
  useEffect(() => {
    if (!seedFromPlay) return;
    const seededBook = createNewDiaryBook({
      title: `По мотивам пьесы «${seedFromPlay.title}»`,
      coverUrl: seedFromPlay.coverUrl,
      plotIdea: `Авторская версия или продолжение «${seedFromPlay.title}»`,
      characters: seedFromPlay.characters.map((c) => c.name),
      setting: seedFromPlay.setting,
      annotation: `Творческая книга по мотивам произведения А. Н. Островского «${seedFromPlay.title}» (${seedFromPlay.year}).`,
      pages: [
        {
          id: `page-${Date.now()}-1`,
          chapterTitle: `Глава I. После занавеса «${seedFromPlay.title}»`,
          text: '',
          imageUrl: seedFromPlay.coverUrl,
          imageCaption: seedFromPlay.coverAlt,
          imageSize: 'medium',
          layout: 'image-top',
        },
      ],
    });
    setBooks((prev) => [seededBook, ...prev]);
    setActiveBookId(seededBook.id);
    setActivePageIndex(0);
    setAiPanelOpen(false);
    setAiSuggestion(null);
    setAiError(null);
    setSaveNotice(`Создан черновик по мотивам пьесы «${seedFromPlay.title}»`);
    setMode('editor');
    onConsumePlaySeed?.();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [seedFromPlay, onConsumePlaySeed]);

  const activeBook = useMemo(
    () => books.find((b) => b.id === activeBookId) ?? null,
    [books, activeBookId],
  );

  const activePage: DiaryPage | null = useMemo(() => {
    if (!activeBook || activeBook.pages.length === 0) return null;
    const clampedIndex = Math.min(activePageIndex, activeBook.pages.length - 1);
    return activeBook.pages[clampedIndex] ?? null;
  }, [activeBook, activePageIndex]);

  useEffect(() => {
    if (activeBook && activePageIndex >= activeBook.pages.length) {
      setActivePageIndex(Math.max(0, activeBook.pages.length - 1));
    }
  }, [activeBook, activePageIndex]);

  const filteredIllustrations = useMemo(() => {
    if (galleryCategory === 'Все') return DIARY_ILLUSTRATION_LIBRARY;
    return DIARY_ILLUSTRATION_LIBRARY.filter((item) => item.category === galleryCategory);
  }, [galleryCategory]);

  // Helpers to update active book cleanly
  const updateBookById = (bookId: string, updater: (prev: DiaryBook) => DiaryBook) => {
    const today = formatRussianDate();
    setBooks((prev) =>
      prev.map((book) => (book.id === bookId ? { ...updater(book), updatedAt: today } : book)),
    );
  };

  const updateActivePage = (updater: (page: DiaryPage) => DiaryPage) => {
    if (!activeBook || !activePage) return;
    updateBookById(activeBook.id, (prev) => ({
      ...prev,
      pages: prev.pages.map((p) => (p.id === activePage.id ? updater(p) : p)),
    }));
  };

  // Start new book setup wizard
  const openNewBookSetup = () => {
    setEditingMetadataBookId(null);
    setSetupTitle('');
    setSetupAuthor('');
    setSetupAnnotation('');
    setSetupCoverUrl(DIARY_COVER_OPTIONS[0].imageUrl);
    setSetupPlotChoice(PLOT_OPTIONS[0]);
    setSetupCustomPlot('');
    setSetupCharacters(['Катерина Кабанова', 'Механик Кулигин']);
    setSetupCustomCharacter('');
    setSetupSetting(DIARY_SETTINGS[0]);
    setSetupError(null);
    setMode('setup');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Edit existing book metadata
  const openEditBookSetup = (book: DiaryBook) => {
    setEditingMetadataBookId(book.id);
    setSetupTitle(book.title);
    setSetupAuthor(book.author);
    setSetupAnnotation(book.annotation);
    setSetupCoverUrl(book.coverUrl);
    const isPreset = PLOT_OPTIONS.slice(0, -1).includes(book.plotIdea);
    if (isPreset) {
      setSetupPlotChoice(book.plotIdea);
      setSetupCustomPlot('');
    } else {
      setSetupPlotChoice('Придумать свою историю');
      setSetupCustomPlot(book.plotIdea);
    }
    setSetupCharacters(book.characters);
    setSetupCustomCharacter('');
    setSetupSetting(book.setting || DIARY_SETTINGS[0]);
    setSetupError(null);
    setMode('setup');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleSetupCharacter = (name: string) => {
    setSetupCharacters((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name],
    );
  };

  const handleAddCustomCharacter = () => {
    const clean = setupCustomCharacter.trim();
    if (!clean) return;
    if (!setupCharacters.includes(clean)) {
      setSetupCharacters((prev) => [...prev, clean]);
    }
    setSetupCustomCharacter('');
  };

  const handleSubmitSetup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = setupTitle.trim();
    const cleanAuthor = setupAuthor.trim() || 'Юный автор';
    if (!cleanTitle) {
      setSetupError('Пожалуйста, придумайте название для вашей книги.');
      return;
    }

    const resolvedPlot =
      setupPlotChoice === 'Придумать свою историю'
        ? setupCustomPlot.trim() || 'Собственный авторский сюжет'
        : setupPlotChoice;

    if (editingMetadataBookId) {
      updateBookById(editingMetadataBookId, (prev) => ({
        ...prev,
        title: cleanTitle,
        author: cleanAuthor,
        annotation: setupAnnotation.trim(),
        coverUrl: setupCoverUrl,
        plotIdea: resolvedPlot,
        characters: setupCharacters.length > 0 ? setupCharacters : ['Катерина Кабанова'],
        setting: setupSetting,
      }));
      setActiveBookId(editingMetadataBookId);
    } else {
      const created = createNewDiaryBook({
        title: cleanTitle,
        author: cleanAuthor,
        annotation:
          setupAnnotation.trim() ||
          `Авторская книга по мотивам драмы «Гроза». Замысел: ${resolvedPlot}.`,
        coverUrl: setupCoverUrl,
        plotIdea: resolvedPlot,
        characters: setupCharacters.length > 0 ? setupCharacters : ['Катерина Кабанова'],
        setting: setupSetting,
        pages: [
          {
            id: `page-${Date.now()}-1`,
            chapterTitle: 'Глава I. Начало пути',
            text: '',
            imageUrl:
              setupCoverUrl || '/src/assets/images/watercolor_volga_dawn_hero_1797109088787.jpg',
            imageCaption: setupSetting,
            imageSize: 'medium',
            layout: 'image-top',
          },
        ],
      });
      setBooks((prev) => [created, ...prev]);
      setActiveBookId(created.id);
      setActivePageIndex(0);
    }

    setAiSuggestion(null);
    setAiError(null);
    setMode('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartFromTemplate = (tpl: DiaryTemplate) => {
    const newBook = createBookFromTemplate(tpl);
    setBooks((prev) => [newBook, ...prev]);
    setActiveBookId(newBook.id);
    setActivePageIndex(0);
    setAiSuggestion(null);
    setAiError(null);
    setMode('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCloneBookToLibrary = (source: DiaryBook) => {
    const today = formatRussianDate();
    const cloned: DiaryBook = {
      ...source,
      id: `book-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${source.title} (копия)`,
      status: 'draft',
      shareId: undefined,
      createdAt: today,
      updatedAt: today,
      pages: source.pages.map((p, idx) => ({
        ...p,
        id: `page-${Date.now()}-${idx + 1}`,
      })),
    };
    setBooks((prev) => [cloned, ...prev]);
    setReaderBook(null);
    setReaderIsExternal(false);
    setActiveBookId(cloned.id);
    setActivePageIndex(0);
    setMode('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Page management inside Editor
  const handleAddPage = () => {
    if (!activeBook) return;
    const nextNum = activeBook.pages.length + 1;
    const newPage: DiaryPage = {
      id: `page-${Date.now()}-${nextNum}`,
      chapterTitle: `Глава ${nextNum}`,
      text: '',
      imageSize: 'medium',
      layout: 'image-top',
    };
    updateBookById(activeBook.id, (prev) => ({
      ...prev,
      pages: [...prev.pages, newPage],
    }));
    setActivePageIndex(activeBook.pages.length);
  };

  const handleMovePage = (index: number, direction: -1 | 1) => {
    if (!activeBook) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= activeBook.pages.length) return;
    updateBookById(activeBook.id, (prev) => {
      const nextPages = [...prev.pages];
      const [moved] = nextPages.splice(index, 1);
      nextPages.splice(targetIndex, 0, moved);
      return { ...prev, pages: nextPages };
    });
    if (activePageIndex === index) {
      setActivePageIndex(targetIndex);
    } else if (activePageIndex === targetIndex) {
      setActivePageIndex(index);
    }
  };

  const handleDeletePage = (index: number) => {
    if (!activeBook || activeBook.pages.length <= 1) return;
    updateBookById(activeBook.id, (prev) => ({
      ...prev,
      pages: prev.pages.filter((_, idx) => idx !== index),
    }));
    setActivePageIndex((prevIdx) => Math.max(0, Math.min(prevIdx, activeBook.pages.length - 2)));
  };

  const handleManualSave = () => {
    saveDiaryBooks(books);
    setSaveNotice('Книга сохранена в «Мои книги».');
    window.setTimeout(() => setSaveNotice(null), 2600);
  };

  const handleToggleBookStatus = (bookId: string) => {
    updateBookById(bookId, (prev) => ({
      ...prev,
      status: prev.status === 'completed' ? 'draft' : 'completed',
    }));
  };

  // Upload image handler for page or cover
  const handleUploadImage = async (
    file: File | undefined,
    target: 'page' | 'cover',
  ) => {
    if (!file) return;
    setUploadNotice(null);
    setAiImageError(null);
    try {
      const dataUrl = await compressImageFile(file);
      if (target === 'cover') {
        setSetupCoverUrl(dataUrl);
        setGalleryTarget(null);
      } else {
        updateActivePage((prev) => ({
          ...prev,
          imageUrl: dataUrl,
          imageCaption: prev.imageCaption || file.name.replace(/\.[^/.]+$/, ''),
          layout: prev.layout === 'text-only' ? 'image-top' : prev.layout,
        }));
        setGalleryTarget(null);
      }
    } catch (err) {
      setUploadNotice(
        err instanceof Error ? err.message : 'Не удалось обработать загруженное фото.',
      );
    }
  };

  // Optional AI illustration generation inside Illustration Picker
  const handleGenerateAiIllustration = async () => {
    const cleanPrompt = aiImagePrompt.trim();
    if (!cleanPrompt || aiImageLoading) return;
    setAiImageLoading(true);
    setAiImageError(null);
    try {
      const resp = await fetch('/api/generate-object-illustration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemName: cleanPrompt,
          description: activeBook
            ? `Литературная сцена по мотивам «Грозы» Островского: ${activeBook.setting}`
            : 'Акварельная книжная иллюстрация в духе XIX века',
          aspectRatio: galleryTarget === 'cover' ? '3:4' : '4:3',
        }),
      });
      const data = (await resp.json()) as {
        imageDataUrl?: string;
        error?: string;
        requiresPaidKey?: boolean;
      };
      if (!resp.ok || !data.imageDataUrl) {
        throw new Error(
          data.error || 'Не удалось сгенерировать иллюстрацию. Выберите рисунок из галереи ниже.',
        );
      }
      if (galleryTarget === 'cover') {
        setSetupCoverUrl(data.imageDataUrl);
      } else {
        updateActivePage((prev) => ({
          ...prev,
          imageUrl: data.imageDataUrl,
          imageCaption: cleanPrompt,
          layout: prev.layout === 'text-only' ? 'image-top' : prev.layout,
        }));
      }
      setAiImagePrompt('');
      setGalleryTarget(null);
    } catch (err) {
      setAiImageError(
        err instanceof Error
          ? err.message
          : 'Генерация недоступна. Используйте 19 готовых иллюстраций из галереи или загрузите своё фото.',
      );
    } finally {
      setAiImageLoading(false);
    }
  };

  // AI Author Assistant call
  const handleAskAiAssistant = async (action: AiActionKey) => {
    if (!activeBook || !activePage || aiLoadingAction) return;
    if (action === 'custom' && !aiCustomQuestion.trim()) {
      setAiError('Напишите свой вопрос помощнику.');
      return;
    }

    setAiLoadingAction(action);
    setAiError(null);
    setCopiedAi(false);

    try {
      const resp = await fetch('/api/diary/ai-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          bookTitle: activeBook.title,
          plotIdea: activeBook.plotIdea,
          characters: activeBook.characters,
          setting: activeBook.setting,
          chapterTitle: activePage.chapterTitle,
          currentText: activePage.text,
          customQuestion: action === 'custom' ? aiCustomQuestion.trim() : undefined,
        }),
      });
      const data = (await resp.json()) as { suggestion?: string; error?: string };
      if (!resp.ok || !data.suggestion) {
        throw new Error(data.error || 'Помощник ИИ временно недоступен.');
      }
      setAiSuggestion(data.suggestion);
      if (action === 'custom') {
        setAiCustomQuestion('');
      }
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Ошибка соединения с литературным наставником ИИ.',
      );
    } finally {
      setAiLoadingAction(null);
    }
  };

  // Share book via POST /api/diary/share
  const handleShareBook = async (book: DiaryBook): Promise<string | null> => {
    try {
      const resp = await fetch('/api/diary/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: book.title,
          author: book.author,
          annotation: book.annotation,
          coverUrl: book.coverUrl,
          plotIdea: book.plotIdea,
          characters: book.characters,
          setting: book.setting,
          status: book.status,
          createdAt: book.createdAt,
          pages: book.pages,
        }),
      });
      const data = (await resp.json()) as {
        shareId?: string;
        sharePath?: string;
        error?: string;
      };
      if (!resp.ok || !data.shareId) {
        throw new Error(data.error || 'Не удалось опубликовать ссылку.');
      }
      const url = `${window.location.origin}/?diaryShare=${data.shareId}`;
      updateBookById(book.id, (prev) => ({ ...prev, shareId: data.shareId }));
      return url;
    } catch (err) {
      setLibraryBanner(
        err instanceof Error ? err.message : 'Ошибка при создании ссылки на книгу.',
      );
      return null;
    }
  };

  const handleLibraryShareClick = async (book: DiaryBook) => {
    setLibraryBanner(null);
    const link = await handleShareBook(book);
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setLibraryBanner(`Ссылка на книгу «${book.title}» скопирована: ${link}`);
    } catch {
      setLibraryBanner(`Ссылка на книгу «${book.title}»: ${link}`);
    }
  };

  const wordCount = useMemo(() => {
    if (!activePage?.text.trim()) return 0;
    return activePage.text.trim().split(/\s+/).length;
  }, [activePage?.text]);

  return (
    <>
      <div className="no-print pb-20">
        {/* Shared book status notice */}
        {(sharedLoading || sharedError) && (
          <div className="mx-auto max-w-[1360px] px-6 pt-6">
            {sharedLoading && (
              <div className="rounded-md border border-[#8E4963]/55 bg-[#28111B] px-4 py-3 text-sm text-[#EAD3DC]">
                Открываем книгу по опубликованной ссылке…
              </div>
            )}
            {sharedError && (
              <div className="flex items-center justify-between rounded-md border border-[#E1889B]/55 bg-[#521A2B]/80 px-4 py-3 text-sm text-[#F4B4C2]">
                <span>{sharedError}</span>
                <button
                  type="button"
                  onClick={() => {
                    setSharedError(null);
                    onClearSharedId?.();
                  }}
                  className="cursor-pointer font-medium underline"
                >
                  Скрыть
                </button>
              </div>
            )}
          </div>
        )}

        {/* ================= 1. LANDING MODE ================= */}
        {mode === 'landing' && (
          <div className="space-y-16">
            {/* Hero section (Dark Rose Workshop) */}
            <section className="relative overflow-hidden border-b border-[#8E4963]/40 bg-[#1A0B12]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 62% 58% at 84% 20%, rgba(142, 73, 99, 0.28), transparent 60%), radial-gradient(ellipse 46% 46% at 14% 84%, rgba(212, 165, 181, 0.14), transparent 54%)',
                }}
              />

              <div className="relative mx-auto grid max-w-[1360px] grid-cols-1 items-center gap-10 px-6 py-12 lg:grid-cols-12 lg:py-16">
                <div className="animate-album-reveal space-y-6 lg:col-span-6">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium uppercase tracking-[0.18em] text-[#E2B5C4]">
                    <span>Творческая мастерская «Тёмная роза»</span>
                    <span aria-hidden="true" className="text-[#8E4963]">
                      ·
                    </span>
                    <span className="text-[#CFAAB6]">По мотивам драмы «Гроза»</span>
                  </div>

                  <div className="space-y-2">
                    <h1 className="font-serif text-5xl font-semibold leading-[1.04] tracking-tight text-[#F6EAEF] sm:text-6xl">
                      Личный дневник
                    </h1>
                    <p className="font-serif text-2xl italic text-[#E2B5C4]">
                      Твоя история начинается здесь…
                    </p>
                  </div>

                  <div className="flex items-center gap-3" aria-hidden="true">
                    <div className="h-px w-16 bg-[#8E4963]" />
                    <div className="h-1.5 w-1.5 rotate-45 border border-[#D4A5B5]" />
                    <div className="h-px flex-1 max-w-[160px] bg-[#D4A5B5]/45" />
                  </div>

                  <p className="max-w-[58ch] text-base leading-relaxed text-[#EAD3DC]">
                    Создай собственную книгу по мотивам пьесы «Гроза». Придумай продолжение
                    истории, измени судьбы героев, представь альтернативный финал или расскажи
                    события глазами любимого персонажа.
                  </p>

                  <div className="flex flex-wrap items-center gap-3.5 pt-2">
                    <button
                      type="button"
                      onClick={openNewBookSetup}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#8B3F59] px-6 py-3 text-sm font-medium text-[#F6EAEF] shadow-xs transition-colors hover:bg-[#9E4B67] whitespace-nowrap"
                    >
                      <Feather className="h-4 w-4" />
                      <span>Создать свою книгу</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMode('library')}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#5E283D] px-5 py-3 text-sm font-medium text-[#F6EAEF] transition-colors hover:bg-[#73324B] whitespace-nowrap"
                    >
                      <Library className="h-4 w-4" />
                      <span>Мои книги ({books.length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMode('examples')}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#8E4963]/55 bg-[#2B121D] px-5 py-3 text-sm font-medium text-[#F6EAEF] transition-colors hover:border-[#D4A5B5] hover:bg-[#3A1927] whitespace-nowrap"
                    >
                      <BookOpen className="h-4 w-4 text-[#E2B5C4]" />
                      <span>Посмотреть примеры</span>
                    </button>
                  </div>
                </div>

                <div className="animate-album-reveal lg:col-span-6">
                  <figure>
                    <div className="portrait-art-frame p-2">
                      <img
                        src={DIARY_HERO_ILLUSTRATION_URL}
                        alt="Акварельная иллюстрация: старинная книга в кожаном переплёте, перо, чернильница и этюды Волги"
                        referrerPolicy="no-referrer"
                        style={{ filter: 'sepia(0.18) hue-rotate(308deg) saturate(0.92)' }}
                        className="aspect-video w-full rounded border border-[#8E4963]/45 object-cover"
                      />
                    </div>
                    <figcaption className="mt-2.5 flex items-center justify-between text-xs italic text-[#CFAAB6]">
                      <span>Литературный альбом и творческая мастерская читателя</span>
                      <span className="font-mono not-italic text-[#E2B5C4]">Storybird · XIX век</span>
                    </figcaption>
                  </figure>
                </div>
              </div>
            </section>

            {/* 5 Ready Creative Templates */}
            <section className="mx-auto max-w-[1360px] px-6 space-y-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="space-y-2">
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#CFAAB6]">
                    С чего начать книгу
                  </p>
                  <h2 className="font-serif text-3xl font-semibold text-[#F6EAEF] sm:text-4xl">
                    Творческие шаблоны для вдохновения
                  </h2>
                </div>
                <p className="max-w-md text-sm leading-relaxed text-[#CFAAB6]">
                  Выберите готовый замысел — в редакторе вы сможете свободно менять текст, главы,
                  героев и иллюстрации.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {DIARY_TEMPLATES.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="album-card album-card-interactive flex flex-col overflow-hidden rounded-lg"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden border-b border-[#8E4963]/35 bg-[#1F0C15]">
                      <img
                        src={tpl.coverUrl}
                        alt={tpl.title}
                        referrerPolicy="no-referrer"
                        style={{ filter: 'sepia(0.18) hue-rotate(308deg) saturate(0.92)' }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-6 space-y-4">
                      <div className="space-y-2">
                        <p className="font-mono text-xs text-[#E2B5C4]">{tpl.subtitle}</p>
                        <h3 className="font-serif text-2xl font-semibold text-[#F6EAEF]">
                          {tpl.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-[#CFAAB6]">{tpl.description}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleStartFromTemplate(tpl)}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#8E4963]/65 bg-[#2B121D] px-4 py-2.5 text-sm font-medium text-[#F6EAEF] transition-colors hover:border-[#D4A5B5] hover:bg-[#8B3F59]"
                      >
                        <Edit3 className="h-4 w-4" />
                        <span>Открыть по шаблону</span>
                      </button>
                    </div>
                  </div>
                ))}

                {/* 6th card: Custom blank book */}
                <div className="album-card album-card-interactive flex flex-col justify-between rounded-lg bg-[#28111B] p-7">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-[#CFAAB6]">
                      <span className="font-mono text-[#E2B5C4]">Чистый лист</span>
                      <Sparkles className="h-4 w-4 text-[#D4A5B5]" />
                    </div>
                    <h3 className="font-serif text-3xl font-semibold text-[#F6EAEF]">
                      Придумать свою историю с нуля
                    </h3>
                    <p className="text-sm leading-relaxed text-[#CFAAB6]">
                      Задайте название книги, выберите обложку, персонажей, место действия и создайте
                      любое количество страниц с акварельными иллюстрациями и подсказками ИИ.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openNewBookSetup}
                    className="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#8B3F59] px-5 py-3 text-sm font-medium text-[#F6EAEF] hover:bg-[#9E4B67]"
                  >
                    <span>Настроить свою книгу</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================= 2. BOOK CREATION / METADATA SETUP ================= */}
        {mode === 'setup' && (
          <div className="mx-auto max-w-[1060px] px-6 pt-10 space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#8E4963]/40 pb-5">
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#CFAAB6]">
                  {editingMetadataBookId ? 'Настройки книги' : 'Шаг 1 · Замысел книги'}
                </p>
                <h1 className="font-serif text-4xl font-semibold text-[#F6EAEF]">
                  {editingMetadataBookId
                    ? 'Оформление и параметры книги'
                    : 'Создание собственной книги'}
                </h1>
              </div>

              <button
                type="button"
                onClick={() => setMode(editingMetadataBookId ? 'editor' : 'landing')}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#8E4963]/55 bg-[#2B121D] px-4 py-2 text-sm font-medium text-[#F6EAEF] hover:border-[#D4A5B5] hover:bg-[#3A1927]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Назад</span>
              </button>
            </div>

            <form
              onSubmit={handleSubmitSetup}
              className="album-card rounded-xl p-6 sm:p-8 space-y-8"
            >
              {setupError && (
                <div className="rounded-md border border-[#E1889B]/55 bg-[#521A2B]/80 px-4 py-3 text-sm text-[#F4B4C2]">
                  {setupError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* Left 5 cols: Cover selector */}
                <div className="space-y-4 lg:col-span-5">
                  <label className="block text-sm font-semibold text-[#F6EAEF]">
                    Обложка книги
                  </label>
                  <div className="overflow-hidden rounded-lg border-2 border-[#8E4963]/60 bg-[#1F0C15] p-2.5">
                    <img
                      src={setupCoverUrl}
                      alt="Выбранная обложка книги"
                      referrerPolicy="no-referrer"
                      style={{ filter: 'sepia(0.18) hue-rotate(308deg) saturate(0.92)' }}
                      className="aspect-[3/4] w-full rounded object-cover"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {DIARY_COVER_OPTIONS.map((cover) => {
                      const active = setupCoverUrl === cover.imageUrl;
                      return (
                        <button
                          key={cover.id}
                          type="button"
                          onClick={() => setSetupCoverUrl(cover.imageUrl)}
                          className={`cursor-pointer overflow-hidden rounded border-2 p-0.5 text-left transition-colors ${
                            active
                              ? 'border-[#D4A5B5] bg-[#5E283D]/50'
                              : 'border-[#8E4963]/40 hover:border-[#D4A5B5]'
                          }`}
                          title={cover.label}
                        >
                          <img
                            src={cover.imageUrl}
                            alt={cover.label}
                            referrerPolicy="no-referrer"
                            style={{ filter: 'sepia(0.18) hue-rotate(308deg) saturate(0.92)' }}
                            className="aspect-[3/4] w-full rounded-xs object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setGalleryTarget('cover');
                        setAiImageError(null);
                      }}
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#8E4963]/55 bg-[#2B121D] px-3 py-2 text-xs font-medium text-[#F6EAEF] hover:border-[#D4A5B5] hover:bg-[#3A1927]"
                    >
                      <ImageIcon className="h-3.5 w-3.5 text-[#E2B5C4]" />
                      <span>Из библиотеки (11 тем)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => coverUploadInputRef.current?.click()}
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#8E4963]/55 bg-[#28111B] px-3 py-2 text-xs font-medium text-[#F6EAEF] hover:border-[#D4A5B5] hover:bg-[#3A1927]"
                    >
                      <Upload className="h-3.5 w-3.5 text-[#E2B5C4]" />
                      <span>Загрузить обложку</span>
                    </button>
                    <input
                      ref={coverUploadInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => void handleUploadImage(e.target.files?.[0], 'cover')}
                    />
                  </div>
                </div>

                {/* Right 7 cols: Title, Author, Annotation, Plot, Characters, Setting */}
                <div className="space-y-5 lg:col-span-7">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label htmlFor="diary-title" className="block text-sm font-semibold text-[#F6EAEF]">
                        Название книги *
                      </label>
                      <input
                        id="diary-title"
                        type="text"
                        value={setupTitle}
                        onChange={(e) => setSetupTitle(e.target.value)}
                        placeholder="Например: Свет над Калиновом"
                        maxLength={160}
                        className="w-full rounded-md border border-[#8E4963]/55 bg-[#1F0C15] px-3.5 py-2.5 text-sm text-[#F6EAEF] placeholder:text-[#CFAAB6]/60 focus:border-[#D4A5B5] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="diary-author" className="block text-sm font-semibold text-[#F6EAEF]">
                        Имя автора
                      </label>
                      <input
                        id="diary-author"
                        type="text"
                        value={setupAuthor}
                        onChange={(e) => setSetupAuthor(e.target.value)}
                        placeholder="Ваше имя или псевдоним"
                        maxLength={120}
                        className="w-full rounded-md border border-[#8E4963]/55 bg-[#1F0C15] px-3.5 py-2.5 text-sm text-[#F6EAEF] placeholder:text-[#CFAAB6]/60 focus:border-[#D4A5B5] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="diary-annotation" className="block text-sm font-semibold text-[#F6EAEF]">
                      Краткое описание или аннотация
                    </label>
                    <textarea
                      id="diary-annotation"
                      rows={3}
                      value={setupAnnotation}
                      onChange={(e) => setSetupAnnotation(e.target.value)}
                      placeholder="О чём ваша книга? Какие события или вопросы в ней раскрываются?"
                      maxLength={800}
                      className="w-full rounded-md border border-[#8E4963]/55 bg-[#1F0C15] px-3.5 py-2.5 text-sm text-[#F6EAEF] placeholder:text-[#CFAAB6]/60 focus:border-[#D4A5B5] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="diary-plot" className="block text-sm font-semibold text-[#F6EAEF]">
                      Выбор сюжета или темы
                    </label>
                    <select
                      id="diary-plot"
                      value={setupPlotChoice}
                      onChange={(e) => setSetupPlotChoice(e.target.value)}
                      className="w-full rounded-md border border-[#8E4963]/55 bg-[#1F0C15] px-3.5 py-2.5 text-sm text-[#F6EAEF] focus:border-[#D4A5B5] focus:outline-none"
                    >
                      {PLOT_OPTIONS.map((opt) => (
                        <option key={opt} value={opt} className="bg-[#1F0C15] text-[#F6EAEF]">
                          {opt}
                        </option>
                      ))}
                    </select>
                    {setupPlotChoice === 'Придумать свою историю' && (
                      <input
                        type="text"
                        value={setupCustomPlot}
                        onChange={(e) => setSetupCustomPlot(e.target.value)}
                        placeholder="Опишите ваш собственный замысел истории..."
                        maxLength={200}
                        className="mt-2 w-full rounded-md border border-[#8E4963]/55 bg-[#1F0C15] px-3.5 py-2 text-sm text-[#F6EAEF] placeholder:text-[#CFAAB6]/60 focus:border-[#D4A5B5] focus:outline-none"
                      />
                    )}
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="diary-setting" className="block text-sm font-semibold text-[#F6EAEF]">
                      Место действия
                    </label>
                    <select
                      id="diary-setting"
                      value={setupSetting}
                      onChange={(e) => setSetupSetting(e.target.value)}
                      className="w-full rounded-md border border-[#8E4963]/55 bg-[#1F0C15] px-3.5 py-2.5 text-sm text-[#F6EAEF] focus:border-[#D4A5B5] focus:outline-none"
                    >
                      {DIARY_SETTINGS.map((st) => (
                        <option key={st} value={st} className="bg-[#1F0C15] text-[#F6EAEF]">
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <span className="block text-sm font-semibold text-[#F6EAEF]">
                      Персонажи книги (можно выбрать несколько)
                    </span>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {DIARY_CHARACTERS.map((char) => {
                        const checked = setupCharacters.includes(char);
                        return (
                          <button
                            key={char}
                            type="button"
                            onClick={() => toggleSetupCharacter(char)}
                            className={`flex cursor-pointer items-center justify-between rounded-md border px-3 py-2 text-left text-xs font-medium transition-colors ${
                              checked
                                ? 'border-[#D4A5B5] bg-[#8B3F59]/35 text-[#F6EAEF]'
                                : 'border-[#8E4963]/45 bg-[#2B121D] text-[#EAD3DC] hover:border-[#D4A5B5]'
                            }`}
                          >
                            <span>{char}</span>
                            {checked && <Check className="h-3.5 w-3.5 shrink-0 text-[#E2B5C4]" />}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={setupCustomCharacter}
                        onChange={(e) => setSetupCustomCharacter(e.target.value)}
                        placeholder="Добавить своего героя..."
                        maxLength={80}
                        className="flex-1 rounded-md border border-[#8E4963]/50 bg-[#1F0C15] px-3 py-1.5 text-xs text-[#F6EAEF] placeholder:text-[#CFAAB6]/60 focus:border-[#D4A5B5] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomCharacter}
                        className="cursor-pointer rounded-md border border-[#8E4963]/55 bg-[#2B121D] px-3 py-1.5 text-xs font-medium text-[#F6EAEF] hover:border-[#D4A5B5] hover:bg-[#3A1927]"
                      >
                        Добавить
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#8E4963]/40 pt-6">
                <button
                  type="button"
                  onClick={() => setMode(editingMetadataBookId ? 'editor' : 'landing')}
                  className="cursor-pointer rounded-md border border-[#8E4963]/55 bg-[#2B121D] px-5 py-2.5 text-sm font-medium text-[#F6EAEF] hover:border-[#D4A5B5] hover:bg-[#3A1927]"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#8B3F59] px-6 py-2.5 text-sm font-medium text-[#F6EAEF] hover:bg-[#9E4B67]"
                >
                  <Feather className="h-4 w-4" />
                  <span>
                    {editingMetadataBookId ? 'Сохранить параметры' : 'Открыть редактор страниц'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ================= 3. STORYBIRD-STYLE VISUAL BOOK EDITOR ================= */}
        {mode === 'editor' && activeBook && activePage && (
          <div className="mx-auto max-w-[1360px] px-4 pt-6 sm:px-6 space-y-6">
            {/* Top Studio Bar */}
            <div className="rounded-lg border border-[#8E4963]/50 bg-[#220E17] px-4 py-3.5 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMode('library')}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#8E4963]/55 bg-[#2B121D] px-3 py-1.5 text-xs font-medium text-[#F6EAEF] hover:border-[#D4A5B5] hover:bg-[#3A1927]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Мои книги</span>
                  </button>

                  <div className="min-w-0">
                    <h1 className="truncate font-serif text-2xl font-semibold text-[#F6EAEF]">
                      «{activeBook.title}»
                    </h1>
                    <p className="truncate text-xs text-[#CFAAB6]">
                      Автор: {activeBook.author} · {activeBook.pages.length}{' '}
                      {activeBook.pages.length === 1 ? 'страница' : 'страниц'}
                      {saveNotice ? ` · ${saveNotice}` : ' · Автосохранение'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleBookStatus(activeBook.id)}
                    className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                      activeBook.status === 'completed'
                        ? 'border-[#D4A5B5] bg-[#8B3F59]/35 text-[#F6EAEF]'
                        : 'border-[#8E4963]/55 bg-[#2B121D] text-[#CFAAB6]'
                    }`}
                  >
                    Статус: {activeBook.status === 'completed' ? 'Завершена' : 'Черновик'}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditBookSetup(activeBook)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#8E4963]/55 bg-[#2B121D] px-3 py-1.5 text-xs font-medium text-[#F6EAEF] hover:border-[#D4A5B5] hover:bg-[#3A1927]"
                  >
                    <Settings className="h-3.5 w-3.5 text-[#E2B5C4]" />
                    <span>Настройки книги</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAiPanelOpen((v) => !v)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      aiPanelOpen
                        ? 'bg-[#8B3F59] text-[#F6EAEF]'
                        : 'border border-[#D4A5B5]/60 bg-[#5E283D]/60 text-[#F6EAEF] hover:bg-[#8B3F59]'
                    }`}
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>Помощь ИИ</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleManualSave}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#8E4963]/55 bg-[#2B121D] px-3 py-1.5 text-xs font-medium text-[#E5C3CE] hover:border-[#D4A5B5] hover:bg-[#3A1927]"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Сохранить</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setReaderBook(activeBook);
                      setReaderIsExternal(false);
                      setReaderAutoPrint(false);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#8B3F59] px-3.5 py-1.5 text-xs font-medium text-[#F6EAEF] hover:bg-[#9E4B67]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Предпросмотр</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Editor 3-Area Workspace */}
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              {/* Left Sidebar: Pages Structure */}
              <aside className="album-card rounded-lg p-4 space-y-4 lg:col-span-3">
                <div className="flex items-center justify-between border-b border-[#8E4963]/35 pb-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#F6EAEF]">
                    <Layers className="h-4 w-4 text-[#E2B5C4]" />
                    <span>Страницы книги</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddPage}
                    className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#8B3F59] px-2.5 py-1 text-xs font-medium text-[#F6EAEF] hover:bg-[#9E4B67]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Добавить</span>
                  </button>
                </div>

                <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                  {activeBook.pages.map((page, idx) => {
                    const isCurrent = idx === activePageIndex;
                    return (
                      <div
                        key={page.id}
                        className={`rounded-md border p-2.5 transition-colors ${
                          isCurrent
                            ? 'border-[#D4A5B5] bg-[#5E283D]/55'
                            : 'border-[#8E4963]/40 bg-[#1F0C15] hover:border-[#D4A5B5]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setActivePageIndex(idx)}
                            className="flex-1 cursor-pointer text-left min-w-0"
                          >
                            <p className="font-mono text-[11px] text-[#E2B5C4]">
                              Страница {idx + 1}
                            </p>
                            <p className="truncate font-serif text-base font-semibold text-[#F6EAEF]">
                              {page.chapterTitle || `Глава ${idx + 1}`}
                            </p>
                          </button>

                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              aria-label="Переместить страницу вверх"
                              disabled={idx === 0}
                              onClick={() => handleMovePage(idx, -1)}
                              className="cursor-pointer rounded p-1 text-[#CFAAB6] hover:bg-[#3A1927] hover:text-[#F6EAEF] disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Переместить страницу вниз"
                              disabled={idx === activeBook.pages.length - 1}
                              onClick={() => handleMovePage(idx, 1)}
                              className="cursor-pointer rounded p-1 text-[#CFAAB6] hover:bg-[#3A1927] hover:text-[#F6EAEF] disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            {activeBook.pages.length > 1 && (
                              <button
                                type="button"
                                aria-label="Удалить страницу"
                                onClick={() => handleDeletePage(idx)}
                                className="cursor-pointer rounded p-1 text-[#F4B4C2] hover:bg-[#521A2B]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Quick AI Assistant CTA if closed */}
                {!aiPanelOpen && (
                  <button
                    type="button"
                    onClick={() => setAiPanelOpen(true)}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#D4A5B5]/55 bg-[#5E283D]/55 px-3 py-2.5 text-xs font-medium text-[#F6EAEF] hover:bg-[#8B3F59]"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>Открыть помощник ИИ</span>
                  </button>
                )}
              </aside>

              {/* Center Canvas: Book Page Sheet */}
              <section
                className={`album-card rounded-xl p-5 sm:p-8 space-y-6 ${
                  aiPanelOpen ? 'lg:col-span-5' : 'lg:col-span-9'
                }`}
              >
                {/* Page Navigation & Layout Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#8E4963]/40 pb-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={activePageIndex === 0}
                      onClick={() => setActivePageIndex((i) => Math.max(0, i - 1))}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#8E4963]/55 bg-[#2B121D] px-3 py-1.5 text-xs font-medium text-[#F6EAEF] hover:border-[#D4A5B5] disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>Предыдущая страница</span>
                    </button>

                    <span className="font-mono text-xs text-[#CFAAB6] px-2 tabular-nums">
                      {activePageIndex + 1} / {activeBook.pages.length}
                    </span>

                    <button
                      type="button"
                      disabled={activePageIndex >= activeBook.pages.length - 1}
                      onClick={() =>
                        setActivePageIndex((i) => Math.min(activeBook.pages.length - 1, i + 1))
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#8E4963]/55 bg-[#2B121D] px-3 py-1.5 text-xs font-medium text-[#F6EAEF] hover:border-[#D4A5B5] disabled:opacity-40"
                    >
                      <span>Следующая страница</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddPage}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#5E283D] px-3.5 py-1.5 text-xs font-medium text-[#F6EAEF] hover:bg-[#73324B]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Добавить страницу</span>
                  </button>
                </div>

                {/* Layout & Image Size Controls */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-[#8E4963]/40 bg-[#1F0C15] px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-[#CFAAB6]">Расположение:</span>
                    {LAYOUT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateActivePage((prev) => ({ ...prev, layout: opt.id }))
                        }
                        className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                          activePage.layout === opt.id
                            ? 'bg-[#8B3F59] text-[#F6EAEF]'
                            : 'bg-[#2B121D] text-[#EAD3DC] hover:bg-[#3A1927]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {activePage.layout !== 'text-only' && activePage.imageUrl && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-[#CFAAB6]">Размер рисунка:</span>
                      {IMAGE_SIZE_OPTIONS.map((sz) => (
                        <button
                          key={sz.id}
                          type="button"
                          onClick={() =>
                            updateActivePage((prev) => ({ ...prev, imageSize: sz.id }))
                          }
                          className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                            activePage.imageSize === sz.id
                              ? 'bg-[#8B3F59] text-[#F6EAEF]'
                              : 'bg-[#2B121D] text-[#EAD3DC] hover:bg-[#3A1927]'
                          }`}
                        >
                          {sz.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Chapter Title Input */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="chapter-title-input"
                    className="block text-xs uppercase tracking-wider text-[#CFAAB6]"
                  >
                    Заголовок главы или страницы
                  </label>
                  <input
                    id="chapter-title-input"
                    type="text"
                    value={activePage.chapterTitle}
                    onChange={(e) =>
                      updateActivePage((prev) => ({ ...prev, chapterTitle: e.target.value }))
                    }
                    placeholder="Например: Глава I. Вечер на берегу Волги"
                    maxLength={160}
                    className="w-full border-b border-[#8E4963]/55 bg-transparent pb-2 font-serif text-3xl font-semibold text-[#F6EAEF] placeholder:text-[#CFAAB6]/50 focus:border-[#D4A5B5] focus:outline-none"
                  />
                </div>

                {/* Interactive Page Composition Sheet */}
                <div
                  className={`grid grid-cols-1 gap-6 ${
                    activePage.layout === 'image-left' || activePage.layout === 'image-right'
                      ? 'md:grid-cols-12'
                      : ''
                  }`}
                >
                  {/* Illustration Slot */}
                  {activePage.layout !== 'text-only' && (
                    <div
                      className={`space-y-3 ${
                        activePage.layout === 'image-right' ? 'md:order-2' : 'md:order-1'
                      } ${
                        activePage.layout === 'image-top'
                          ? 'w-full'
                          : activePage.imageSize === 'small'
                            ? 'md:col-span-4'
                            : activePage.imageSize === 'large'
                              ? 'md:col-span-7'
                              : 'md:col-span-5'
                      }`}
                    >
                      {activePage.imageUrl ? (
                        <div className="space-y-2 rounded-lg border border-[#8E4963]/50 bg-[#1F0C15] p-2.5">
                          <img
                            src={activePage.imageUrl}
                            alt={activePage.imageCaption || activePage.chapterTitle}
                            referrerPolicy="no-referrer"
                            style={{ filter: 'sepia(0.18) hue-rotate(308deg) saturate(0.92)' }}
                            className={`w-full rounded object-cover ${
                              activePage.layout === 'image-top'
                                ? activePage.imageSize === 'small'
                                  ? 'max-h-48'
                                  : activePage.imageSize === 'large'
                                    ? 'max-h-96'
                                    : 'max-h-64'
                                : 'max-h-72'
                            }`}
                          />
                          <input
                            type="text"
                            value={activePage.imageCaption || ''}
                            onChange={(e) =>
                              updateActivePage((prev) => ({
                                ...prev,
                                imageCaption: e.target.value,
                              }))
                            }
                            placeholder="Подпись к иллюстрации (необязательно)"
                            maxLength={180}
                            className="w-full rounded border border-[#8E4963]/45 bg-[#28111B] px-2.5 py-1.5 text-xs italic text-[#EAD3DC] placeholder:text-[#CFAAB6]/60 focus:border-[#D4A5B5] focus:outline-none"
                          />
                          <div className="flex flex-wrap gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setGalleryTarget('page');
                                setAiImageError(null);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#8E4963]/55 bg-[#2B121D] px-2.5 py-1 text-xs font-medium text-[#F6EAEF] hover:border-[#D4A5B5] hover:bg-[#3A1927]"
                            >
                              <ImageIcon className="h-3.5 w-3.5 text-[#E2B5C4]" />
                              <span>Сменить рисунок</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => pageUploadInputRef.current?.click()}
                              className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#8E4963]/55 bg-[#2B121D] px-2.5 py-1 text-xs font-medium text-[#F6EAEF] hover:border-[#D4A5B5] hover:bg-[#3A1927]"
                            >
                              <Upload className="h-3.5 w-3.5 text-[#E2B5C4]" />
                              <span>Своё фото</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateActivePage((prev) => ({
                                  ...prev,
                                  imageUrl: undefined,
                                  imageCaption: undefined,
                                }))
                              }
                              className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#E1889B]/45 px-2.5 py-1 text-xs text-[#F4B4C2] hover:bg-[#521A2B]"
                            >
                              <X className="h-3.5 w-3.5" />
                              <span>Убрать</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#8E4963]/55 bg-[#1F0C15] p-6 text-center space-y-3">
                          <ImageIcon className="h-8 w-8 text-[#E2B5C4]" />
                          <div className="space-y-1">
                            <p className="font-serif text-lg font-semibold text-[#F6EAEF]">
                              Иллюстрация для страницы
                            </p>
                            <p className="text-xs text-[#CFAAB6]">
                              Выберите готовую иллюстрацию XIX века из 11 категорий, загрузите своё
                              изображение или создайте ИИ-рисунок.
                            </p>
                          </div>
                          <div className="flex flex-wrap justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setGalleryTarget('page');
                                setAiImageError(null);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#8B3F59] px-3.5 py-2 text-xs font-medium text-[#F6EAEF] hover:bg-[#9E4B67]"
                            >
                              <ImageIcon className="h-3.5 w-3.5" />
                              <span>Выбрать иллюстрацию</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => pageUploadInputRef.current?.click()}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#8E4963]/55 bg-[#2B121D] px-3.5 py-2 text-xs font-medium text-[#F6EAEF] hover:border-[#D4A5B5] hover:bg-[#3A1927]"
                            >
                              <Upload className="h-3.5 w-3.5" />
                              <span>Загрузить фото</span>
                            </button>
                          </div>
                        </div>
                      )}

                      <input
                        ref={pageUploadInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => void handleUploadImage(e.target.files?.[0], 'page')}
                      />
                    </div>
                  )}

                  {/* Story Textarea Slot */}
                  <div
                    className={`space-y-2 ${
                      activePage.layout === 'image-right' ? 'md:order-1' : 'md:order-2'
                    } ${
                      activePage.layout === 'image-top' || activePage.layout === 'text-only'
                        ? 'w-full'
                        : activePage.imageSize === 'small'
                          ? 'md:col-span-8'
                          : activePage.imageSize === 'large'
                            ? 'md:col-span-5'
                            : 'md:col-span-7'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs text-[#CFAAB6]">
                      <span>Текст истории на странице</span>
                      <span className="font-mono tabular-nums">
                        {wordCount} {wordCount === 1 ? 'слово' : 'слов'}
                      </span>
                    </div>
                    <textarea
                      rows={13}
                      value={activePage.text}
                      onChange={(e) =>
                        updateActivePage((prev) => ({ ...prev, text: e.target.value }))
                      }
                      placeholder="Напишите продолжение пьесы, диалог героев, письмо или размышление от первого лица…"
                      maxLength={12000}
                      className="w-full rounded-lg border border-[#8E4963]/50 bg-[#1F0C15] p-4 font-sans text-base leading-[1.8] text-[#EAD3DC] placeholder:text-[#CFAAB6]/55 focus:border-[#D4A5B5] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Bottom Quick Actions Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#8E4963]/40 pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={activePageIndex === 0}
                      onClick={() => setActivePageIndex((i) => Math.max(0, i - 1))}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#8E4963]/55 bg-[#2B121D] px-3.5 py-2 text-xs font-medium text-[#F6EAEF] hover:border-[#D4A5B5] disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>Предыдущая страница</span>
                    </button>
                    <button
                      type="button"
                      disabled={activePageIndex >= activeBook.pages.length - 1}
                      onClick={() =>
                        setActivePageIndex((i) => Math.min(activeBook.pages.length - 1, i + 1))
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#8E4963]/55 bg-[#2B121D] px-3.5 py-2 text-xs font-medium text-[#F6EAEF] hover:border-[#D4A5B5] disabled:opacity-40"
                    >
                      <span>Следующая страница</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleAddPage}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#8E4963]/55 bg-[#2B121D] px-3.5 py-2 text-xs font-medium text-[#E5C3CE] hover:border-[#D4A5B5] hover:bg-[#5E283D]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Добавить страницу</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleManualSave}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#8E4963]/55 bg-[#2B121D] px-4 py-2 text-xs font-medium text-[#E5C3CE] hover:border-[#D4A5B5] hover:bg-[#3A1927]"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>Сохранить</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReaderBook(activeBook);
                        setReaderIsExternal(false);
                        setReaderAutoPrint(false);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#8B3F59] px-4 py-2 text-xs font-medium text-[#F6EAEF] hover:bg-[#9E4B67]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Предпросмотр</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Right Panel: AI Author Assistant */}
              {aiPanelOpen && (
                <aside className="album-card rounded-xl p-5 space-y-5 lg:col-span-4">
                  <div className="flex items-start justify-between gap-2 border-b border-[#8E4963]/40 pb-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-[#E2B5C4]">
                        <Wand2 className="h-4 w-4" />
                        <h2 className="font-serif text-2xl font-semibold text-[#F6EAEF]">
                          Помощь ИИ
                        </h2>
                      </div>
                      <p className="text-xs leading-relaxed text-[#CFAAB6]">
                        Наставник предлагает идеи, диалоги и правки, но книга остаётся вашим
                        авторским произведением.
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Закрыть панель помощника"
                      onClick={() => setAiPanelOpen(false)}
                      className="cursor-pointer rounded p-1 text-[#CFAAB6] hover:bg-[#3A1927] hover:text-[#F6EAEF]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {/* 10 Creative Actions Grid */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {AI_ASSIST_ACTIONS.map((item) => {
                      const loading = aiLoadingAction === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          disabled={Boolean(aiLoadingAction)}
                          onClick={() => void handleAskAiAssistant(item.key)}
                          title={item.hint}
                          className="cursor-pointer rounded-md border border-[#8E4963]/50 bg-[#2B121D] px-3 py-2 text-left transition-colors hover:border-[#D4A5B5] hover:bg-[#3A1927] disabled:opacity-50"
                        >
                          <p className="text-xs font-semibold text-[#F6EAEF]">
                            {loading ? 'Думаю…' : item.label}
                          </p>
                          <p className="text-[11px] text-[#CFAAB6] line-clamp-1">{item.hint}</p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Prompt Input */}
                  <div className="space-y-2 border-t border-[#8E4963]/35 pt-3">
                    <label
                      htmlFor="ai-custom-question"
                      className="block text-xs font-medium text-[#F6EAEF]"
                    >
                      Свой вопрос помощнику
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="ai-custom-question"
                        type="text"
                        value={aiCustomQuestion}
                        onChange={(e) => setAiCustomQuestion(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleAskAiAssistant('custom');
                          }
                        }}
                        placeholder="Как Катерина бы ответила Варваре?"
                        maxLength={500}
                        className="flex-1 rounded-md border border-[#8E4963]/55 bg-[#1F0C15] px-3 py-1.5 text-xs text-[#F6EAEF] placeholder:text-[#CFAAB6]/60 focus:border-[#D4A5B5] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={Boolean(aiLoadingAction)}
                        onClick={() => void handleAskAiAssistant('custom')}
                        className="cursor-pointer rounded-md bg-[#8B3F59] px-3 py-1.5 text-xs font-medium text-[#F6EAEF] hover:bg-[#9E4B67] disabled:opacity-50"
                      >
                        Спросить
                      </button>
                    </div>
                  </div>

                  {aiError && (
                    <div className="rounded-md border border-[#E1889B]/55 bg-[#521A2B]/80 px-3 py-2.5 text-xs text-[#F4B4C2]">
                      {aiError}
                    </div>
                  )}

                  {aiSuggestion && (
                    <div className="space-y-3 rounded-lg border border-[#8E4963]/55 bg-[#1F0C15] p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#E2B5C4]">
                        Совет литературного наставника
                      </p>
                      <div className="max-h-72 overflow-y-auto whitespace-pre-line text-xs leading-relaxed text-[#EAD3DC]">
                        {aiSuggestion}
                      </div>
                      <div className="flex flex-wrap gap-2 border-t border-[#8E4963]/35 pt-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateActivePage((prev) => ({
                              ...prev,
                              text: prev.text
                                ? `${prev.text.trimEnd()}\n\n${aiSuggestion}`
                                : aiSuggestion,
                            }))
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#8B3F59] px-2.5 py-1.5 text-[11px] font-medium text-[#F6EAEF] hover:bg-[#9E4B67]"
                        >
                          <Plus className="h-3 w-3" />
                          <span>Вставить на страницу</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(aiSuggestion);
                              setCopiedAi(true);
                              window.setTimeout(() => setCopiedAi(false), 1800);
                            } catch {
                              // ignore clipboard restriction
                            }
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#8E4963]/55 bg-[#2B121D] px-2.5 py-1.5 text-[11px] font-medium text-[#F6EAEF] hover:border-[#D4A5B5]"
                        >
                          <Copy className="h-3 w-3" />
                          <span>{copiedAi ? 'Скопировано' : 'Копировать'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </aside>
              )}
            </div>
          </div>
        )}

        {/* ================= 4. MY BOOKS LIBRARY ================= */}
        {mode === 'library' && (
          <div className="mx-auto max-w-[1360px] px-6 pt-10 space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#8E4963]/40 pb-5">
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#CFAAB6]">
                  Личная полка автора
                </p>
                <h1 className="font-serif text-4xl font-semibold text-[#F6EAEF]">
                  Мои книги ({books.length})
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMode('landing')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#8E4963]/55 bg-[#2B121D] px-4 py-2 text-sm font-medium text-[#F6EAEF] hover:border-[#D4A5B5] hover:bg-[#3A1927]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>К шаблонам</span>
                </button>
                <button
                  type="button"
                  onClick={openNewBookSetup}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#8B3F59] px-5 py-2 text-sm font-medium text-[#F6EAEF] hover:bg-[#9E4B67]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Создать книгу</span>
                </button>
              </div>
            </div>

            {libraryBanner && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#D4A5B5]/45 bg-[#5E283D]/55 px-4 py-3 text-xs text-[#F6EAEF]">
                <span className="break-all font-medium">{libraryBanner}</span>
                <button
                  type="button"
                  onClick={() => setLibraryBanner(null)}
                  className="cursor-pointer underline shrink-0 text-[#E2B5C4]"
                >
                  Закрыть
                </button>
              </div>
            )}

            {books.length === 0 ? (
              <div className="album-card rounded-xl p-12 text-center space-y-4">
                <BookOpen className="mx-auto h-10 w-10 text-[#E2B5C4]" />
                <h2 className="font-serif text-3xl font-semibold text-[#F6EAEF]">
                  На вашей полке пока нет книг
                </h2>
                <p className="mx-auto max-w-md text-sm leading-relaxed text-[#CFAAB6]">
                  Создайте свою первую книгу с чистого листа или выберите один из 5 готовых
                  литературных шаблонов по драме «Гроза».
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={openNewBookSetup}
                    className="cursor-pointer rounded-md bg-[#8B3F59] px-5 py-2.5 text-sm font-medium text-[#F6EAEF] hover:bg-[#9E4B67]"
                  >
                    Создать свою книгу
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('landing')}
                    className="cursor-pointer rounded-md border border-[#8E4963]/55 bg-[#2B121D] px-5 py-2.5 text-sm font-medium text-[#F6EAEF] hover:border-[#D4A5B5] hover:bg-[#3A1927]"
                  >
                    Выбрать шаблон
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {books.map((book) => (
                  <article
                    key={book.id}
                    className="album-card flex flex-col overflow-hidden rounded-lg"
                  >
                    <div className="flex gap-4 border-b border-[#8E4963]/35 bg-[#1F0C15] p-5">
                      <img
                        src={book.coverUrl}
                        alt={book.title}
                        referrerPolicy="no-referrer"
                        style={{ filter: 'sepia(0.18) hue-rotate(308deg) saturate(0.92)' }}
                        className="h-32 w-24 shrink-0 rounded border border-[#8E4963]/60 object-cover shadow-xs"
                      />
                      <div className="flex flex-1 flex-col justify-between min-w-0">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[11px] font-semibold uppercase tracking-wider ${
                                book.status === 'completed'
                                  ? 'text-[#E5C3CE]'
                                  : 'text-[#F4B4C2]'
                              }`}
                            >
                              {book.status === 'completed' ? 'Завершена' : 'Черновик'}
                            </span>
                            <span className="font-mono text-[11px] text-[#CFAAB6]">
                              {book.createdAt}
                            </span>
                          </div>
                          <h2 className="line-clamp-2 font-serif text-2xl font-semibold text-[#F6EAEF]">
                            {book.title}
                          </h2>
                          <p className="truncate text-xs text-[#CFAAB6]">Автор: {book.author}</p>
                        </div>
                        <p className="font-mono text-xs text-[#E2B5C4]">
                          Страниц: {book.pages.length}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
                      <p className="line-clamp-3 text-xs leading-relaxed text-[#CFAAB6]">
                        {book.annotation || book.plotIdea}
                      </p>

                      <div className="space-y-2.5 pt-1">
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setReaderBook(book);
                              setReaderIsExternal(false);
                              setReaderAutoPrint(false);
                            }}
                            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#8B3F59] px-3 py-2 text-xs font-medium text-[#F6EAEF] hover:bg-[#9E4B67]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Читать</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setActiveBookId(book.id);
                              setActivePageIndex(0);
                              setAiSuggestion(null);
                              setAiError(null);
                              setMode('editor');
                            }}
                            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#8E4963]/60 bg-[#2B121D] px-3 py-2 text-xs font-medium text-[#F6EAEF] hover:border-[#D4A5B5] hover:bg-[#5E283D]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Редактировать</span>
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#8E4963]/30 pt-2.5 text-xs">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setReaderBook(book);
                                setReaderIsExternal(false);
                                setReaderAutoPrint(true);
                              }}
                              title="Скачать в PDF"
                              className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#8E4963]/50 bg-[#2B121D] px-2.5 py-1 text-[11px] font-medium text-[#F6EAEF] hover:border-[#D4A5B5]"
                            >
                              <Download className="h-3 w-3 text-[#E2B5C4]" />
                              <span>PDF</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleLibraryShareClick(book)}
                              title="Поделиться ссылкой"
                              className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#8E4963]/50 bg-[#2B121D] px-2.5 py-1 text-[11px] font-medium text-[#F6EAEF] hover:border-[#D4A5B5]"
                            >
                              <Share2 className="h-3 w-3 text-[#E2B5C4]" />
                              <span>Ссылка</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleCloneBookToLibrary(book)}
                              title="Дублировать книгу"
                              className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#8E4963]/50 bg-[#2B121D] px-2.5 py-1 text-[11px] font-medium text-[#F6EAEF] hover:border-[#D4A5B5]"
                            >
                              <CopyPlus className="h-3 w-3" />
                              <span>Копия</span>
                            </button>
                          </div>

                          {confirmDeleteId === book.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setBooks((prev) => prev.filter((item) => item.id !== book.id));
                                  setConfirmDeleteId(null);
                                }}
                                className="cursor-pointer rounded bg-[#78263C] px-2 py-1 text-[11px] font-medium text-[#F6EAEF] hover:bg-[#8E2F48]"
                              >
                                Удалить
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="cursor-pointer rounded border border-[#8E4963]/55 px-2 py-1 text-[11px] text-[#CFAAB6]"
                              >
                                Отмена
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Удалить книгу ${book.title}`}
                              onClick={() => setConfirmDeleteId(book.id)}
                              className="cursor-pointer rounded p-1 text-[#F4B4C2] hover:bg-[#521A2B]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= 5. EXAMPLE BOOKS VIEW ================= */}
        {mode === 'examples' && (
          <div className="mx-auto max-w-[1360px] px-6 pt-10 space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#8E4963]/40 pb-5">
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#CFAAB6]">
                  Образцы литературного творчества
                </p>
                <h1 className="font-serif text-4xl font-semibold text-[#F6EAEF]">
                  Примеры готовых книг
                </h1>
              </div>

              <button
                type="button"
                onClick={() => setMode('landing')}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#8E4963]/55 bg-[#2B121D] px-4 py-2 text-sm font-medium text-[#F6EAEF] hover:border-[#D4A5B5] hover:bg-[#3A1927]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Назад к разделу</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
              {DIARY_EXAMPLE_BOOKS.map((example) => (
                <article
                  key={example.id}
                  className="album-card flex flex-col overflow-hidden rounded-xl sm:flex-row"
                >
                  <div className="sm:w-48 shrink-0 border-b border-[#8E4963]/35 bg-[#1F0C15] sm:border-b-0 sm:border-r">
                    <img
                      src={example.coverUrl}
                      alt={example.title}
                      referrerPolicy="no-referrer"
                      style={{ filter: 'sepia(0.18) hue-rotate(308deg) saturate(0.92)' }}
                      className="h-64 w-full object-cover sm:h-full"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-6 space-y-4">
                    <div className="space-y-2">
                      <p className="font-mono text-xs text-[#E2B5C4]">{example.plotIdea}</p>
                      <h2 className="font-serif text-2xl font-semibold text-[#F6EAEF]">
                        {example.title}
                      </h2>
                      <p className="text-xs italic text-[#CFAAB6]">{example.author}</p>
                      <p className="text-sm leading-relaxed text-[#EAD3DC]">{example.annotation}</p>
                    </div>

                    <div className="flex flex-wrap gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setReaderBook(example);
                          setReaderIsExternal(true);
                          setReaderAutoPrint(false);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#8B3F59] px-4 py-2 text-xs font-medium text-[#F6EAEF] hover:bg-[#9E4B67]"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Читать пример</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCloneBookToLibrary(example)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#8E4963]/60 bg-[#2B121D] px-4 py-2 text-xs font-medium text-[#F6EAEF] hover:border-[#D4A5B5] hover:bg-[#3A1927]"
                      >
                        <CopyPlus className="h-3.5 w-3.5 text-[#E2B5C4]" />
                        <span>Взять за основу</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* ================= 6. 11-CATEGORY ILLUSTRATION LIBRARY MODAL ================= */}
        {galleryTarget && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Библиотека иллюстраций XIX века"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#12070C]/85 p-4 backdrop-blur-xs"
          >
            <div className="flex max-h-[90vh] w-full max-w-[1100px] flex-col overflow-hidden rounded-xl border border-[#8E4963]/60 bg-[#220E17] shadow-2xl">
              <div className="flex items-center justify-between gap-4 border-b border-[#8E4963]/40 bg-[#1A0B12] px-6 py-4">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#F6EAEF]">
                    Библиотека иллюстраций XIX века
                  </h2>
                  <p className="text-xs text-[#CFAAB6]">
                    {galleryTarget === 'cover'
                      ? 'Выберите иллюстрацию для обложки вашей книги'
                      : 'Выберите иллюстрацию для текущей страницы, загрузите фото или создайте ИИ-рисунок'}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Закрыть библиотеку иллюстраций"
                  onClick={() => setGalleryTarget(null)}
                  className="cursor-pointer rounded-md border border-[#8E4963]/55 bg-[#2B121D] p-1.5 text-[#F6EAEF] hover:border-[#D4A5B5]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Custom Upload & Optional AI Generation Bar */}
                <div className="grid grid-cols-1 gap-4 rounded-lg border border-[#8E4963]/45 bg-[#1F0C15] p-4 lg:grid-cols-12">
                  <div className="space-y-2 lg:col-span-7">
                    <label
                      htmlFor="ai-illustration-prompt"
                      className="block text-xs font-semibold text-[#F6EAEF]"
                    >
                      Создать свою ИИ-иллюстрацию по описанию (необязательно)
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <input
                        id="ai-illustration-prompt"
                        type="text"
                        value={aiImagePrompt}
                        onChange={(e) => setAiImagePrompt(e.target.value)}
                        placeholder="Например: деревянный пароход на утренней Волге..."
                        maxLength={180}
                        className="flex-1 min-w-[200px] rounded-md border border-[#8E4963]/55 bg-[#28111B] px-3 py-2 text-xs text-[#F6EAEF] placeholder:text-[#CFAAB6]/60 focus:border-[#D4A5B5] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={aiImageLoading || !aiImagePrompt.trim()}
                        onClick={() => void handleGenerateAiIllustration()}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#8B3F59] px-4 py-2 text-xs font-medium text-[#F6EAEF] hover:bg-[#9E4B67] disabled:opacity-50"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>{aiImageLoading ? 'Рисую…' : 'Сгенерировать'}</span>
                      </button>
                    </div>
                    {aiImageError && (
                      <p className="text-xs text-[#F4B4C2]">{aiImageError}</p>
                    )}
                  </div>

                  <div className="flex flex-col justify-between space-y-2 border-t border-[#8E4963]/35 pt-3 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
                    <p className="text-xs font-semibold text-[#F6EAEF]">
                      Загрузить собственное изображение
                    </p>
                    <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border border-[#8E4963]/60 bg-[#2B121D] px-4 py-2 text-xs font-medium text-[#F6EAEF] hover:border-[#D4A5B5] hover:bg-[#5E283D]">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Выбрать файл с устройства</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          void handleUploadImage(
                            e.target.files?.[0],
                            galleryTarget === 'cover' ? 'cover' : 'page',
                          )
                        }
                      />
                    </label>
                    {uploadNotice && <p className="text-xs text-[#F4B4C2]">{uploadNotice}</p>}
                  </div>
                </div>

                {/* 11 Category Tabs */}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGalleryCategory('Все')}
                    className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      galleryCategory === 'Все'
                        ? 'bg-[#8B3F59] text-[#F6EAEF]'
                        : 'border border-[#8E4963]/45 bg-[#2B121D] text-[#EAD3DC] hover:border-[#D4A5B5]'
                    }`}
                  >
                    Все ({DIARY_ILLUSTRATION_LIBRARY.length})
                  </button>
                  {DIARY_ILLUSTRATION_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setGalleryCategory(cat)}
                      className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        galleryCategory === cat
                          ? 'bg-[#8B3F59] text-[#F6EAEF]'
                          : 'border border-[#8E4963]/45 bg-[#2B121D] text-[#EAD3DC] hover:border-[#D4A5B5]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Curated Gallery Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredIllustrations.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (galleryTarget === 'cover') {
                          setSetupCoverUrl(item.imageUrl);
                        } else {
                          updateActivePage((prev) => ({
                            ...prev,
                            imageUrl: item.imageUrl,
                            imageCaption: item.title,
                            layout: prev.layout === 'text-only' ? 'image-top' : prev.layout,
                          }));
                        }
                        setGalleryTarget(null);
                      }}
                      className="album-card album-card-interactive group flex cursor-pointer flex-col overflow-hidden rounded-lg text-left"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#8E4963]/35 bg-[#1F0C15]">
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          style={{ filter: 'sepia(0.18) hue-rotate(308deg) saturate(0.92)' }}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-4 space-y-2">
                        <div>
                          <p className="font-mono text-[11px] text-[#E2B5C4]">{item.category}</p>
                          <h3 className="font-serif text-lg font-semibold text-[#F6EAEF] group-hover:text-[#E5C3CE]">
                            {item.title}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-[#CFAAB6]">
                            {item.description}
                          </p>
                        </div>
                        <span className="text-xs font-medium text-[#E2B5C4]">
                          {galleryTarget === 'cover' ? 'Выбрать на обложку' : 'Вставить на страницу'}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ================= 7. FULL BOOK READING & PDF PREVIEW MODAL ================= */}
      {readerBook && (
        <DiaryReaderModal
          book={readerBook}
          autoPrint={readerAutoPrint}
          onAutoPrintDone={() => setReaderAutoPrint(false)}
          onClose={() => {
            setReaderBook(null);
            setReaderAutoPrint(false);
            if (initialSharedBookId) {
              onClearSharedId?.();
            }
          }}
          onCloneToLibrary={
            readerIsExternal ? (b) => handleCloneBookToLibrary(b) : undefined
          }
          onShareBook={!readerIsExternal ? handleShareBook : undefined}
        />
      )}
    </>
  );
}
