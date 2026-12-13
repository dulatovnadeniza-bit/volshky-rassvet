import * as tf from '@tensorflow/tfjs';
import * as mobilenet from '@tensorflow-models/mobilenet';
import * as knnClassifier from '@tensorflow-models/knn-classifier';
import {
  LITERARY_OBJECTS_CATALOG,
  normalizeSearchText,
  type LiteraryObjectItem,
} from '../data/literaryObjectsData';

export interface LivePredictionItem {
  classId: string;
  rawLabel: string;
  displayLabel: string;
  probability: number; // 0..1
  percent: number; // 0..100
}

export interface CustomTrainingClass {
  id: string;
  name: string;
  description: string;
  linkedObjectId: LiteraryObjectItem['id'] | 'none';
  quote?: string;
  sampleThumbnails: string[];
  embeddings: number[][];
}

export interface TeachableMachineMetadata {
  labels: string[];
  imageSize: number;
  modelName?: string;
}

export interface LoadedTeachableModel {
  model: tf.LayersModel;
  metadata: TeachableMachineMetadata;
  sourceLabel: string;
}

export interface LiteraryMatchOutcome {
  catalogItem: LiteraryObjectItem | null;
  customClass: CustomTrainingClass | null;
  title: string;
  literaryDescription: string;
  symbolism: string;
  characters: string[];
  quote?: string;
  quoteSource?: string;
  hasGrozaLink: boolean;
}

const CUSTOM_CLASSES_STORAGE_KEY = 'volga_dawn_tm_custom_classes_v1';
const MAX_STORED_THUMBNAILS_PER_CLASS = 4;
const MAX_STORED_EMBEDDINGS_PER_CLASS = 24;

export const DEFAULT_CUSTOM_CLASSES: CustomTrainingClass[] = [
  {
    id: 'cls-gate-key',
    name: 'Ключ от калитки',
    description:
      'Старинный или металлический ключ — символ запретного порога, тайны и нравственного выбора Катерины.',
    linkedObjectId: 'gate_key',
    sampleThumbnails: [],
    embeddings: [],
  },
  {
    id: 'cls-letter-book',
    name: 'Письмо и книга',
    description:
      'Рукописные листы, тетрадь, книга или перо — живое слово исповеди и авторский голос драмы «Гроза».',
    linkedObjectId: 'letter_manuscript',
    sampleThumbnails: [],
    embeddings: [],
  },
  {
    id: 'cls-merchant-tea',
    name: 'Предмет купеческого быта',
    description:
      'Чайная утварь, самовар, сосуд или настольные часы — приметы размеренного уклада купеческой горницы XIX века.',
    linkedObjectId: 'merchant_interior',
    sampleThumbnails: [],
    embeddings: [],
  },
  {
    id: 'cls-background',
    name: 'Фон / посторонний предмет',
    description:
      'Нейтральный фон комнаты, стол или современный бытовой предмет, не относящийся к изучаемым символам.',
    linkedObjectId: 'none',
    sampleThumbnails: [],
    embeddings: [],
  },
];

