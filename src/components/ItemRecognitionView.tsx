import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Compass,
  ExternalLink,
  History,
  ImageOff,
  ImagePlus,
  Loader2,
  ScanSearch,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import {
  LITERARY_OBJECTS_CATALOG,
  POPULAR_OBJECT_CHIPS,
  matchLiteraryObjects,
  type LiteraryObjectItem,
} from '../data/literaryObjectsData';
import { SECTION_ILLUSTRATIONS } from '../data/ostrovskyData';
import { CameraTeachablePanel } from './CameraTeachablePanel';

interface ImageAttribution {
  sourceName: string;
  authorName: string;
  authorUrl?: string;
  sourceUrl?: string;
  licenseNote?: string;
}

interface RecognitionResult {
  itemName: string;
  searchQueryEn: string;
  searchQueryRu: string;
  description: string;
  historicalInfo: string;
  hasGrozaConnection: boolean;
  grozaConnection: string;
  relationType:
    | 'Прямое упоминание в тексте'
    | 'Историко-тематическая ассоциация'
    | 'Нет прямой связи с пьесой';
  matchedObjectIds: string[];
  matchReasoning: string;
  visualSigns: string[];
  plays: string[];
  characterConnection: string;
  textualEvidence: string;
  symbolism: string;
  imageSourceType: 'gallery' | 'unsplash' | 'pixabay' | 'ai_generated' | 'none';
  imageSourceLabel: string;
  primaryImageUrl: string | null;
  attribution: ImageAttribution | null;
  canOfferGeneration: boolean;
  imageSearchReason: string;
}

interface SearchHistoryEntry {
  id: string;
  query: string;
  mode: 'text' | 'image' | 'catalog';
  title: string;
  matchedIds: string[];
  timestamp: string;
}

interface ItemRecognitionViewProps {
  itemsAnalyzedCount: number;
  onItemAnalyzed: () => void;
}

const HISTORY_STORAGE_KEY = 'volga_dawn_object_history_v1';

function loadSearchHistory(): SearchHistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed.slice(0, 8) as SearchHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

function saveSearchHistory(entries: SearchHistoryEntry[]): void {
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(entries.slice(0, 8)));
  } catch {
    // Ignore storage errors
  }
}

function ResilientObjectImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#28111B] to-[#1A0B12] p-5 text-center ${className || ''}`}
      >
        <ImageOff className="mb-2 h-6 w-6 text-[#D4A5B5]" />
        <span className="font-serif text-base font-semibold text-[#F6EAEF]">{alt}</span>
        <span className="mt-1 text-xs text-[#CFAAB6]">
          Резервная карточка (изображение недоступно)
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      style={{ filter: 'sepia(0.18) hue-rotate(308deg) saturate(0.92)' }}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function ItemRecognitionView({
  itemsAnalyzedCount,
  onItemAnalyzed,
}: ItemRecognitionViewProps) {
  const [queryText, setQueryText] = useState('');
  const [autocompleteOpen, setAutocompleteOpen] = useState(false);

  const [selectedCatalogItem, setSelectedCatalogItem] = useState<LiteraryObjectItem>(
    LITERARY_OBJECTS_CATALOG[0],
  );

  // Uploaded photo
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const dossierRef = useRef<HTMLDivElement | null>(null);

  // Recognition & AI Illustration state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<RecognitionResult | null>(null);

  const [isGeneratingIllustration, setIsGeneratingIllustration] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  // Image sources config status
  const [sourcesStatus, setSourcesStatus] = useState<{
    unsplashConfigured: boolean;
    pixabayConfigured: boolean;
  }>({ unsplashConfigured: false, pixabayConfigured: false });

  const [history, setHistory] = useState<SearchHistoryEntry[]>(() => loadSearchHistory());

  const liveMatches = useMemo(() => matchLiteraryObjects(queryText), [queryText]);

  useEffect(() => {
    fetch('/api/image-sources-status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { unsplashConfigured?: boolean; pixabayConfigured?: boolean } | null) => {
        if (data) {
          setSourcesStatus({
            unsplashConfigured: Boolean(data.unsplashConfigured),
            pixabayConfigured: Boolean(data.pixabayConfigured),
          });
        }
      })
      .catch(() => {
        // Ignore status check error
      });
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setAutocompleteOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const recordHistory = (entry: Omit<SearchHistoryEntry, 'id' | 'timestamp'>) => {
    const next: SearchHistoryEntry = {
      ...entry,
      id: `hist-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setHistory((prev) => {
      const deduplicated = prev.filter((item) => item.title !== next.title || item.query !== next.query);
      const updated = [next, ...deduplicated].slice(0, 8);
      saveSearchHistory(updated);
      return updated;
    });
  };

  const handleSelectCatalogObject = (item: LiteraryObjectItem, fromAutocomplete = false) => {
    setSelectedCatalogItem(item);
    setAiResult(null);
    setError(null);
    setGenerationError(null);
    if (fromAutocomplete) {
      setQueryText(item.title);
      setAutocompleteOpen(false);
      recordHistory({
        query: item.title,
        mode: 'catalog',
        title: item.title,
        matchedIds: [item.id],
      });
    }
  };

  const handleImageFile = (file: File | undefined) => {
    if (!file) return;
    setError(null);

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Пожалуйста, выберите изображение в формате JPG, PNG или WebP.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('Размер изображения не должен превышать 8 МБ.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!dataUrl) {
        setError('Не удалось прочитать файл изображения.');
        return;
      }
      setImagePreviewUrl(dataUrl);
      setImageBase64(dataUrl);
      setImageMime(file.type);
    };
    reader.onerror = () => {
      setError('Ошибка чтения файла.');
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImagePreviewUrl(null);
    setImageBase64(null);
    setImageMime(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const runAiRecognition = async (customQuery?: string) => {
    const effectiveQuery = (customQuery !== undefined ? customQuery : queryText).trim();
    if (!effectiveQuery && !imageBase64) {
      setError('Введите название или описание объекта либо загрузите изображение.');
      return;
    }

    setAutocompleteOpen(false);
    setError(null);
    setGenerationError(null);
    setIsAnalyzing(true);

    try {
      const response = await fetch('/api/recognize-item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: effectiveQuery,
          imageBase64,
          mimeType: imageMime,
        }),
      });

      const data = (await response.json()) as RecognitionResult & { error?: string };
      if (!response.ok || !data.itemName) {
        throw new Error(data.error || 'Не удалось выполнить литературный анализ.');
      }

      setAiResult(data);
      if (data.matchedObjectIds?.length > 0) {
        const firstMatched = LITERARY_OBJECTS_CATALOG.find(
          (o) => o.id === data.matchedObjectIds[0],
        );
        if (firstMatched) {
          setSelectedCatalogItem(firstMatched);
        }
      }

      onItemAnalyzed();
      recordHistory({
        query: effectiveQuery || 'Анализ изображения',
        mode: imageBase64 ? 'image' : 'text',
        title: data.itemName,
        matchedIds: data.matchedObjectIds || [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка соединения с сервером.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerateIllustration = async () => {
    if (!aiResult || isGeneratingIllustration) return;
    setGenerationError(null);
    setIsGeneratingIllustration(true);

    try {
      const response = await fetch('/api/generate-object-illustration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemName: aiResult.itemName,
          description: aiResult.description,
        }),
      });

      const data = (await response.json()) as {
        imageDataUrl?: string;
        imageSourceLabel?: string;
        error?: string;
      };

      if (!response.ok || !data.imageDataUrl) {
        throw new Error(data.error || 'Не удалось сгенерировать иллюстрацию.');
      }

      setAiResult((prev) =>
        prev
          ? {
              ...prev,
              primaryImageUrl: data.imageDataUrl || null,
              imageSourceType: 'ai_generated',
              imageSourceLabel:
                data.imageSourceLabel ||
                'ИИ-иллюстрация (создана моделью генерации; не является исторической фотографией)',
              attribution: null,
              canOfferGeneration: false,
            }
          : null,
      );
    } catch (err) {
      setGenerationError(
        err instanceof Error ? err.message : 'Ошибка генерации иллюстрации.',
      );
    } finally {
      setIsGeneratingIllustration(false);
    }
  };

  const handleChipClick = (chipQuery: string) => {
    setQueryText(chipQuery);
    setAutocompleteOpen(false);
    const localMatches = matchLiteraryObjects(chipQuery);
    if (localMatches.length > 0) {
      setSelectedCatalogItem(localMatches[0].item);
    }
    void runAiRecognition(chipQuery);
  };

  const aiMatchedCatalogObjects = useMemo(() => {
    if (!aiResult?.matchedObjectIds?.length) return [];
    return aiResult.matchedObjectIds
      .map((id) => LITERARY_OBJECTS_CATALOG.find((item) => item.id === id))
      .filter((item): item is LiteraryObjectItem => Boolean(item));
  }, [aiResult]);

  return (
    <div className="animate-album-reveal mx-auto max-w-[1360px] px-6 py-10 space-y-12">
      {/* Header with watercolor illustration (Dark Rose Accent) */}
      <div
        className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-[#8E4963]/55 bg-[#28111B]/92 p-6 sm:p-8 lg:grid-cols-12"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 60% 60% at 88% 18%, rgba(168, 92, 122, 0.24), transparent 62%), radial-gradient(ellipse 45% 45% at 12% 85%, rgba(139, 63, 89, 0.18), transparent 58%)',
        }}
      >
        <div className="space-y-3 lg:col-span-8">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#E2B5C4]">
            Иллюстрированный каталог и камера · Музей предметов «Грозы»
          </p>
          <h1 className="font-serif text-4xl font-semibold text-[#F6EAEF] sm:text-5xl">
            Распознавание объектов
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#CFAAB6]">
            Распознавайте физические предметы в реальном времени через камеру (TensorFlow.js и Google Teachable Machine), вводите слова или загружайте фото. Система проверит галерею «Грозы», при отсутствии выполнит поиск через подключённый фотобанк ({sourcesStatus.unsplashConfigured ? 'Unsplash' : sourcesStatus.pixabayConfigured ? 'Pixabay' : 'Unsplash / Pixabay'}), либо предложит создать иллюстрацию.
          </p>
          <p className="pt-1 text-xs text-[#CFAAB6] tabular-nums">
            Проведено распознаваний:{' '}
            <span className="font-mono font-medium text-[#E5C3CE]">{itemsAnalyzedCount}</span>
          </p>
        </div>

        <div className="lg:col-span-4">
          <div className="portrait-art-frame p-1.5">
            <img
              src={SECTION_ILLUSTRATIONS.items}
              alt="Акварельная зарисовка: кованый ключ, самовар и гербарий"
              referrerPolicy="no-referrer"
              style={{ filter: 'sepia(0.18) hue-rotate(308deg) saturate(0.92)' }}
              className="aspect-[4/3] w-full rounded object-cover"
            />
          </div>
        </div>
      </div>

      {/* Live Camera + TensorFlow.js + Google Teachable Machine Recognition */}
      <CameraTeachablePanel
        onSelectCatalogObject={(item) => {
          handleSelectCatalogObject(item, false);
          dossierRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        onRecordDetection={(title, matchedIds) => {
          onItemAnalyzed();
          recordHistory({
            query: title,
            mode: 'image',
            title,
            matchedIds,
          });
        }}
      />

      {/* Live Search + Autocomplete + Instant Sketch Strip */}
      <section className="album-card rounded-lg p-6 sm:p-7 space-y-5">
        <div className="space-y-2">
          <label
            htmlFor="object-live-search"
            className="block text-xs font-medium uppercase tracking-wider text-[#CFAAB6]"
          >
            Поиск объекта по названию или описанию
          </label>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
            <div ref={searchBoxRef} className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#CFAAB6]" />
              <input
                id="object-live-search"
                type="text"
                value={queryText}
                onFocus={() => setAutocompleteOpen(true)}
                onChange={(e) => {
                  setQueryText(e.target.value);
                  setAutocompleteOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void runAiRecognition();
                  }
                }}
                placeholder="Например: калитка, волга, гроза, самовар, старинный маяк или «деревянный дом с тучами»..."
                className="w-full rounded-md border border-[#8E4963]/50 bg-[#1F0C15] py-2.5 pl-10 pr-9 text-sm text-[#F6EAEF] placeholder:text-[#CFAAB6]/65 focus:border-[#D4A5B5] focus:bg-[#28111B] focus:outline-none"
              />
              {queryText && (
                <button
                  type="button"
                  aria-label="Очистить запрос"
                  onClick={() => {
                    setQueryText('');
                    setAutocompleteOpen(false);
                  }}
                  className="absolute right-3 top-3 cursor-pointer text-[#CFAAB6] hover:text-[#F6EAEF]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}

              {autocompleteOpen && queryText.trim().length > 0 && liveMatches.length > 0 && (
                <div
                  role="listbox"
                  aria-label="Автоподсказки объектов"
                  className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-80 overflow-y-auto rounded-lg border border-[#8E4963]/60 bg-[#28111B] shadow-2xl"
                >
                  <div className="border-b border-[#8E4963]/35 bg-[#1F0C15] px-3.5 py-2 text-xs text-[#CFAAB6]">
                    Совпадения из собственной галереи «Грозы»
                  </div>
                  {liveMatches.slice(0, 6).map(({ item }) => (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      onClick={() => handleSelectCatalogObject(item, true)}
                      className="flex w-full cursor-pointer items-center gap-3.5 border-b border-[#8E4963]/25 px-3.5 py-2.5 text-left transition-colors last:border-b-0 hover:bg-[#3A1927]"
                    >
                      <div className="h-10 w-16 shrink-0 overflow-hidden rounded border border-[#8E4963]/45 bg-[#1F0C15]">
                        <ResilientObjectImage
                          src={item.imageUrl}
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-serif text-lg font-semibold text-[#F6EAEF]">
                          {item.title}
                        </p>
                        <p className="truncate text-xs text-[#CFAAB6]">
                          {item.characters.slice(0, 3).join(', ')}
                        </p>
                      </div>
                      <span className="text-xs font-medium text-[#E5C3CE] whitespace-nowrap shrink-0">
                        Открыть →
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={isAnalyzing || (!queryText.trim() && !imageBase64)}
              onClick={() => void runAiRecognition()}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md bg-[#8B3F59] px-5 py-2.5 text-sm font-medium text-[#F6EAEF] transition-colors hover:bg-[#9E4B67] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Поиск и анализ…</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Найти / Распознать по названию</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Popular quick chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#CFAAB6]">Примеры запросов:</span>
          {POPULAR_OBJECT_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => handleChipClick(chip.query)}
              className="cursor-pointer rounded-md border border-[#8E4963]/45 bg-[#1F0C15] px-3 py-1 text-xs font-medium text-[#F6EAEF] transition-colors hover:border-[#D4A5B5] hover:bg-[#3A1927] hover:text-[#E5C3CE]"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Instant Live Matching Paintings Strip */}
        {queryText.trim().length > 0 && liveMatches.length > 0 && (
          <div className="border-t border-[#8E4963]/35 pt-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium uppercase tracking-wider text-[#E2B5C4]">
                Мгновенные совпадения в галерее «Грозы» ({liveMatches.length})
              </p>
              <span className="text-xs text-[#CFAAB6]">
                Нажмите на зарисовку или используйте кнопку распознавания для любого объекта
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {liveMatches.map(({ item, matchedTerms }) => {
                const isActive = selectedCatalogItem.id === item.id && !aiResult;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectCatalogObject(item, false)}
                    className={`group flex cursor-pointer flex-col overflow-hidden rounded-lg border text-left transition-colors ${
                      isActive
                        ? 'border-[#D4A5B5] bg-[#3A1927]'
                        : 'border-[#8E4963]/45 bg-[#1F0C15] hover:border-[#D4A5B5]/70'
                    }`}
                  >
                    <div className="aspect-[2/1] w-full overflow-hidden border-b border-[#8E4963]/35 bg-[#180910]">
                      <ResilientObjectImage
                        src={item.imageUrl}
                        alt={item.title}
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    </div>
                    <div className="p-3.5 space-y-1">
                      <p className="font-serif text-lg font-semibold text-[#F6EAEF]">
                        {item.title}
                      </p>
                      <p className="line-clamp-2 text-xs text-[#CFAAB6]">
                        {item.shortDescription}
                      </p>
                      {matchedTerms.length > 0 && (
                        <p className="pt-1 text-[11px] text-[#E2B5C4]">
                          Совпадение: {matchedTerms.join(' · ')}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Main Split: Left (Photo Upload + History) | Right (Structured Object Result) */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="album-card rounded-lg p-6 space-y-5">
            <div className="space-y-1">
              <h2 className="font-serif text-2xl font-semibold text-[#F6EAEF]">
                Распознавание по фотографии
              </h2>
              <p className="text-xs leading-relaxed text-[#CFAAB6]">
                Загрузите фотографию любого объекта: Gemini определит его и подберёт изображение по цепочке: галерея → фотобанк → ИИ-иллюстрация.
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleImageFile(e.target.files?.[0])}
              className="hidden"
              id="object-photo-input"
            />

            {imagePreviewUrl ? (
              <div className="space-y-3">
                <div className="relative overflow-hidden rounded-md border border-[#8E4963]/55 bg-[#1F0C15]">
                  <img
                    src={imagePreviewUrl}
                    alt="Загруженное изображение для анализа"
                    className="max-h-64 w-full object-contain"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="object-photo-input"
                    className="cursor-pointer text-xs font-medium text-[#E2B5C4] hover:text-[#F6EAEF] hover:underline"
                  >
                    Заменить фото
                  </label>
                  <button
                    type="button"
                    onClick={clearImage}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#F4B4C2] hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Удалить фото</span>
                  </button>
                </div>
              </div>
            ) : (
              <label
                htmlFor="object-photo-input"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleImageFile(e.dataTransfer.files?.[0]);
                }}
                className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-[#8E4963] bg-[#1F0C15] px-5 py-8 text-center transition-colors hover:border-[#D4A5B5] hover:bg-[#2B121D]"
              >
                <ImagePlus className="mb-2.5 h-7 w-7 text-[#E2B5C4]" />
                <span className="inline-flex items-center rounded-md bg-[#8B3F59] px-4 py-2 text-xs font-medium text-[#F6EAEF]">
                  Загрузить изображение
                </span>
                <span className="mt-2 text-xs text-[#CFAAB6]">
                  Или перетащите файл сюда · JPG, PNG, WebP до 8 МБ
                </span>
              </label>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-md border border-[#E1889B]/55 bg-[#521A2B]/80 p-3 text-xs text-[#F4B4C2]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              disabled={isAnalyzing || (!imageBase64 && !queryText.trim())}
              onClick={() => void runAiRecognition()}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#8B3F59] px-5 py-3 text-sm font-medium text-[#F6EAEF] transition-colors hover:bg-[#9E4B67] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Распознаём и ищем изображение…</span>
                </>
              ) : (
                <>
                  <ScanSearch className="h-4 w-4" />
                  <span>Распознать объект</span>
                </>
              )}
            </button>
          </div>

          {/* Search & Recognition History */}
          {history.length > 0 && (
            <div className="album-card rounded-lg p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#CFAAB6]">
                  <History className="h-3.5 w-3.5 text-[#E2B5C4]" />
                  <span>Недавние поиски</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setHistory([]);
                    saveSearchHistory([]);
                  }}
                  className="cursor-pointer text-xs text-[#CFAAB6] hover:text-[#F4B4C2]"
                >
                  Очистить
                </button>
              </div>

              <div className="divide-y divide-[#8E4963]/30">
                {history.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      if (entry.mode === 'catalog' && entry.matchedIds[0]) {
                        const found = LITERARY_OBJECTS_CATALOG.find(
                          (o) => o.id === entry.matchedIds[0],
                        );
                        if (found) handleSelectCatalogObject(found, false);
                      } else {
                        setQueryText(entry.query);
                        void runAiRecognition(entry.query);
                      }
                    }}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 py-2.5 text-left text-xs transition-colors hover:text-[#E2B5C4]"
                  >
                    <span className="truncate font-medium text-[#F6EAEF]">
                      {entry.title}
                    </span>
                    <span className="font-mono text-[#CFAAB6] shrink-0 tabular-nums">
                      {entry.timestamp}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right column: Detailed Result */}
        <div ref={dossierRef} className="album-card rounded-lg p-7 lg:col-span-7 space-y-6">
          {isAnalyzing ? (
            <div className="flex flex-col items-center justify-center space-y-3 py-20 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#E2B5C4]" />
              <p className="text-sm text-[#CFAAB6]">
                Определяем объект, проверяем собственную галерею и подключённый поиск изображений…
              </p>
            </div>
          ) : aiResult ? (
            <div className="space-y-6">
              {/* 1. Название объекта */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#8E4963]/40 pb-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-[#E2B5C4]">
                    Распознанный объект
                  </p>
                  <h2 className="mt-1 font-serif text-3xl font-semibold text-[#F6EAEF]">
                    {aiResult.itemName}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAiResult(null);
                    setGenerationError(null);
                  }}
                  className="cursor-pointer text-xs font-medium text-[#E2B5C4] hover:text-[#F6EAEF] hover:underline"
                >
                  Вернуться к галерее «Грозы»
                </button>
              </div>

              {/* 2. Изображение + 3. Источник изображения и атрибуция */}
              <div className="space-y-3">
                {aiResult.primaryImageUrl ? (
                  <div className="overflow-hidden rounded-lg border border-[#8E4963]/55 bg-[#1F0C15] p-1.5">
                    <ResilientObjectImage
                      src={aiResult.primaryImageUrl}
                      alt={aiResult.itemName}
                      className="aspect-[16/9] w-full rounded object-cover"
                    />
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded border border-[#8E4963]/35 bg-[#28111B] px-4 py-3 text-xs">
                      <div className="space-y-0.5">
                        <p className="font-medium text-[#F6EAEF]">
                          Источник изображения:{' '}
                          <span className="text-[#E2B5C4]">{aiResult.imageSourceLabel}</span>
                        </p>
                        {aiResult.attribution && (
                          <p className="text-[#CFAAB6]">
                            Автор:{' '}
                            {aiResult.attribution.authorUrl ? (
                              <a
                                href={aiResult.attribution.authorUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-[#E5C3CE] hover:text-[#F6EAEF] hover:underline"
                              >
                                <span>{aiResult.attribution.authorName}</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : (
                              <span>{aiResult.attribution.authorName}</span>
                            )}
                            {aiResult.attribution.sourceUrl && (
                              <>
                                {' · '}
                                <a
                                  href={aiResult.attribution.sourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[#E5C3CE] hover:text-[#F6EAEF] hover:underline"
                                >
                                  <span>Источник ({aiResult.attribution.sourceName})</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              </>
                            )}
                          </p>
                        )}
                      </div>

                      {aiResult.imageSourceType === 'ai_generated' && (
                        <span className="font-medium text-[#F4B4C2]">
                          Не является исторической фотографией
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-[#8E4963] bg-[#1F0C15] p-6 space-y-4">
                    <div className="flex items-start gap-3">
                      <ImageOff className="mt-0.5 h-5 w-5 text-[#E2B5C4] shrink-0" />
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-[#F6EAEF]">
                          Источник изображения: {aiResult.imageSourceLabel}
                        </p>
                        <p className="text-xs leading-relaxed text-[#CFAAB6]">
                          {aiResult.imageSearchReason}
                        </p>
                        {aiResult.searchQueryEn && (
                          <p className="text-xs text-[#CFAAB6]">
                            Поисковый запрос Gemini: «{aiResult.searchQueryRu}» ({aiResult.searchQueryEn})
                          </p>
                        )}
                      </div>
                    </div>

                    {aiResult.canOfferGeneration && (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <button
                          type="button"
                          disabled={isGeneratingIllustration}
                          onClick={() => void handleGenerateIllustration()}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#8B3F59] px-4 py-2 text-xs font-medium text-[#F6EAEF] transition-colors hover:bg-[#9E4B67] disabled:opacity-50 whitespace-nowrap shrink-0"
                        >
                          {isGeneratingIllustration ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              <span>Создаём ИИ-иллюстрацию…</span>
                            </>
                          ) : (
                            <>
                              <Wand2 className="h-3.5 w-3.5" />
                              <span>Сгенерировать ИИ-иллюстрацию</span>
                            </>
                          )}
                        </button>
                        <span className="text-xs text-[#CFAAB6]">
                          Сгенерированное изображение будет отмечено как ИИ-иллюстрация, а не историческое фото.
                        </span>
                      </div>
                    )}

                    {generationError && (
                      <div className="flex items-start gap-2 rounded-md border border-[#E1889B]/55 bg-[#521A2B]/80 p-3 text-xs text-[#F4B4C2]">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{generationError}</span>
                      </div>
                    )}
                  </div>
                )}

                {aiMatchedCatalogObjects.length > 1 && (
                  <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                    {aiMatchedCatalogObjects.map((obj) => (
                      <button
                        key={obj.id}
                        type="button"
                        onClick={() => handleSelectCatalogObject(obj, false)}
                        className="group flex cursor-pointer items-center gap-3 overflow-hidden rounded-md border border-[#8E4963]/45 bg-[#28111B] p-2 text-left hover:border-[#D4A5B5]"
                      >
                        <div className="h-12 w-20 shrink-0 overflow-hidden rounded border border-[#8E4963]/40">
                          <ResilientObjectImage
                            src={obj.imageUrl}
                            alt={obj.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-serif text-base font-semibold text-[#F6EAEF]">
                            {obj.title}
                          </p>
                          <p className="text-xs text-[#E2B5C4]">Открыть зарисовку →</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 4. Описание */}
              <div className="space-y-1.5 border-t border-[#8E4963]/35 pt-5">
                <p className="text-xs font-medium uppercase tracking-wider text-[#CFAAB6]">
                  Описание объекта
                </p>
                <p className="text-sm leading-relaxed text-[#EAD3DC]">
                  {aiResult.description}
                </p>
              </div>

              {/* 5. Историческая информация */}
              <div className="space-y-1.5">
                <p className="text-xs font-medium uppercase tracking-wider text-[#CFAAB6]">
                  Историческое значение
                </p>
                <p className="text-sm leading-relaxed text-[#EAD3DC]">
                  {aiResult.historicalInfo}
                </p>
              </div>

              {/* 6. Связь с пьесой «Гроза» */}
              <div
                className={`space-y-3 rounded-md border p-4 ${
                  aiResult.hasGrozaConnection
                    ? 'border-[#D4A5B5]/45 bg-[#5E283D]/45'
                    : 'border-[#8E4963]/45 bg-[#1F0C15]'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F6EAEF]">
                  {aiResult.hasGrozaConnection ? (
                    <BookOpen className="h-4 w-4 text-[#E2B5C4]" />
                  ) : (
                    <Compass className="h-4 w-4 text-[#E2B5C4]" />
                  )}
                  <span>Связь с пьесой «Гроза» · {aiResult.relationType}</span>
                </div>

                <p className="text-sm leading-relaxed text-[#EAD3DC]">
                  {aiResult.grozaConnection}
                </p>

                {aiResult.hasGrozaConnection && (
                  <div className="grid grid-cols-1 gap-4 border-t border-[#8E4963]/35 pt-3 sm:grid-cols-2 text-xs leading-relaxed text-[#CFAAB6]">
                    <div>
                      <span className="font-semibold text-[#F6EAEF]">Персонажи: </span>
                      <span>{aiResult.characterConnection}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#F6EAEF]">Отсылка и символика: </span>
                      <span>{aiResult.textualEvidence}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Default Catalog Dossier View */
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8E4963]/40 pb-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-[#E2B5C4]">
                    Старинный иллюстрированный каталог «Волжский рассвет»
                  </p>
                  <h2 className="mt-1 font-serif text-3xl font-semibold text-[#F6EAEF]">
                    {selectedCatalogItem.title}
                  </h2>
                </div>
                <span className="text-xs text-[#CFAAB6]">
                  {selectedCatalogItem.characters.join(' · ')}
                </span>
              </div>

              <div className="overflow-hidden rounded-lg border border-[#8E4963]/55 bg-[#1F0C15] p-1.5">
                <ResilientObjectImage
                  src={selectedCatalogItem.imageUrl}
                  alt={selectedCatalogItem.title}
                  className="aspect-[2/1] w-full rounded object-cover"
                />
                <div className="mt-1.5 rounded border border-[#8E4963]/35 bg-[#28111B] px-4 py-2.5 text-xs text-[#CFAAB6]">
                  Источник изображения:{' '}
                  <span className="font-medium text-[#E2B5C4]">
                    Собственная галерея (public/images/objects/)
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium uppercase tracking-wider text-[#CFAAB6]">
                  Описание объекта
                </p>
                <p className="text-sm leading-relaxed text-[#EAD3DC]">
                  {selectedCatalogItem.shortDescription}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 border-t border-[#8E4963]/35 pt-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-xs font-medium uppercase tracking-wider text-[#CFAAB6]">
                    Визуальные приметы
                  </p>
                  <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#EAD3DC]">
                    {selectedCatalogItem.visualSigns.map((sign) => (
                      <li key={sign}>{sign}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium uppercase tracking-wider text-[#CFAAB6]">
                    Исторический и символический смысл в «Грозе»
                  </p>
                  <p className="text-sm leading-relaxed text-[#EAD3DC]">
                    {selectedCatalogItem.symbolism}
                  </p>
                </div>
              </div>

              <blockquote className="rounded border-y border-[#8E4963]/45 bg-[#1F0C15]/75 px-4 py-4 space-y-1">
                <p className="font-serif text-xl italic text-[#F6EAEF]">
                  «{selectedCatalogItem.quote}»
                </p>
                <footer className="text-xs text-[#CFAAB6]">
                  — {selectedCatalogItem.quoteSource}
                </footer>
              </blockquote>
            </div>
          )}
        </div>
      </div>

      {/* Full 10-Object Gallery */}
      <section className="space-y-6 border-t border-[#8E4963]/40 pt-10">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#CFAAB6]">
              Иллюстрированный указатель
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#F6EAEF]">
              Все 10 объектов и зарисовок драмы «Гроза»
            </h2>
          </div>
          <p className="text-xs text-[#CFAAB6]">
            Нажмите на любую зарисовку, чтобы открыть её крупно с разбором
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {LITERARY_OBJECTS_CATALOG.map((item, index) => {
            const isSelected = selectedCatalogItem.id === item.id && !aiResult;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  handleSelectCatalogObject(item, false);
                  window.scrollTo({ top: 240, behavior: 'smooth' });
                }}
                className={`group flex cursor-pointer flex-col overflow-hidden rounded-lg border text-left transition-all duration-200 ${
                  isSelected
                    ? 'border-[#D4A5B5] bg-[#341624] shadow-sm'
                    : 'border-[#8E4963]/45 bg-[#220E17] hover:border-[#D4A5B5] hover:bg-[#2B121D]'
                }`}
              >
                <div className="aspect-[2/1] w-full overflow-hidden border-b border-[#8E4963]/35 bg-[#1F0C15]">
                  <ResilientObjectImage
                    src={item.imageUrl}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-4 space-y-2">
                  <div>
                    <span className="font-mono text-[11px] text-[#E2B5C4] tabular-nums">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <h3 className="font-serif text-lg font-semibold leading-snug text-[#F6EAEF] group-hover:text-[#E5C3CE]">
                      {item.title}
                    </h3>
                  </div>
                  <p className="line-clamp-2 text-xs text-[#CFAAB6]">
                    {item.characters.slice(0, 3).join(' · ')}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
