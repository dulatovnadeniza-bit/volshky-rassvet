import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import type * as mobilenet from '@tensorflow-models/mobilenet';
import type * as knnClassifier from '@tensorflow-models/knn-classifier';
import {
  AlertCircle,
  BookOpen,
  Camera,
  CameraOff,
  CheckCircle2,
  Download,
  FolderUp,
  Layers,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import {
  LITERARY_OBJECTS_CATALOG,
  type LiteraryObjectItem,
} from '../data/literaryObjectsData';
import {
  captureVideoFrameThumbnail,
  classifyWithCustomKnn,
  classifyWithMobileNet,
  DEFAULT_CUSTOM_CLASSES,
  extractMobileNetEmbedding,
  getMobileNetModel,
  loadSavedCustomClasses,
  loadTeachableMachineFromFiles,
  loadTeachableMachineFromUrl,
  predictWithTeachableModel,
  rebuildKnnFromCustomClasses,
  resolveLiteraryMatch,
  saveCustomClasses,
  type CustomTrainingClass,
  type LivePredictionItem,
  type LoadedTeachableModel,
} from '../utils/teachableEngine';

type RecognitionEngineMode = 'mobilenet' | 'custom' | 'teachable_url';
type CameraFacingMode = 'environment' | 'user';

interface CameraTeachablePanelProps {
  onSelectCatalogObject: (item: LiteraryObjectItem) => void;
  onRecordDetection: (title: string, matchedIds: string[]) => void;
}

const DEFAULT_THRESHOLD_BY_MODE: Record<RecognitionEngineMode, number> = {
  mobilenet: 40,
  custom: 55,
  teachable_url: 55,
};

export function CameraTeachablePanel({
  onSelectCatalogObject,
  onRecordDetection,
}: CameraTeachablePanelProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastInferTimeRef = useRef<number>(0);
  const isInferringRef = useRef<boolean>(false);

  // Real TensorFlow.js / MobileNet / KNN / Teachable Machine instances
  const mobileNetRef = useRef<mobilenet.MobileNet | null>(null);
  const knnRef = useRef<knnClassifier.KNNClassifier | null>(null);
  const tmModelRef = useRef<LoadedTeachableModel | null>(null);

  // Camera state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [facingMode, setFacingMode] = useState<CameraFacingMode>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);

  // Model & inference state
  const [engineMode, setEngineMode] = useState<RecognitionEngineMode>('mobilenet');
  const [modelLoading, setModelLoading] = useState(false);
  const [modelError, setModelError] = useState<string | null>(null);
  const [mobileNetReady, setMobileNetReady] = useState(false);
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(40);

  // Live classification outputs directly from the running ML model
  const [predictions, setPredictions] = useState<LivePredictionItem[]>([]);
  const [fpsText, setFpsText] = useState<string>('0');

  // Custom Teachable Machine-style classes (Transfer Learning on MobileNet + KNN)
  const [customClasses, setCustomClasses] = useState<CustomTrainingClass[]>(() =>
    loadSavedCustomClasses(),
  );
  const [burstCapturingId, setBurstCapturingId] = useState<string | null>(null);
  const [trainingNotice, setTrainingNotice] = useState<string | null>(null);

  // New class creation form
  const [newClassName, setNewClassName] = useState('');
  const [newClassLinkedId, setNewClassLinkedId] = useState<
    LiteraryObjectItem['id'] | 'none'
  >('none');
  const [newClassDesc, setNewClassDesc] = useState('');

  // External Google Teachable Machine Image Model state
  const [tmUrlInput, setTmUrlInput] = useState('');
  const [tmLoading, setTmLoading] = useState(false);
  const [tmError, setTmError] = useState<string | null>(null);
  const [tmInfo, setTmInfo] = useState<{
    sourceLabel: string;
    labels: string[];
    modelName?: string;
  } | null>(null);

  const customClassesRef = useRef<CustomTrainingClass[]>(customClasses);
  const engineModeRef = useRef<RecognitionEngineMode>(engineMode);

  useEffect(() => {
    customClassesRef.current = customClasses;
    saveCustomClasses(customClasses);
    knnRef.current = rebuildKnnFromCustomClasses(customClasses);
  }, [customClasses]);

  useEffect(() => {
    engineModeRef.current = engineMode;
  }, [engineMode]);

  // Check if multiple video inputs exist (phones / laptops with external webcams)
  useEffect(() => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    navigator.mediaDevices
      .enumerateDevices()
      .then((devices) => {
        const videoInputs = devices.filter((d) => d.kind === 'videoinput');
        setHasMultipleCameras(videoInputs.length > 1);
      })
      .catch(() => {
        // Permission not granted yet; toggle remains available for mobile
      });
  }, [cameraActive]);

  const stopCameraStream = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    isInferringRef.current = false;
    setCameraActive(false);
    setPredictions([]);
    setFpsText('0');
  }, []);

  // Cleanup camera and loaded TM LayersModel on unmount
  useEffect(() => {
    return () => {
      stopCameraStream();
      if (tmModelRef.current) {
        try {
          tmModelRef.current.model.dispose();
        } catch {
          // ignore dispose error
        }
        tmModelRef.current = null;
      }
      if (knnRef.current) {
        try {
          knnRef.current.dispose();
        } catch {
          // ignore dispose error
        }
        knnRef.current = null;
      }
    };
  }, [stopCameraStream]);

  const ensureMobileNetLoaded = useCallback(async () => {
    if (mobileNetRef.current) {
      setMobileNetReady(true);
      return mobileNetRef.current;
    }
    setModelLoading(true);
    setModelError(null);
    try {
      const net = await getMobileNetModel();
      mobileNetRef.current = net;
      setMobileNetReady(true);
      return net;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Не удалось загрузить нейросеть TensorFlow.js MobileNet.';
      setModelError(msg);
      throw err;
    } finally {
      setModelLoading(false);
    }
  }, []);

  const startCameraWithFacing = useCallback(
    async (targetFacing: CameraFacingMode) => {
      setCameraError(null);

      if (!window.isSecureContext && window.location.hostname !== 'localhost') {
        setCameraError(
          'Доступ к камере возможен только по защищённому соединению HTTPS. Откройте сайт по HTTPS.',
        );
        return;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Ваш браузер не поддерживает API камеры (navigator.mediaDevices.getUserMedia).',
        );
        return;
      }

      stopCameraStream();
      setCameraStarting(true);

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: targetFacing },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        } catch {
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: targetFacing },
              audio: false,
            });
          } catch {
            stream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: false,
            });
          }
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setFacingMode(targetFacing);
        setCameraActive(true);

        // Preload TensorFlow.js MobileNet if not using external TM model
        if (engineModeRef.current !== 'teachable_url') {
          await ensureMobileNetLoaded();
        }
      } catch (err) {
        stopCameraStream();
        if (err instanceof DOMException) {
          if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            setCameraError(
              'Доступ к камере отклонён. Разрешите использование камеры в настройках браузера и нажмите «Включить камеру».',
            );
          } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
            setCameraError('На этом устройстве не обнаружена видеокамера.');
          } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
            setCameraError(
              'Камера уже используется другим приложением. Закройте его и попробуйте снова.',
            );
          } else {
            setCameraError(`Не удалось запустить камеру (${err.name}).`);
          }
        } else {
          setCameraError('Ошибка инициализации камеры или модели распознавания.');
        }
      } finally {
        setCameraStarting(false);
      }
    },
    [ensureMobileNetLoaded, stopCameraStream],
  );

  const handleToggleCameraFacing = () => {
    const nextFacing: CameraFacingMode =
      facingMode === 'environment' ? 'user' : 'environment';
    if (cameraActive) {
      void startCameraWithFacing(nextFacing);
    } else {
      setFacingMode(nextFacing);
    }
  };

  // Continuous real-time video classification loop
  useEffect(() => {
    if (!cameraActive) return;

    let cancelled = false;

    const runLoop = async (timestamp: number) => {
      if (cancelled) return;

      const video = videoRef.current;
      const elapsed = timestamp - lastInferTimeRef.current;

      if (
        video &&
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        video.videoHeight > 0 &&
        !isInferringRef.current &&
        elapsed >= 180
      ) {
        isInferringRef.current = true;
        const startMs = performance.now();

        try {
          const mode = engineModeRef.current;
          let nextPreds: LivePredictionItem[] = [];

          if (mode === 'teachable_url' && tmModelRef.current) {
            nextPreds = await predictWithTeachableModel(tmModelRef.current, video);
          } else if (mode === 'custom') {
            const net = mobileNetRef.current ?? (await ensureMobileNetLoaded());
            if (!knnRef.current) {
              knnRef.current = rebuildKnnFromCustomClasses(customClassesRef.current);
            }
            nextPreds = await classifyWithCustomKnn(
              net,
              knnRef.current,
              customClassesRef.current,
              video,
            );
          } else {
            const net = mobileNetRef.current ?? (await ensureMobileNetLoaded());
            nextPreds = await classifyWithMobileNet(net, video);
          }

          if (!cancelled) {
            setPredictions(nextPreds);
            const inferMs = Math.max(1, performance.now() - startMs);
            const effectiveRate = Math.min(10, Math.round(1000 / Math.max(180, inferMs)));
            setFpsText(String(effectiveRate));
          }
        } catch {
          // Keep stream alive even if a single frame fails
        } finally {
          lastInferTimeRef.current = timestamp;
          isInferringRef.current = false;
        }
      }

      if (!cancelled) {
        rafRef.current = requestAnimationFrame(runLoop);
      }
    };

    rafRef.current = requestAnimationFrame(runLoop);

    return () => {
      cancelled = true;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [cameraActive, ensureMobileNetLoaded]);

  // Switch engine mode cleanly and adjust threshold sensibly
  const handleSelectEngineMode = (mode: RecognitionEngineMode) => {
    setEngineMode(mode);
    setConfidenceThreshold(DEFAULT_THRESHOLD_BY_MODE[mode]);
    setPredictions([]);
    setModelError(null);
    if (mode !== 'teachable_url' && cameraActive && !mobileNetRef.current) {
      void ensureMobileNetLoaded();
    }
  };

  // Capture 1 sample from live camera into a custom class
  const handleCaptureSingleSample = async (classId: string) => {
    const video = videoRef.current;
    if (!cameraActive || !video || video.readyState < 2) {
      setTrainingNotice('Сначала включите камеру, чтобы снять живой образец.');
      return;
    }
    setTrainingNotice(null);
    try {
      const net = await ensureMobileNetLoaded();
      const embedding = extractMobileNetEmbedding(net, video);
      const thumb = captureVideoFrameThumbnail(video);

      setCustomClasses((prev) =>
        prev.map((cls) => {
          if (cls.id !== classId) return cls;
          return {
            ...cls,
            sampleThumbnails: [thumb, ...cls.sampleThumbnails].slice(0, 4),
            embeddings: [...cls.embeddings, embedding].slice(-24),
          };
        }),
      );
      setEngineMode('custom');
      setConfidenceThreshold(DEFAULT_THRESHOLD_BY_MODE.custom);
    } catch {
      setTrainingNotice('Не удалось снять образец с видеопотока.');
    }
  };

  // Capture a burst of 8 samples (Teachable Machine "Hold to Record" equivalent)
  const handleCaptureBurstSamples = async (classId: string) => {
    const video = videoRef.current;
    if (!cameraActive || !video || video.readyState < 2) {
      setTrainingNotice('Сначала включите камеру, чтобы записать серию кадров.');
      return;
    }
    if (burstCapturingId) return;
    setBurstCapturingId(classId);
    setTrainingNotice(null);

    try {
      const net = await ensureMobileNetLoaded();
      const collectedEmbeddings: number[][] = [];
      let latestThumb = '';

      for (let i = 0; i < 8; i++) {
        if (!videoRef.current || !streamRef.current) break;
        collectedEmbeddings.push(extractMobileNetEmbedding(net, videoRef.current));
        if (i === 0 || i === 7) {
          latestThumb = captureVideoFrameThumbnail(videoRef.current);
        }
        await new Promise((r) => setTimeout(r, 130));
      }

      if (collectedEmbeddings.length > 0) {
        setCustomClasses((prev) =>
          prev.map((cls) => {
            if (cls.id !== classId) return cls;
            return {
              ...cls,
              sampleThumbnails: latestThumb
                ? [latestThumb, ...cls.sampleThumbnails].slice(0, 4)
                : cls.sampleThumbnails,
              embeddings: [...cls.embeddings, ...collectedEmbeddings].slice(-24),
            };
          }),
        );
        setEngineMode('custom');
        setConfidenceThreshold(DEFAULT_THRESHOLD_BY_MODE.custom);
      }
    } catch {
      setTrainingNotice('Ошибка записи серии кадров.');
    } finally {
      setBurstCapturingId(null);
    }
  };

  // Upload static photo samples to train a class even without physical props on hand
  const handleUploadClassSamples = async (
    classId: string,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    setTrainingNotice(null);
    try {
      const net = await ensureMobileNetLoaded();
      const newEmbeddings: number[][] = [];
      const newThumbs: string[] = [];

      for (const file of files.slice(0, 8)) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve(typeof reader.result === 'string' ? reader.result : '');
          reader.onerror = () => reject(new Error('read error'));
          reader.readAsDataURL(file);
        });
        if (!dataUrl) continue;

        const imgEl = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error('img error'));
          img.src = dataUrl;
        });

        newEmbeddings.push(extractMobileNetEmbedding(net, imgEl));
        newThumbs.push(dataUrl);
      }

      if (newEmbeddings.length > 0) {
        setCustomClasses((prev) =>
          prev.map((cls) => {
            if (cls.id !== classId) return cls;
            return {
              ...cls,
              sampleThumbnails: [...newThumbs, ...cls.sampleThumbnails].slice(0, 4),
              embeddings: [...cls.embeddings, ...newEmbeddings].slice(-24),
            };
          }),
        );
        setEngineMode('custom');
        setConfidenceThreshold(DEFAULT_THRESHOLD_BY_MODE.custom);
        setTrainingNotice(
          `Добавлено обучающих изображений: ${newEmbeddings.length}. Модель обновлена.`,
        );
      }
    } catch {
      setTrainingNotice('Не удалось обработать загруженное изображение.');
    }
  };

  const handleAddNewClass = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = newClassName.trim();
    if (!trimmedName) {
      setTrainingNotice('Введите название нового класса для распознавания.');
      return;
    }

    const linkedItem =
      newClassLinkedId !== 'none'
        ? LITERARY_OBJECTS_CATALOG.find((o) => o.id === newClassLinkedId)
        : null;

    const nextClass: CustomTrainingClass = {
      id: `cls-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmedName,
      description:
        newClassDesc.trim() ||
        linkedItem?.shortDescription ||
        'Пользовательский класс для распознавания объектов через камеру.',
      linkedObjectId: newClassLinkedId,
      quote: linkedItem?.quote,
      sampleThumbnails: [],
      embeddings: [],
    };

    setCustomClasses((prev) => [nextClass, ...prev]);
    setNewClassName('');
    setNewClassDesc('');
    setNewClassLinkedId('none');
    setTrainingNotice(
      `Класс «${trimmedName}» добавлен. Запишите образцы с камеры или загрузите фото.`,
    );
  };

  const handleClearClassSamples = (classId: string) => {
    setCustomClasses((prev) =>
      prev.map((c) =>
        c.id === classId ? { ...c, sampleThumbnails: [], embeddings: [] } : c,
      ),
    );
  };

  const handleDeleteClass = (classId: string) => {
    setCustomClasses((prev) => prev.filter((c) => c.id !== classId));
  };

  const handleExportCustomModel = () => {
    const payload = {
      format: 'volga-dawn-teachable-classes-v1',
      exportedAt: new Date().toISOString(),
      classes: customClasses,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'groza_teachable_classes.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCustomModel = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { classes?: CustomTrainingClass[] };
      if (!Array.isArray(parsed.classes) || parsed.classes.length === 0) {
        throw new Error('Файл не содержит списка обученных классов.');
      }
      setCustomClasses(parsed.classes);
      setEngineMode('custom');
      setTrainingNotice(`Импортировано классов: ${parsed.classes.length}.`);
    } catch (err) {
      setTrainingNotice(
        err instanceof Error ? err.message : 'Ошибка чтения JSON-файла модели.',
      );
    }
  };

  // Load external Google Teachable Machine Image Model by URL
  const handleLoadTmFromUrl = async (e: FormEvent) => {
    e.preventDefault();
    setTmError(null);
    setTmLoading(true);
    try {
      const loaded = await loadTeachableMachineFromUrl(tmUrlInput);
      if (tmModelRef.current) {
        try {
          tmModelRef.current.model.dispose();
        } catch {
          // ignore
        }
      }
      tmModelRef.current = loaded;
      setTmInfo({
        sourceLabel: loaded.sourceLabel,
        labels: loaded.metadata.labels,
        modelName: loaded.metadata.modelName,
      });
      handleSelectEngineMode('teachable_url');
    } catch (err) {
      setTmError(
        err instanceof Error
          ? err.message
          : 'Не удалось загрузить модель Google Teachable Machine.',
      );
    } finally {
      setTmLoading(false);
    }
  };

  // Load external Google Teachable Machine Image Model from exported files
  const handleLoadTmFromFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const modelFile = files.find((f) => f.name.endsWith('model.json'));
    const metadataFile = files.find((f) => f.name.endsWith('metadata.json'));
    const weightsFiles = files.filter((f) => f.name.endsWith('.bin'));

    if (!modelFile || !metadataFile || weightsFiles.length === 0) {
      setTmError(
        'Выберите одновременно 3 экспортированных файла Teachable Machine: model.json, metadata.json и weights.bin.',
      );
      return;
    }

    setTmError(null);
    setTmLoading(true);
    try {
      const loaded = await loadTeachableMachineFromFiles(
        modelFile,
        weightsFiles,
        metadataFile,
      );
      if (tmModelRef.current) {
        try {
          tmModelRef.current.model.dispose();
        } catch {
          // ignore
        }
      }
      tmModelRef.current = loaded;
      setTmInfo({
        sourceLabel: loaded.sourceLabel,
        labels: loaded.metadata.labels,
        modelName: loaded.metadata.modelName,
      });
      handleSelectEngineMode('teachable_url');
    } catch (err) {
      setTmError(
        err instanceof Error
          ? err.message
          : 'Не удалось загрузить локальные файлы Teachable Machine.',
      );
    } finally {
      setTmLoading(false);
    }
  };

  const totalTrainedSamples = useMemo(
    () => customClasses.reduce((sum, c) => sum + c.embeddings.length, 0),
    [customClasses],
  );
  const trainedClassesCount = useMemo(
    () => customClasses.filter((c) => c.embeddings.length > 0).length,
    [customClasses],
  );

  const topPrediction = predictions[0] ?? null;
  const isConfident =
    topPrediction !== null && topPrediction.percent >= confidenceThreshold;

  const literaryOutcome = useMemo(() => {
    if (!isConfident || !topPrediction) return null;
    return resolveLiteraryMatch(topPrediction, customClasses);
  }, [isConfident, topPrediction, customClasses]);

  const activeModeReady =
    engineMode === 'mobilenet'
      ? mobileNetReady
      : engineMode === 'custom'
        ? mobileNetReady && trainedClassesCount > 0
        : tmInfo !== null;

  return (
    <section className="album-card rounded-lg p-6 sm:p-8 space-y-6">
      {/* Section Heading & Engine Tabs */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#8E4963]/35 pb-5 lg:flex-row lg:items-end">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[#E2B5C4]">
            <span>Камера реального времени</span>
            <span aria-hidden="true">·</span>
            <span>TensorFlow.js</span>
            <span aria-hidden="true">·</span>
            <span>Google Teachable Machine</span>
          </div>
          <h2 className="font-serif text-3xl font-semibold text-[#F6EAEF]">
            Живое распознавание предметов через камеру
          </h2>
          <p className="max-w-2xl text-xs leading-relaxed text-[#CFAAB6]">
            Наведите камеру телефона или компьютера на физический объект — обученная нейросеть
            непрерывно классифицирует видеопоток в реальном времени, оценивает уверенность и
            связывает находку с драмой А. Н. Островского «Гроза».
          </p>
        </div>

        {/* Functional Segmented Tabs for Active ML Model */}
        <div
          role="tablist"
          aria-label="Выбор модели распознавания"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#8E4963]/45 bg-[#1F0C15] p-1 shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={engineMode === 'mobilenet'}
            onClick={() => handleSelectEngineMode('mobilenet')}
            className={`cursor-pointer rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              engineMode === 'mobilenet'
                ? 'bg-[#8B3F59] text-[#F6EAEF] shadow-xs'
                : 'text-[#CFAAB6] hover:bg-[#2B121D] hover:text-[#F6EAEF]'
            }`}
          >
            Модель MobileNet
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={engineMode === 'custom'}
            onClick={() => handleSelectEngineMode('custom')}
            className={`cursor-pointer rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              engineMode === 'custom'
                ? 'bg-[#8B3F59] text-[#F6EAEF] shadow-xs'
                : 'text-[#CFAAB6] hover:bg-[#2B121D] hover:text-[#F6EAEF]'
            }`}
          >
            Свои классы ({trainedClassesCount})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={engineMode === 'teachable_url'}
            onClick={() => handleSelectEngineMode('teachable_url')}
            className={`cursor-pointer rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              engineMode === 'teachable_url'
                ? 'bg-[#8B3F59] text-[#F6EAEF] shadow-xs'
                : 'text-[#CFAAB6] hover:bg-[#2B121D] hover:text-[#F6EAEF]'
            }`}
          >
            Teachable Machine URL
          </button>
        </div>
      </div>

      {/* Main 2-Column Live Stage: Left Camera Viewport | Right Real-Time Inference & Literary Integration */}
      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
        {/* Left 6 Columns: Live Video Stream & Controls */}
        <div className="space-y-4 lg:col-span-6">
          <div className="relative overflow-hidden rounded-lg border border-[#8E4963]/55 bg-[#12070C] shadow-sm">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#12070C]">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`h-full w-full object-cover ${
                  cameraActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
                } ${facingMode === 'user' ? '-scale-x-100' : ''}`}
              />

              {!cameraActive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-[#28111B] to-[#1A0B12] p-6 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#D4A5B5]/45 bg-[#3A1927] text-[#E5C3CE]">
                    <Camera className="h-6 w-6" />
                  </div>
                  <p className="font-serif text-2xl font-semibold text-[#F6EAEF]">
                    Камера отключена
                  </p>
                  <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#CFAAB6]">
                    Нажмите «Включить камеру», разрешите доступ в браузере и покажите объект
                    в объектив. Анализ идёт прямо в браузере через TensorFlow.js.
                  </p>
                  <button
                    type="button"
                    disabled={cameraStarting}
                    onClick={() => void startCameraWithFacing(facingMode)}
                    className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#8B3F59] px-5 py-2.5 text-sm font-medium text-[#F6EAEF] transition-colors hover:bg-[#9E4B67] disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {cameraStarting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Подключаем камеру…</span>
                      </>
                    ) : (
                      <>
                        <Video className="h-4 w-4" />
                        <span>Включить камеру</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {cameraActive && modelLoading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#14070D]/75 p-4 text-center text-[#F6EAEF]">
                  <Loader2 className="mb-2 h-7 w-7 animate-spin text-[#D4A5B5]" />
                  <p className="text-sm font-medium">
                    Загружаем обученную модель TensorFlow.js…
                  </p>
                </div>
              )}
            </div>

            {/* Clean unboxed live stream bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#8E4963]/35 bg-[#1F0C15] px-4 py-2.5 text-xs text-[#CFAAB6]">
              <div className="flex items-center gap-2">
                <Video
                  className={`h-3.5 w-3.5 ${
                    cameraActive ? 'text-[#E5C3CE]' : 'text-[#CFAAB6]'
                  }`}
                />
                <span className="font-medium text-[#F6EAEF]">
                  {cameraActive
                    ? 'Видеопоток активен · непрерывный анализ'
                    : 'Ожидание запуска камеры'}
                </span>
              </div>
              <div className="flex items-center gap-2 font-mono tabular-nums">
                <span>
                  {facingMode === 'environment' ? 'Задняя камера' : 'Передняя камера'}
                </span>
                {cameraActive && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#E5C3CE]">{fpsText} кадр/с</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Primary Camera Controls */}
          <div className="flex flex-wrap items-center gap-3">
            {!cameraActive ? (
              <button
                type="button"
                disabled={cameraStarting}
                onClick={() => void startCameraWithFacing(facingMode)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#8B3F59] px-5 py-2.5 text-sm font-medium text-[#F6EAEF] transition-colors hover:bg-[#9E4B67] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Camera className="h-4 w-4" />
                <span>Включить камеру</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCameraStream}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#78263C] px-5 py-2.5 text-sm font-medium text-[#F6EAEF] transition-colors hover:bg-[#8E2F48] whitespace-nowrap shrink-0"
              >
                <CameraOff className="h-4 w-4" />
                <span>Остановить камеру</span>
              </button>
            )}

            <button
              type="button"
              disabled={cameraStarting}
              onClick={handleToggleCameraFacing}
              title={
                hasMultipleCameras
                  ? 'Переключить между передней и задней камерой'
                  : 'Переключить режим камеры (передняя / задняя)'
              }
              className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#8E4963]/55 bg-[#2B121D] px-4 py-2.5 text-sm font-medium text-[#F6EAEF] transition-colors hover:border-[#D4A5B5] hover:bg-[#3A1927] whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-4 w-4 text-[#E2B5C4]" />
              <span>
                {facingMode === 'environment'
                  ? 'Переключить на переднюю'
                  : 'Переключить на заднюю'}
              </span>
            </button>
          </div>

          {/* Confidence Threshold Control */}
          <div className="rounded-md border border-[#8E4963]/40 bg-[#1F0C15] px-4 py-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="tm-confidence-threshold"
                className="font-medium text-[#F6EAEF]"
              >
                Порог уверенности модели
              </label>
              <span className="font-mono font-medium text-[#E5C3CE] tabular-nums">
                {confidenceThreshold}%
              </span>
            </div>
            <input
              id="tm-confidence-threshold"
              type="range"
              min={25}
              max={85}
              step={5}
              value={confidenceThreshold}
              onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
              className="w-full accent-[#D4A5B5]"
            />
            <p className="text-[11px] text-[#CFAAB6]">
              Если максимальная вероятность ниже {confidenceThreshold}%, система честно выведет
              «Объект пока не распознан».
            </p>
          </div>

          {(cameraError || modelError) && (
            <div className="flex items-start gap-2.5 rounded-md border border-[#E1889B]/55 bg-[#521A2B]/80 p-3.5 text-xs leading-relaxed text-[#F4B4C2]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{cameraError || modelError}</span>
            </div>
          )}
        </div>

        {/* Right 6 Columns: Real-Time Classification, Probability Bars & Literary Description */}
        <div className="space-y-5 lg:col-span-6">
          <div className="rounded-lg border border-[#8E4963]/45 bg-[#1F0C15] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8E4963]/35 pb-3.5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[#E2B5C4]">
                  Результат анализа в реальном времени
                </p>
                <h3 className="mt-1 font-serif text-2xl font-semibold text-[#F6EAEF]">
                  {!cameraActive
                    ? 'Камера ожидает включения'
                    : engineMode === 'custom' && trainedClassesCount === 0
                      ? 'Обучите хотя бы один класс ниже'
                      : engineMode === 'teachable_url' && !tmInfo
                        ? 'Подключите модель Teachable Machine'
                        : isConfident && literaryOutcome
                          ? literaryOutcome.title
                          : isConfident && topPrediction
                            ? topPrediction.displayLabel
                            : 'Объект пока не распознан'}
                </h3>
              </div>

              {cameraActive && isConfident && topPrediction && (
                <div className="text-right">
                  <span className="block text-[11px] uppercase tracking-wider text-[#CFAAB6]">
                    Уверенность
                  </span>
                  <span className="font-mono text-2xl font-semibold text-[#E5C3CE] tabular-nums">
                    {topPrediction.percent}%
                  </span>
                </div>
              )}
            </div>

            {/* Active state hints when camera is off or custom/TM model not yet configured */}
            {!cameraActive && (
              <p className="text-sm leading-relaxed text-[#CFAAB6]">
                После запуска камеры модель{' '}
                {engineMode === 'mobilenet'
                  ? 'TensorFlow.js MobileNet'
                  : engineMode === 'custom'
                    ? 'обученного классификатора классов'
                    : 'Google Teachable Machine'}{' '}
                начнёт непрерывно вычислять вероятности для каждого кадра и сопоставлять предмет с
                образами драмы «Гроза».
              </p>
            )}

            {cameraActive && !activeModeReady && !modelLoading && (
              <div className="rounded-md border border-[#8E4963]/45 bg-[#2B121D] p-4 text-xs leading-relaxed text-[#CFAAB6]">
                {engineMode === 'custom' ? (
                  <p>
                    Во вкладке «Свои классы» пока нет записанных образцов. Нажмите{' '}
                    <strong className="text-[#F6EAEF]">«Снять с камеры»</strong> или загрузите фото
                    для одного или нескольких классов ниже — после этого классификация заработает
                    мгновенно.
                  </p>
                ) : (
                  <p>
                    Укажите ссылку на модель Google Teachable Machine или загрузите её файлы
                    (<code className="font-mono text-[#E5C3CE]">model.json</code>,{' '}
                    <code className="font-mono text-[#E5C3CE]">weights.bin</code>,{' '}
                    <code className="font-mono text-[#E5C3CE]">metadata.json</code>) в панели ниже.
                  </p>
                )}
              </div>
            )}

            {cameraActive && activeModeReady && !isConfident && (
              <div className="rounded-md border border-[#8E4963]/45 bg-[#2B121D] p-4 text-xs leading-relaxed text-[#CFAAB6]">
                <p className="font-semibold text-[#F6EAEF]">Объект пока не распознан</p>
                <p className="mt-1">
                  Ни один класс не набрал уверенности выше {confidenceThreshold}%. Наведите камеру
                  ближе на предмет, выровняйте освещение или дообучите модель новым примером.
                </p>
              </div>
            )}

            {/* Visual Probability Indicators */}
            {cameraActive && predictions.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-medium uppercase tracking-wider text-[#CFAAB6]">
                  Визуальные индикаторы вероятности
                </p>
                <div className="space-y-2.5">
                  {predictions.slice(0, 4).map((pred, idx) => {
                    const meetsThreshold = pred.percent >= confidenceThreshold;
                    const barColor =
                      idx === 0 && meetsThreshold
                        ? 'bg-[#D4A5B5]'
                        : meetsThreshold
                          ? 'bg-[#9E4B67]'
                          : 'bg-[#6E354A]';

                    return (
                      <div key={pred.classId} className="space-y-1">
                        <div className="flex items-center justify-between gap-3 text-xs">
                          <span
                            className={`truncate font-medium ${
                              idx === 0 && meetsThreshold ? 'text-[#E5C3CE]' : 'text-[#F6EAEF]'
                            }`}
                            title={pred.displayLabel}
                          >
                            {pred.displayLabel}
                          </span>
                          <span className="font-mono font-medium text-[#F6EAEF] tabular-nums shrink-0">
                            {pred.percent}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#341624]">
                          <div
                            className={`h-full rounded-full transition-all duration-150 ${barColor}`}
                            style={{ width: `${Math.max(2, Math.min(100, pred.percent))}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Literary Description & Integration with «Гроза» */}
            {cameraActive && isConfident && literaryOutcome && topPrediction && (
              <div
                className={`space-y-3 rounded-md border p-4 ${
                  literaryOutcome.hasGrozaLink
                    ? 'border-[#D4A5B5]/45 bg-[#8B3F59]/22'
                    : 'border-[#8E4963]/45 bg-[#2B121D]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F6EAEF]">
                    <BookOpen className="h-4 w-4 text-[#E2B5C4]" />
                    <span>
                      {literaryOutcome.hasGrozaLink
                        ? 'Литературное описание · Драма «Гроза»'
                        : 'Литературно-историческая заметка'}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#CFAAB6]">
                    Класс модели: {topPrediction.rawLabel.split(',')[0]}
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-[#EAD3DC]">
                  {literaryOutcome.literaryDescription}
                </p>

                <p className="text-xs leading-relaxed text-[#CFAAB6]">
                  <strong className="text-[#F6EAEF]">Смысл и контекст: </strong>
                  {literaryOutcome.symbolism}
                </p>

                {literaryOutcome.characters.length > 0 && (
                  <p className="text-xs text-[#CFAAB6]">
                    <strong className="text-[#F6EAEF]">Персонажи пьесы: </strong>
                    {literaryOutcome.characters.join(' · ')}
                  </p>
                )}

                {literaryOutcome.quote && (
                  <blockquote className="border-y border-[#8E4963]/40 py-2.5 text-xs italic text-[#E5C3CE]">
                    «{literaryOutcome.quote}»
                    {literaryOutcome.quoteSource && (
                      <span className="not-italic text-[#CFAAB6]">
                        {' '}
                        — {literaryOutcome.quoteSource}
                      </span>
                    )}
                  </blockquote>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {literaryOutcome.catalogItem && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCatalogObject(literaryOutcome.catalogItem!);
                        onRecordDetection(literaryOutcome.title, [
                          literaryOutcome.catalogItem!.id,
                        ]);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#8B3F59] px-3.5 py-2 text-xs font-medium text-[#F6EAEF] transition-colors hover:bg-[#9E4B67] whitespace-nowrap shrink-0"
                    >
                      <span>Открыть полное досье в галерее</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      onRecordDetection(
                        literaryOutcome.title,
                        literaryOutcome.catalogItem ? [literaryOutcome.catalogItem.id] : [],
                      )
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#8E4963]/55 bg-[#2B121D] px-3.5 py-2 text-xs font-medium text-[#F6EAEF] transition-colors hover:border-[#D4A5B5] whitespace-nowrap shrink-0"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#E5C3CE]" />
                    <span>Сохранить находку в историю</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mode-Specific Panel 2: Custom Class Training & Expansion Studio (Teachable Machine Transfer Learning) */}
      {engineMode === 'custom' && (
        <div className="space-y-6 border-t border-[#8E4963]/35 pt-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#E2B5C4]">
                <Layers className="h-3.5 w-3.5" />
                <span>Дополнительное обучение модели в браузере</span>
              </div>
              <h3 className="font-serif text-2xl font-semibold text-[#F6EAEF]">
                Расширение списка распознаваемых классов ({customClasses.length})
              </h3>
              <p className="text-xs leading-relaxed text-[#CFAAB6]">
                Снимите образцы предметов с веб-камеры (или загрузите фотографии) для каждого
                класса. Модель извлекает признаки через TensorFlow.js MobileNet и обучает
                классификатор в реальном времени без отправки видео на сервер.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExportCustomModel}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#8E4963]/50 bg-[#2B121D] px-3 py-1.5 text-xs font-medium text-[#F6EAEF] hover:border-[#D4A5B5] whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5 text-[#E2B5C4]" />
                <span>Экспорт классов</span>
              </button>

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#8E4963]/50 bg-[#2B121D] px-3 py-1.5 text-xs font-medium text-[#F6EAEF] hover:border-[#D4A5B5] whitespace-nowrap shrink-0">
                <FolderUp className="h-3.5 w-3.5 text-[#E2B5C4]" />
                <span>Импорт JSON</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => void handleImportCustomModel(e)}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  setCustomClasses(DEFAULT_CUSTOM_CLASSES);
                  setTrainingNotice('Список классов сброшен к базовым заготовкам.');
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#8E4963]/50 bg-[#2B121D] px-3 py-1.5 text-xs font-medium text-[#CFAAB6] hover:text-[#F4B4C2] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Сбросить</span>
              </button>
            </div>
          </div>

          {trainingNotice && (
            <div className="rounded-md border border-[#D4A5B5]/45 bg-[#3A1927] px-4 py-2.5 text-xs text-[#E5C3CE]">
              {trainingNotice}
            </div>
          )}

          {/* Create New Class Form */}
          <form
            onSubmit={handleAddNewClass}
            className="rounded-lg border border-[#8E4963]/45 bg-[#1F0C15] p-5 space-y-4"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F6EAEF]">
              <Plus className="h-4 w-4 text-[#E2B5C4]" />
              <span>Добавить новый класс в модель</span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="md:col-span-4 space-y-1">
                <label
                  htmlFor="new-class-name"
                  className="block text-xs font-medium text-[#CFAAB6]"
                >
                  Название класса
                </label>
                <input
                  id="new-class-name"
                  type="text"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="Например: Шаль Катерины или Книга «Гроза»"
                  className="w-full rounded-md border border-[#8E4963]/50 bg-[#28111B] px-3 py-2 text-xs text-[#F6EAEF] placeholder:text-[#CFAAB6]/60 focus:border-[#D4A5B5] focus:outline-none"
                />
              </div>

              <div className="md:col-span-4 space-y-1">
                <label
                  htmlFor="new-class-groza-link"
                  className="block text-xs font-medium text-[#CFAAB6]"
                >
                  Связь с образом драмы «Гроза»
                </label>
                <select
                  id="new-class-groza-link"
                  value={newClassLinkedId}
                  onChange={(e) =>
                    setNewClassLinkedId(
                      e.target.value as LiteraryObjectItem['id'] | 'none',
                    )
                  }
                  className="w-full rounded-md border border-[#8E4963]/50 bg-[#28111B] px-3 py-2 text-xs text-[#F6EAEF] focus:border-[#D4A5B5] focus:outline-none"
                >
                  <option value="none">Свободный предмет (без привязки к символу)</option>
                  {LITERARY_OBJECTS_CATALOG.map((obj) => (
                    <option key={obj.id} value={obj.id}>
                      {obj.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-4 space-y-1">
                <label
                  htmlFor="new-class-desc"
                  className="block text-xs font-medium text-[#CFAAB6]"
                >
                  Литературное пояснение (необязательно)
                </label>
                <input
                  id="new-class-desc"
                  type="text"
                  value={newClassDesc}
                  onChange={(e) => setNewClassDesc(e.target.value)}
                  placeholder="Краткое описание роли предмета..."
                  className="w-full rounded-md border border-[#8E4963]/50 bg-[#28111B] px-3 py-2 text-xs text-[#F6EAEF] placeholder:text-[#CFAAB6]/60 focus:border-[#D4A5B5] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-[#CFAAB6] tabular-nums">
                Всего записано обучающих образцов: {totalTrainedSamples}
              </p>
              <button
                type="submit"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#8B3F59] px-4 py-2 text-xs font-medium text-[#F6EAEF] transition-colors hover:bg-[#9E4B67] whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Добавить класс</span>
              </button>
            </div>
          </form>

          {/* Trainable Class Cards Grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {customClasses.map((cls) => {
              const linkedCatalog =
                cls.linkedObjectId !== 'none'
                  ? LITERARY_OBJECTS_CATALOG.find((o) => o.id === cls.linkedObjectId)
                  : null;
              const isBursting = burstCapturingId === cls.id;

              return (
                <div
                  key={cls.id}
                  className="flex flex-col justify-between rounded-lg border border-[#8E4963]/45 bg-[#1F0C15] p-5 space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#CFAAB6]">
                          <span className="font-mono font-medium text-[#E5C3CE] tabular-nums">
                            Образцов: {cls.embeddings.length}
                          </span>
                          {linkedCatalog && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#E2B5C4]">
                                Образ «Грозы»: {linkedCatalog.title}
                              </span>
                            </>
                          )}
                        </div>
                        <h4 className="mt-0.5 font-serif text-xl font-semibold text-[#F6EAEF]">
                          {cls.name}
                        </h4>
                      </div>

                      {customClasses.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Удалить класс ${cls.name}`}
                          onClick={() => handleDeleteClass(cls.id)}
                          className="cursor-pointer rounded p-1 text-[#CFAAB6] hover:bg-[#3A1927] hover:text-[#F4B4C2]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    <p className="text-xs leading-relaxed text-[#CFAAB6]">
                      {cls.description}
                    </p>
                  </div>

                  {/* Captured sample thumbnails */}
                  {cls.sampleThumbnails.length > 0 && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {cls.sampleThumbnails.map((thumb, idx) => (
                        <img
                          key={`${cls.id}-thumb-${idx}`}
                          src={thumb}
                          alt={`Образец ${idx + 1} класса ${cls.name}`}
                          className="h-12 w-16 shrink-0 rounded border border-[#8E4963]/45 object-cover"
                        />
                      ))}
                    </div>
                  )}

                  {/* Capture & Upload Actions */}
                  <div className="flex flex-wrap items-center gap-2 border-t border-[#8E4963]/30 pt-3">
                    <button
                      type="button"
                      disabled={!cameraActive || Boolean(burstCapturingId)}
                      onClick={() => void handleCaptureSingleSample(cls.id)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#8B3F59] px-3 py-1.5 text-xs font-medium text-[#F6EAEF] transition-colors hover:bg-[#9E4B67] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      <span>Снять с камеры (+1)</span>
                    </button>

                    <button
                      type="button"
                      disabled={!cameraActive || Boolean(burstCapturingId)}
                      onClick={() => void handleCaptureBurstSamples(cls.id)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#D4A5B5]/45 bg-[#2B121D] px-3 py-1.5 text-xs font-medium text-[#E5C3CE] transition-colors hover:bg-[#3A1927] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
                    >
                      {isBursting ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Запись серии…</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Серия (+8)</span>
                        </>
                      )}
                    </button>

                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#8E4963]/50 bg-[#2B121D] px-3 py-1.5 text-xs font-medium text-[#F6EAEF] transition-colors hover:border-[#D4A5B5] whitespace-nowrap shrink-0">
                      <Upload className="h-3.5 w-3.5 text-[#E2B5C4]" />
                      <span>Фото</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => void handleUploadClassSamples(cls.id, e)}
                        className="sr-only"
                      />
                    </label>

                    {cls.embeddings.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleClearClassSamples(cls.id)}
                        className="ml-auto cursor-pointer text-xs text-[#F4B4C2] hover:underline"
                      >
                        Очистить
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Mode-Specific Panel 3: External Google Teachable Machine Image Model Loader */}
      {engineMode === 'teachable_url' && (
        <div className="space-y-5 border-t border-[#8E4963]/35 pt-6">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-[#E2B5C4]">
              Подключение модели Google Teachable Machine
            </p>
            <h3 className="font-serif text-2xl font-semibold text-[#F6EAEF]">
              Загрузка обученной модели (Image Project)
            </h3>
            <p className="max-w-3xl text-xs leading-relaxed text-[#CFAAB6]">
              Вставьте публичную ссылку на модель, обученную в Google Teachable Machine (например,{' '}
              <code className="font-mono text-[#E5C3CE]">https://teachablemachine.withgoogle.com/models/.../</code>
              ), либо загрузите три экспортированных файла (
              <code className="font-mono text-[#E5C3CE]">model.json</code>,{' '}
              <code className="font-mono text-[#E5C3CE]">weights.bin</code>,{' '}
              <code className="font-mono text-[#E5C3CE]">metadata.json</code>). Названия классов автоматически
              сопоставятся с базой «Грозы».
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <form
              onSubmit={handleLoadTmFromUrl}
              className="space-y-3 rounded-lg border border-[#8E4963]/45 bg-[#1F0C15] p-5 lg:col-span-7"
            >
              <label
                htmlFor="tm-model-url"
                className="block text-xs font-medium text-[#F6EAEF]"
              >
                Ссылка на модель Teachable Machine
              </label>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <div className="relative flex-1">
                  <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#CFAAB6]" />
                  <input
                    id="tm-model-url"
                    type="url"
                    value={tmUrlInput}
                    onChange={(e) => setTmUrlInput(e.target.value)}
                    placeholder="https://teachablemachine.withgoogle.com/models/..."
                    className="w-full rounded-md border border-[#8E4963]/50 bg-[#28111B] py-2 pl-9 pr-3 text-xs text-[#F6EAEF] placeholder:text-[#CFAAB6]/60 focus:border-[#D4A5B5] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={tmLoading}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md bg-[#8B3F59] px-4 py-2 text-xs font-medium text-[#F6EAEF] transition-colors hover:bg-[#9E4B67] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {tmLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Загрузка…</span>
                    </>
                  ) : (
                    <span>Загрузить модель</span>
                  )}
                </button>
              </div>
            </form>

            <div className="flex flex-col justify-between space-y-3 rounded-lg border border-[#8E4963]/45 bg-[#1F0C15] p-5 lg:col-span-5">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#F6EAEF]">
                  Или загрузите локальные файлы модели
                </p>
                <p className="text-[11px] text-[#CFAAB6]">
                  Выберите вместе <code className="font-mono text-[#E5C3CE]">model.json</code>,{' '}
                  <code className="font-mono text-[#E5C3CE]">weights.bin</code> и{' '}
                  <code className="font-mono text-[#E5C3CE]">metadata.json</code>.
                </p>
              </div>

              <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#8E4963]/55 bg-[#5E283D] px-4 py-2 text-xs font-medium text-[#F6EAEF] transition-colors hover:bg-[#73324B]">
                <FolderUp className="h-4 w-4" />
                <span>Выбрать файлы модели</span>
                <input
                  type="file"
                  multiple
                  accept=".json,.bin"
                  onChange={(e) => void handleLoadTmFromFiles(e)}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          {tmError && (
            <div className="flex items-start gap-2 rounded-md border border-[#E1889B]/55 bg-[#521A2B]/80 p-3.5 text-xs text-[#F4B4C2]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{tmError}</span>
            </div>
          )}

          {tmInfo && (
            <div className="rounded-lg border border-[#D4A5B5]/45 bg-[#8B3F59]/22 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#E5C3CE]">
                  Модель подключена: {tmInfo.modelName || tmInfo.sourceLabel}
                </span>
                <span className="font-mono text-[#CFAAB6] tabular-nums">
                  Классов: {tmInfo.labels.length}
                </span>
              </div>
              <p className="text-xs text-[#F6EAEF]">
                Классы модели: {tmInfo.labels.join(' · ')}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