// Honest Russian translations + semantic links to «Гроза» for real MobileNet ImageNet outputs
const IMAGENET_LITERARY_MAP: Array<{
  keywords: string[];
  russianLabel: string;
  linkedObjectId: LiteraryObjectItem['id'] | 'none';
}> = [
  {
    keywords: ['envelope', 'mail', 'letter', 'paper'],
    russianLabel: 'Конверт и письмо',
    linkedObjectId: 'letter_manuscript',
  },
  {
    keywords: ['fountain pen', 'quill', 'ballpoint'],
    russianLabel: 'Перо / письменный прибор',
    linkedObjectId: 'letter_manuscript',
  },
  {
    keywords: ['book jacket', 'bookcase', 'library', 'notebook', 'binder', 'comic book', 'book'],
    russianLabel: 'Книга / рукописный том',
    linkedObjectId: 'letter_manuscript',
  },
  {
    keywords: ['teapot', 'coffeepot', 'espresso maker', 'pitcher', 'goblet'],
    russianLabel: 'Самовар / чайный сосуд',
    linkedObjectId: 'merchant_interior',
  },
  {
    keywords: ['cup', 'coffee mug', 'tea'],
    russianLabel: 'Чайная чашка',
    linkedObjectId: 'merchant_interior',
  },
  {
    keywords: ['analog clock', 'wall clock', 'grandfather clock', 'pendulum', 'candle'],
    russianLabel: 'Старинные часы / подсвечник',
    linkedObjectId: 'merchant_interior',
  },
  {
    keywords: ['padlock', 'combination lock', 'key', 'lock', 'chain'],
    russianLabel: 'Ключ / кованый замок',
    linkedObjectId: 'gate_key',
  },
  {
    keywords: ['church', 'monastery', 'bell cote', 'steeple', 'dome', 'altar'],
    russianLabel: 'Храм / колокольня',
    linkedObjectId: 'kalinov_church',
  },
  {
    keywords: ['lakeside', 'seashore', 'river', 'canoe', 'boathouse', 'paddle', 'gondola', 'speedboat'],
    russianLabel: 'Река / лодка у берега',
    linkedObjectId: 'volga_river',
  },
  {
    keywords: ['picket fence', 'worm fence', 'wooden fence', 'garden', 'park bench'],
    russianLabel: 'Садовая ограда / скамья',
    linkedObjectId: 'garden_wicket',
  },
  {
    keywords: ['cabin', 'barn', 'thatch', 'log', 'shoji'],
    russianLabel: 'Деревянный дом',
    linkedObjectId: 'kabnov_house',
  },
  {
    keywords: ['umbrella', 'raincoat'],
    russianLabel: 'Защита от непогоды / грозы',
    linkedObjectId: 'thunderstorm',
  },
  {
    keywords: ['stole', 'poncho', 'gown', 'hoopskirt', 'overskirt', 'cardigan', 'velvet', 'wool', 'cloak', 'kimono', 'apron'],
    russianLabel: 'Шаль / одежда и ткань',
    linkedObjectId: 'womens_wear_19c',
  },
  {
    keywords: ['cellular telephone', 'smartphone', 'iphone', 'laptop', 'notebook computer', 'desktop computer', 'monitor', 'keyboard', 'mouse', 'television'],
    russianLabel: 'Современное цифровое устройство',
    linkedObjectId: 'none',
  },
  {
    keywords: ['water bottle', 'plastic bag', 'sunglasses', 'headphones', 'headset', 'watch', 'hand'],
    russianLabel: 'Современный бытовой предмет',
    linkedObjectId: 'none',
  },
];

let cachedMobileNetPromise: Promise<mobilenet.MobileNet> | null = null;

export async function ensureTfBackendReady(): Promise<void> {
  await tf.ready();
  const current = tf.getBackend();
  if (current !== 'webgl') {
    try {
      await tf.setBackend('webgl');
      await tf.ready();
    } catch {
      // Fall back safely to default CPU backend when WebGL is unavailable
      await tf.ready();
    }
  }
}

export async function getMobileNetModel(): Promise<mobilenet.MobileNet> {
  if (!cachedMobileNetPromise) {
    cachedMobileNetPromise = (async () => {
      await ensureTfBackendReady();
      return mobilenet.load({ version: 2, alpha: 1.0 });
    })();
  }
  try {
    return await cachedMobileNetPromise;
  } catch (err) {
    cachedMobileNetPromise = null;
    throw err;
  }
}

export function loadSavedCustomClasses(): CustomTrainingClass[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_CLASSES_STORAGE_KEY);
    if (!raw) return DEFAULT_CUSTOM_CLASSES;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_CUSTOM_CLASSES;
    }
    return (parsed as CustomTrainingClass[]).map((item) => ({
      id: String(item.id || `cls-${Date.now()}`),
      name: String(item.name || 'Без названия'),
      description: String(item.description || ''),
      linkedObjectId: item.linkedObjectId || 'none',
      quote: item.quote ? String(item.quote) : undefined,
      sampleThumbnails: Array.isArray(item.sampleThumbnails)
        ? item.sampleThumbnails.slice(0, MAX_STORED_THUMBNAILS_PER_CLASS)
        : [],
      embeddings: Array.isArray(item.embeddings)
        ? item.embeddings.slice(0, MAX_STORED_EMBEDDINGS_PER_CLASS)
        : [],
    }));
  } catch {
    return DEFAULT_CUSTOM_CLASSES;
  }
}

export function saveCustomClasses(classes: CustomTrainingClass[]): void {
  try {
    const compacted = classes.map((cls) => ({
      ...cls,
      sampleThumbnails: cls.sampleThumbnails.slice(0, MAX_STORED_THUMBNAILS_PER_CLASS),
      embeddings: cls.embeddings.slice(0, MAX_STORED_EMBEDDINGS_PER_CLASS),
    }));
    window.localStorage.setItem(CUSTOM_CLASSES_STORAGE_KEY, JSON.stringify(compacted));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function rebuildKnnFromCustomClasses(
  classes: CustomTrainingClass[],
): knnClassifier.KNNClassifier {
  const knn = knnClassifier.create();
  for (const cls of classes) {
    for (const vec of cls.embeddings) {
      if (Array.isArray(vec) && vec.length > 0) {
        const tensor = tf.tensor2d([vec], [1, vec.length]);
        knn.addExample(tensor, cls.id);
        tensor.dispose();
      }
    }
  }
  return knn;
}

export function extractMobileNetEmbedding(
  net: mobilenet.MobileNet,
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
): number[] {
  return tf.tidy(() => {
    const activation = net.infer(source, true) as tf.Tensor;
    const squeezed = activation.squeeze();
    return Array.from(squeezed.dataSync());
  });
}

function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function classifyWithCustomKnn(
  net: mobilenet.MobileNet,
  knn: knnClassifier.KNNClassifier,
  classes: CustomTrainingClass[],
  source: HTMLVideoElement | HTMLCanvasElement,
): Promise<LivePredictionItem[]> {
  const trainedClasses = classes.filter((c) => c.embeddings.length > 0);
  if (trainedClasses.length === 0) {
    return [];
  }

  const activationTensor = tf.tidy(() => {
    return (net.infer(source, true) as tf.Tensor).reshape([1, -1]);
  });

  try {
    const liveVector = Array.from(activationTensor.dataSync());

    // Compute real cosine similarity to the best matching sample of each trained class
    const similaritiesById: Record<string, number> = {};
    for (const cls of trainedClasses) {
      let bestSim = 0;
      for (const sampleVec of cls.embeddings) {
        const sim = cosineSimilarity(liveVector, sampleVec);
        if (sim > bestSim) bestSim = sim;
      }
      similaritiesById[cls.id] = bestSim;
    }

    if (trainedClasses.length === 1) {
      // Single-class guard: use genuine cosine similarity scaled realistically so unrelated objects fail threshold
      const only = trainedClasses[0];
      const rawSim = similaritiesById[only.id] ?? 0;
      const calibratedProb = Math.max(0, Math.min(0.99, (rawSim - 0.35) / 0.52));
      return [
        {
          classId: only.id,
          rawLabel: only.name,
          displayLabel: only.name,
          probability: calibratedProb,
          percent: Math.round(calibratedProb * 100),
        },
      ];
    }

    const kVal = Math.min(
      5,
      Math.max(1, trainedClasses.reduce((sum, c) => sum + c.embeddings.length, 0)),
    );
    const result = await knn.predictClass(activationTensor, kVal);

    const items: LivePredictionItem[] = trainedClasses.map((cls) => {
      const knnProb = result.confidences[cls.id] ?? 0;
      const bestSim = similaritiesById[cls.id] ?? 0;
      // Dampen KNN probability if the live embedding is distant from every stored sample
      const similarityFactor = bestSim < 0.62 ? Math.max(0.15, bestSim / 0.65) : 1;
      const calibrated = Math.max(0, Math.min(1, knnProb * similarityFactor));
      return {
        classId: cls.id,
        rawLabel: cls.name,
        displayLabel: cls.name,
        probability: calibrated,
        percent: Math.round(calibrated * 100),
      };
    });

    return items.sort((a, b) => b.probability - a.probability);
  } finally {
    activationTensor.dispose();
  }
}

export async function classifyWithMobileNet(
  net: mobilenet.MobileNet,
  source: HTMLVideoElement | HTMLCanvasElement,
): Promise<LivePredictionItem[]> {
  const rawResults = await net.classify(source, 5);
  return rawResults.map((item, idx) => {
    const primaryEng = item.className.split(',')[0].trim();
    const mapped = findImageNetMapping(item.className);
    const displayLabel = mapped
      ? `${mapped.russianLabel} (${primaryEng})`
      : primaryEng;
    return {
      classId: `mobilenet-${idx}-${primaryEng}`,
      rawLabel: item.className,
      displayLabel,
      probability: item.probability,
      percent: Math.round(item.probability * 100),
    };
  });
}

function findImageNetMapping(rawClassName: string) {
  const lower = rawClassName.toLowerCase();
  for (const entry of IMAGENET_LITERARY_MAP) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return entry;
    }
  }
  return null;
}

export function normalizeTeachableMachineBaseUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error('Укажите ссылку на модель Google Teachable Machine.');
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Некорректный URL. Пример: https://teachablemachine.withgoogle.com/models/.../');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Разрешены только адреса http:// или https://.');
  }

  let href = parsed.toString();
  if (href.endsWith('model.json')) {
    href = href.slice(0, -'model.json'.length);
  } else if (href.endsWith('metadata.json')) {
    href = href.slice(0, -'metadata.json'.length);
  }
  if (!href.endsWith('/')) {
    href += '/';
  }
  return href;
}

export async function loadTeachableMachineFromUrl(
  rawUrl: string,
): Promise<LoadedTeachableModel> {
  await ensureTfBackendReady();
  const baseUrl = normalizeTeachableMachineBaseUrl(rawUrl);

  const metaResp = await fetch(`${baseUrl}metadata.json`);
  if (!metaResp.ok) {
    throw new Error('Не удалось загрузить metadata.json по указанному адресу.');
  }
  const metaJson = (await metaResp.json()) as Partial<TeachableMachineMetadata>;
  if (!Array.isArray(metaJson.labels) || metaJson.labels.length === 0) {
    throw new Error('Файл metadata.json не содержит списка классов (labels).');
  }

  const model = await tf.loadLayersModel(`${baseUrl}model.json`);
  const imageSize =
    typeof metaJson.imageSize === 'number' && metaJson.imageSize > 0
      ? metaJson.imageSize
      : 224;

  return {
    model,
    metadata: {
      labels: metaJson.labels.map(String),
      imageSize,
      modelName: metaJson.modelName ? String(metaJson.modelName) : undefined,
    },
    sourceLabel: baseUrl,
  };
}

export async function loadTeachableMachineFromFiles(
  modelFile: File,
  weightsFiles: File[],
  metadataFile: File,
): Promise<LoadedTeachableModel> {
  await ensureTfBackendReady();
  const metaText = await metadataFile.text();
  const metaJson = JSON.parse(metaText) as Partial<TeachableMachineMetadata>;
  if (!Array.isArray(metaJson.labels) || metaJson.labels.length === 0) {
    throw new Error('Файл metadata.json не содержит массива классов (labels).');
  }

  const model = await tf.loadLayersModel(
    tf.io.browserFiles([modelFile, ...weightsFiles]),
  );
  const imageSize =
    typeof metaJson.imageSize === 'number' && metaJson.imageSize > 0
      ? metaJson.imageSize
      : 224;

  return {
    model,
    metadata: {
      labels: metaJson.labels.map(String),
      imageSize,
      modelName: metaJson.modelName ? String(metaJson.modelName) : modelFile.name,
    },
    sourceLabel: `Локальные файлы (${modelFile.name})`,
  };
}

export async function predictWithTeachableModel(
  loaded: LoadedTeachableModel,
  source: HTMLVideoElement | HTMLCanvasElement,
): Promise<LivePredictionItem[]> {
  const size = loaded.metadata.imageSize || 224;
  const outputTensor = tf.tidy(() => {
    const img = tf.browser.fromPixels(source);
    const resized = tf.image.resizeBilinear(img, [size, size]);
    const normalized = resized.toFloat().div(127.5).sub(1).expandDims(0);
    return loaded.model.predict(normalized) as tf.Tensor;
  });

  try {
    const data = await outputTensor.data();
    const results: LivePredictionItem[] = loaded.metadata.labels.map((label, idx) => {
      const prob = Number(data[idx] ?? 0);
      return {
        classId: `tm-${idx}-${label}`,
        rawLabel: label,
        displayLabel: label,
        probability: prob,
        percent: Math.round(prob * 100),
      };
    });
    return results.sort((a, b) => b.probability - a.probability);
  } finally {
    outputTensor.dispose();
  }
}

export function resolveLiteraryMatch(
  prediction: LivePredictionItem,
  customClasses: CustomTrainingClass[],
): LiteraryMatchOutcome {
  // 1. Check exact custom class match first
  const custom = customClasses.find(
    (c) =>
      c.id === prediction.classId ||
      normalizeSearchText(c.name) === normalizeSearchText(prediction.rawLabel),
  );

  if (custom) {
    const linked =
      custom.linkedObjectId !== 'none'
        ? LITERARY_OBJECTS_CATALOG.find((o) => o.id === custom.linkedObjectId) ?? null
        : null;

    if (linked) {
      return {
        catalogItem: linked,
        customClass: custom,
        title: linked.title,
        literaryDescription: custom.description || linked.shortDescription,
        symbolism: linked.symbolism,
        characters: linked.characters,
        quote: custom.quote || linked.quote,
        quoteSource: linked.quoteSource,
        hasGrozaLink: true,
      };
    }

    return {
      catalogItem: null,
      customClass: custom,
      title: custom.name,
      literaryDescription:
        custom.description ||
        'Пользовательский класс, добавленный вами в библиотеку распознавания.',
      symbolism:
        'Вы можете в любой момент связать этот класс с одним из десяти образов драмы «Гроза» в панели обучения.',
      characters: [],
      quote: custom.quote,
      hasGrozaLink: false,
    };
  }

  // 2. Check ImageNet -> literary dictionary
  const imageNetEntry = findImageNetMapping(prediction.rawLabel);
  if (imageNetEntry) {
    if (imageNetEntry.linkedObjectId !== 'none') {
      const linked =
        LITERARY_OBJECTS_CATALOG.find((o) => o.id === imageNetEntry.linkedObjectId) ?? null;
      if (linked) {
        return {
          catalogItem: linked,
          customClass: null,
          title: linked.title,
          literaryDescription: linked.shortDescription,
          symbolism: linked.symbolism,
          characters: linked.characters,
          quote: linked.quote,
          quoteSource: linked.quoteSource,
          hasGrozaLink: true,
        };
      }
    }

    return {
      catalogItem: null,
      customClass: null,
      title: imageNetEntry.russianLabel,
      literaryDescription:
        'Физический предмет современной действительности, обнаруженный нейросетью в кадре.',
      symbolism:
        'Прямого аналога этого предмета в уездном городе Калинове 1859 года нет — сравните его с укладом купеческого быта XIX века или добавьте собственный класс в модели.',
      characters: [],
      hasGrozaLink: false,
    };
  }

  // 3. Check fuzzy Russian matching against the 10-object «Гроза» catalog (useful for Teachable Machine models trained with Russian labels!)
  const norm = normalizeSearchText(prediction.rawLabel);
  for (const item of LITERARY_OBJECTS_CATALOG) {
    const titleMatch =
      normalizeSearchText(item.title).includes(norm) ||
      norm.includes(normalizeSearchText(item.title));
    const tagMatch = item.tags.some((t) => {
      const nt = normalizeSearchText(t);
      return nt.length >= 3 && (norm.includes(nt) || nt.includes(norm));
    });
    if (titleMatch || tagMatch) {
      return {
        catalogItem: item,
        customClass: null,
        title: item.title,
        literaryDescription: item.shortDescription,
        symbolism: item.symbolism,
        characters: item.characters,
        quote: item.quote,
        quoteSource: item.quoteSource,
        hasGrozaLink: true,
      };
    }
  }

  return {
    catalogItem: null,
    customClass: null,
    title: prediction.displayLabel,
    literaryDescription:
      'Объект распознан нейросетью по видеопотоку в реальном времени.',
    symbolism:
      'Для точной привязки этого предмета к конкретному образу или мотиву драмы А. Н. Островского «Гроза» добавьте его в обучаемые классы.',
    characters: [],
    hasGrozaLink: false,
  };
}

export function captureVideoFrameThumbnail(video: HTMLVideoElement): string {
  const canvas = document.createElement('canvas');
  const targetW = 160;
  const aspect =
    video.videoWidth > 0 && video.videoHeight > 0
      ? video.videoHeight / video.videoWidth
      : 0.75;
  canvas.width = targetW;
  canvas.height = Math.round(targetW * aspect);
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.72);
}
