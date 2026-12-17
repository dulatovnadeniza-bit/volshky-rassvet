import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { createKaterinaRouter } from './server/katerinaRoutes.ts';

const PORT = Number(process.env.PORT) || 3000;

const DEPRECATED_MODELS = new Set([
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-pro',
  'gemini-2.0-flash',
  'gemini-2.0-pro',
  'gemini-2.0-flash-thinking',
]);

function getModelName(): string {
  const envModel = process.env.GEMINI_MODEL?.trim();
  if (envModel && !DEPRECATED_MODELS.has(envModel)) {
    return envModel;
  }
  return 'gemini-4-hydrogen';
}

function getFastModelName(): string {
  const envFast = process.env.GEMINI_FAST_MODEL?.trim();
  if (envFast && !DEPRECATED_MODELS.has(envFast)) {
    return envFast;
  }
  const envModel = process.env.GEMINI_MODEL?.trim();
  if (envModel && !DEPRECATED_MODELS.has(envModel) && envModel !== 'gemini-4-hydrogen') {
    return envModel;
  }
  return 'gemini-3.5-flash-lite';
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('Ключ GEMINI_API_KEY не задан на сервере. Укажите его в настройках Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

let cachedTtsClient: GoogleGenAI | null = null;
let cachedTtsKey = '';

function getTtsGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('Ключ GEMINI_API_KEY не задан на сервере. Укажите его в настройках Secrets.');
  }
  if (!cachedTtsClient || cachedTtsKey !== apiKey) {
    cachedTtsClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedTtsKey = apiKey;
  }
  return cachedTtsClient;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Serve public assets and uploaded character videos
  app.use(express.static(path.resolve(process.cwd(), 'public')));

  // 1. Modular "Ожившая Катерина" routes (chat, TTS, lip-sync, portrait upload, ZIP export)
  app.use(
    '/api/katerina',
    createKaterinaRouter({
      getGeminiClient,
      getTtsGeminiClient,
      getModelName,
      getFastModelName,
    }),
  );

  // 3. Speech error analysis endpoint
  app.post('/api/speech-analysis', async (req: Request, res: Response) => {
    try {
      const {
        characterName,
        quote,
        faultyFragment,
        selectedRuleTitle,
        correctRuleTitle,
        correctedQuote,
        isCorrect,
      } = req.body as {
        characterName?: string;
        quote?: string;
        faultyFragment?: string;
        selectedRuleTitle?: string;
        correctRuleTitle?: string;
        correctedQuote?: string;
        isCorrect?: boolean;
      };

      if (!quote || !faultyFragment || !selectedRuleTitle || !correctRuleTitle) {
        res.status(400).json({ error: 'Недостаточно данных для филологического разбора.' });
        return;
      }

      const prompt = `Пользователь разбирает речевую ошибку в стилизованной реплике персонажа "${characterName || 'герой пьесы Островского'}".
Реплика с намеренной ошибкой: «${quote}»
Ошибочный фрагмент: «${faultyFragment}»
Исправленный вариант: «${correctedQuote || ''}»
Пользователь выбрал правило: «${selectedRuleTitle}»
Верное правило: «${correctRuleTitle}»
Ответ пользователя верный: ${isCorrect ? 'да' : 'нет'}.

Дай краткое, живое и точное филологическое объяснение на русском языке (3–4 предложения):
1. Если пользователь ошибся, мягко поясни, почему выбранное им правило здесь не главное, и раскрой верное правило.
2. Объясни, в чём именно состоит языковая или стилистическая ошибка в данном фрагменте.
3. Отметь, как на самом деле строит живую речь этого героя А. Н. Островский.`;

      const fastModel = getFastModelName();
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: fastModel,
        input: prompt,
        system_instruction:
          'Ты — филолог и специалист по русской литературе XIX века и языку пьес А. Н. Островского. Пиши ясно, доброжелательно и грамотно, без канцелярита.',
        generation_config: {
          thinking_level: fastModel.includes('flash-lite') ? 'minimal' : 'low',
        },
        store: false,
      });

      const explanation = interaction.output_text?.trim();
      if (!explanation) {
        res.status(502).json({ error: 'Не удалось сформировать объяснение ИИ.' });
        return;
      }

      res.json({ explanation });
    } catch (error) {
      console.error('Speech analysis error:', error);
      const message =
        error instanceof Error ? error.message : 'Ошибка при генерации разбора речи.';
      res.status(500).json({ error: message });
    }
  });

  // 4. Multimodal item recognition & 3-tier automatic image search
  interface ImageAttribution {
    sourceName: string;
    authorName: string;
    authorUrl?: string;
    sourceUrl?: string;
    licenseNote?: string;
  }

  interface ExternalImageResult {
    imageSourceType: 'unsplash' | 'pixabay';
    imageSourceLabel: string;
    primaryImageUrl: string;
    attribution: ImageAttribution;
  }

  function isSafeHttpsUrl(raw: unknown): raw is string {
    if (typeof raw !== 'string') return false;
    try {
      const u = new URL(raw);
      return u.protocol === 'https:';
    } catch {
      return false;
    }
  }

  async function searchExternalImage(
    queryEn: string,
    queryRu: string,
  ): Promise<ExternalImageResult | null> {
    const unsplashKey = process.env.UNSPLASH_ACCESS_KEY?.trim();
    const pixabayKey = process.env.PIXABAY_API_KEY?.trim();

    if (unsplashKey && queryEn) {
      try {
        const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(
          queryEn,
        )}&per_page=3&orientation=landscape&content_filter=high`;
        const resp = await fetch(url, {
          headers: {
            Authorization: `Client-ID ${unsplashKey}`,
            'Accept-Version': 'v1',
          },
        });
        if (resp.ok) {
          const data = (await resp.json()) as {
            results?: Array<{
              urls?: { regular?: string; small?: string };
              links?: { html?: string };
              user?: { name?: string; links?: { html?: string } };
            }>;
          };
          const first = data.results?.[0];
          const imageUrl = first?.urls?.regular || first?.urls?.small;
          if (isSafeHttpsUrl(imageUrl)) {
            const rawAuthorUrl = first?.user?.links?.html;
            const rawSourceUrl = first?.links?.html;
            return {
              imageSourceType: 'unsplash',
              imageSourceLabel: 'Фотобанк Unsplash',
              primaryImageUrl: imageUrl,
              attribution: {
                sourceName: 'Unsplash',
                authorName: first?.user?.name || 'Фотограф Unsplash',
                authorUrl: isSafeHttpsUrl(rawAuthorUrl)
                  ? `${rawAuthorUrl}?utm_source=volzhsky_rassvet&utm_medium=referral`
                  : undefined,
                sourceUrl: isSafeHttpsUrl(rawSourceUrl)
                  ? `${rawSourceUrl}?utm_source=volzhsky_rassvet&utm_medium=referral`
                  : undefined,
                licenseNote: 'Изображение предоставлено через API Unsplash',
              },
            };
          }
        }
      } catch (err) {
        console.error('Unsplash search failed:', err);
      }
    }

    if (pixabayKey && (queryEn || queryRu)) {
      try {
        const query = queryEn || queryRu;
        const url = `https://pixabay.com/api/?key=${encodeURIComponent(
          pixabayKey,
        )}&q=${encodeURIComponent(query)}&image_type=photo&per_page=3&safesearch=true`;
        const resp = await fetch(url);
        if (resp.ok) {
          const data = (await resp.json()) as {
            hits?: Array<{
              webformatURL?: string;
              largeImageURL?: string;
              pageURL?: string;
              user?: string;
            }>;
          };
          const first = data.hits?.[0];
          const imageUrl = first?.webformatURL || first?.largeImageURL;
          if (isSafeHttpsUrl(imageUrl)) {
            return {
              imageSourceType: 'pixabay',
              imageSourceLabel: 'Фотобанк Pixabay',
              primaryImageUrl: imageUrl,
              attribution: {
                sourceName: 'Pixabay',
                authorName: first?.user || 'Автор Pixabay',
                sourceUrl: isSafeHttpsUrl(first?.pageURL) ? first.pageURL : undefined,
                licenseNote: 'Изображение предоставлено через API Pixabay',
              },
            };
          }
        }
      } catch (err) {
        console.error('Pixabay search failed:', err);
      }
    }

    return null;
  }

  app.get('/api/image-sources-status', (_req: Request, res: Response) => {
    res.json({
      unsplashConfigured: Boolean(process.env.UNSPLASH_ACCESS_KEY?.trim()),
      pixabayConfigured: Boolean(process.env.PIXABAY_API_KEY?.trim()),
    });
  });

  app.post('/api/recognize-item', async (req: Request, res: Response) => {
    try {
      const { description, imageBase64, mimeType } = req.body as {
        description?: string;
        imageBase64?: string;
        mimeType?: string;
      };

      const cleanDesc = typeof description === 'string' ? description.trim().slice(0, 1200) : '';
      const hasImage = typeof imageBase64 === 'string' && imageBase64.length > 0;

      if (!cleanDesc && !hasImage) {
        res.status(400).json({ error: 'Загрузите изображение или опишите объект словами.' });
        return;
      }

      const inputContent: Array<
        | { type: 'text'; text: string }
        | { type: 'image'; mime_type: string; data: string }
      > = [];

      if (hasImage) {
        const allowedImageMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
        const resolvedMime = mimeType && allowedImageMimes.has(mimeType) ? mimeType : 'image/jpeg';
        const base64Payload = imageBase64.includes(',')
          ? imageBase64.split(',')[1]
          : imageBase64;
        inputContent.push({
          type: 'image',
          mime_type: resolvedMime,
          data: base64Payload,
        });
      }

      const CATALOG_IDS = new Set([
        'kabnov_house',
        'volga_river',
        'gate_key',
        'garden_wicket',
        'thunderstorm',
        'kalinov_church',
        'merchant_interior',
        'letter_manuscript',
        'womens_wear_19c',
        'city_kalinov',
      ]);

      const textPrompt = `Определи объект по запросу пользователя и/или загруженному изображению и сопоставь его с культурой XIX века и драмой А. Н. Островского «Гроза».
Запрос пользователя: ${cleanDesc || 'не указано, ориентируйся на изображение'}.

Каталог из 10 собственных зарисовок проекта (public/images/objects/):
1. kabnov_house — Дом Кабановых (купеческий сруб, забор, ворота, тёмное царство)
2. volga_river — Река Волга (широкая река, обрыв, мостки, лодки, берег)
3. gate_key — Ключ от калитки (кованый железный ключ, замок)
4. garden_wicket — Садовая калитка (деревянная калитка, забор, сад, сирень)
5. thunderstorm — Гроза над Волгой (грозовые тучи, молния, буря)
6. kalinov_church — Церковь в Калинове (белокаменный храм, купола, колокольня)
7. merchant_interior — Купеческий интерьер (горница, самовар, икона, буфет, часы)
8. letter_manuscript — Письмо и рукопись (рукопись, гусиное перо, конверт с сургучом)
9. womens_wear_19c — Женская одежда XIX века (платье, сарафан, платок, шаль)
10. city_kalinov — Город Калинов (уездный волжский городок XIX века)

КРИТИЧЕСКИ ВАЖНЫЕ ПРАВИЛА:
1. В поле matchedObjectIds включай ТОЛЬКО те ID из 10 зарисовок, которые ДЕЙСТВИТЕЛЬНО соответствуют распознанному объекту! Если пользователь ищет объект, которого НЕТ в этой галерее из 10 зарисовок (например: маяк, пароход, фонарь, гитара, свеча, поезд, смартфон и т. п.), ОБЯЗАТЕЛЬНО оставь matchedObjectIds пустым массивом [] — никогда не подставляй случайные или неподходящие зарисовки!
2. Сформируй точный короткий поисковый запрос на английском (searchQueryEn, 2–4 слова, например "vintage brass samovar" или "old stone lighthouse") и на русском (searchQueryRu) для поиска реальной фотографии этого объекта в фотобанках.
3. Заполни description (что это за объект), historicalInfo (историческая справка об объекте и эпохе XIX века), hasGrozaConnection (true/false — есть ли реальная связь с пьесой «Гроза») и grozaConnection (честное объяснение связи с «Грозой» или указание, что прямой связи с текстом пьесы нет).
4. Различай:
   - "Прямое упоминание в тексте" — только если объект действительно есть в тексте/ремарках «Грозы» или других пьес Островского.
   - "Историко-тематическая ассоциация" — если связан с эпохой, бытом или темами.
   - "Нет прямой связи с пьесой" — если предмет далёк от мира драмы «Гроза».`;

      inputContent.push({ type: 'text', text: textPrompt });

      const fastModel = getFastModelName();
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: fastModel,
        input: inputContent,
        system_instruction:
          'Ты — научный сотрудник литературного музея и эксперт по культуре XIX века и творчеству А. Н. Островского. Отвечай строго на русском языке (кроме searchQueryEn), максимально точно и честно: не выдумывай связи с «Грозой», если её нет, и не привязывай чужие картины из галереи к неподходящим объектам.',
        generation_config: {
          thinking_level: fastModel.includes('flash-lite') ? 'minimal' : 'low',
        },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              itemName: {
                type: 'string',
                description: 'Точное название определённого объекта.',
              },
              searchQueryEn: {
                type: 'string',
                description: 'Точный короткий запрос на английском (2-4 слова) для поиска фотографии объекта.',
              },
              searchQueryRu: {
                type: 'string',
                description: 'Точный короткий запрос на русском (2-4 слова).',
              },
              description: {
                type: 'string',
                description: 'Чёткое описание распознанного объекта (2-3 предложения).',
              },
              historicalInfo: {
                type: 'string',
                description: 'Историческая и культурно-бытовая справка об объекте (2-3 предложения).',
              },
              hasGrozaConnection: {
                type: 'boolean',
                description: 'True, если объект связан с пьесой «Гроза» прямо или тематически; иначе false.',
              },
              grozaConnection: {
                type: 'string',
                description: 'Подробное описание связи с пьесой «Гроза» (или честное пояснение её отсутствия).',
              },
              relationType: {
                type: 'string',
                description:
                  'Одно из значений: "Прямое упоминание в тексте", "Историко-тематическая ассоциация" или "Нет прямой связи с пьесой".',
              },
              matchedObjectIds: {
                type: 'array',
                items: { type: 'string' },
                description:
                  'Строго подходящие ID из 10 зарисовок каталога. Пустой массив [], если объект отсутствует в галерее.',
              },
              matchReasoning: {
                type: 'string',
                description: 'Краткое пояснение подбора зарисовок (или почему их нет в галерее).',
              },
              visualSigns: {
                type: 'array',
                items: { type: 'string' },
                description: 'От 2 до 4 визуальных признаков объекта.',
              },
              plays: {
                type: 'array',
                items: { type: 'string' },
                description: 'Связанные пьесы Островского (пустой массив, если связи нет).',
              },
              characterConnection: {
                type: 'string',
                description: 'Связь с героями «Грозы» или указание, что герои с этим объектом не связаны.',
              },
              textualEvidence: {
                type: 'string',
                description: 'Цитата/отсылка к пьесе или пояснение характера связи.',
              },
              symbolism: {
                type: 'string',
                description: 'Символическое значение в «Грозе» или в культурном контексте эпохи.',
              },
            },
            required: [
              'itemName',
              'searchQueryEn',
              'searchQueryRu',
              'description',
              'historicalInfo',
              'hasGrozaConnection',
              'grozaConnection',
              'relationType',
              'matchedObjectIds',
              'matchReasoning',
              'visualSigns',
              'plays',
              'characterConnection',
              'textualEvidence',
              'symbolism',
            ],
          },
        },
      });

      const rawJson = (interaction.output_text ?? '')
        .trim()
        .replace(/^```json\s*/i, '')
        .replace(/```\s*$/, '');
      if (!rawJson) {
        res.status(502).json({ error: 'ИИ не вернул структурированный анализ объекта.' });
        return;
      }

      const parsed = JSON.parse(rawJson) as {
        itemName: string;
        searchQueryEn?: string;
        searchQueryRu?: string;
        description?: string;
        historicalInfo?: string;
        hasGrozaConnection?: boolean;
        grozaConnection?: string;
        relationType: string;
        matchedObjectIds?: string[];
        matchReasoning?: string;
        visualSigns?: string[];
        plays?: string[];
        characterConnection?: string;
        textualEvidence?: string;
        symbolism?: string;
      };

      const sanitizedObjectIds = Array.isArray(parsed.matchedObjectIds)
        ? parsed.matchedObjectIds.filter((id) => typeof id === 'string' && CATALOG_IDS.has(id))
        : [];

      const objectsDir = path.resolve(process.cwd(), 'public', 'images', 'objects');
      const existingGalleryIds = sanitizedObjectIds.filter((id) =>
        fs.existsSync(path.resolve(objectsDir, `${id}.jpg`)),
      );

      let imageSourceType: 'gallery' | 'unsplash' | 'pixabay' | 'none' = 'none';
      let imageSourceLabel = 'Изображение не найдено';
      let primaryImageUrl: string | null = null;
      let attribution: ImageAttribution | null = null;
      let canOfferGeneration = false;
      let imageSearchReason = '';

      // Source 1: Own gallery public/images/objects/
      if (existingGalleryIds.length > 0) {
        imageSourceType = 'gallery';
        imageSourceLabel = 'Собственная галерея «Волжский рассвет» (public/images/objects/)';
        primaryImageUrl = `/images/objects/${existingGalleryIds[0]}.jpg`;
      } else {
        // Source 2: Connected external Image Search API (Unsplash or Pixabay)
        const externalMatch = await searchExternalImage(
          (parsed.searchQueryEn || '').trim(),
          (parsed.searchQueryRu || parsed.itemName || '').trim(),
        );

        if (externalMatch) {
          imageSourceType = externalMatch.imageSourceType;
          imageSourceLabel = externalMatch.imageSourceLabel;
          primaryImageUrl = externalMatch.primaryImageUrl;
          attribution = externalMatch.attribution;
        } else {
          // Source 3: Offer AI illustration generation when first 2 sources return nothing
          imageSourceType = 'none';
          canOfferGeneration = true;
          const anyApiConfigured = Boolean(
            process.env.UNSPLASH_ACCESS_KEY?.trim() || process.env.PIXABAY_API_KEY?.trim(),
          );
          imageSourceLabel = 'Изображение отсутствует в галерее и фотобанке';
          imageSearchReason = anyApiConfigured
            ? 'В собственной галерее «Грозы» этого объекта нет, а подключённый фотобанк не вернул подходящей фотографии. Вы можете создать ИИ-иллюстрацию объекта.'
            : 'В собственной галерее «Грозы» этого объекта нет, а ключи фотобанков (UNSPLASH_ACCESS_KEY / PIXABAY_API_KEY) не настроены на сервере. Вы можете предложить системе создать ИИ-иллюстрацию.';
        }
      }

      const normalizedRelation =
        parsed.relationType === 'Прямое упоминание в тексте'
          ? 'Прямое упоминание в тексте'
          : parsed.relationType === 'Нет прямой связи с пьесой'
            ? 'Нет прямой связи с пьесой'
            : 'Историко-тематическая ассоциация';

      res.json({
        itemName: parsed.itemName,
        searchQueryEn: parsed.searchQueryEn || '',
        searchQueryRu: parsed.searchQueryRu || parsed.itemName,
        description: parsed.description || '',
        historicalInfo: parsed.historicalInfo || '',
        hasGrozaConnection: Boolean(parsed.hasGrozaConnection),
        grozaConnection: parsed.grozaConnection || '',
        relationType: normalizedRelation,
        matchedObjectIds: existingGalleryIds,
        matchReasoning: parsed.matchReasoning || '',
        visualSigns: Array.isArray(parsed.visualSigns) ? parsed.visualSigns : [],
        plays: Array.isArray(parsed.plays) ? parsed.plays : [],
        characterConnection: parsed.characterConnection || '',
        textualEvidence: parsed.textualEvidence || '',
        symbolism: parsed.symbolism || '',
        imageSourceType,
        imageSourceLabel,
        primaryImageUrl,
        attribution,
        canOfferGeneration,
        imageSearchReason,
      });
    } catch (error) {
      console.error('Recognize item error:', error);
      const message =
        error instanceof Error ? error.message : 'Ошибка при анализе объекта.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/generate-object-illustration', async (req: Request, res: Response) => {
    try {
      const { itemName, description, aspectRatio } = req.body as {
        itemName?: string;
        description?: string;
        aspectRatio?: string;
      };

      const cleanName = typeof itemName === 'string' ? itemName.trim().slice(0, 200) : '';
      const cleanDesc = typeof description === 'string' ? description.trim().slice(0, 600) : '';
      const allowedRatios = new Set(['16:9', '4:3', '3:4']);
      const resolvedRatio = aspectRatio && allowedRatios.has(aspectRatio) ? aspectRatio : '16:9';

      if (!cleanName) {
        res.status(400).json({ error: 'Не указано название объекта для генерации иллюстрации.' });
        return;
      }

      const prompt = `19th-century Russian museum watercolor and ink line illustration on warm archival parchment paper of: ${cleanName}. ${
        cleanDesc ? `Context: ${cleanDesc}.` : ''
      } Delicate literary book illustration style, muted historical colors, clean composition, no text or labels.`;

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: {
          parts: [{ text: prompt }],
        },
        config: {
          imageConfig: {
            aspectRatio: resolvedRatio,
          },
        },
      });

      let imageDataUrl: string | null = null;
      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.thought) continue;
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType ?? 'image/png';
          imageDataUrl = `data:${mime};base64,${part.inlineData.data}`;
          break;
        }
      }

      if (!imageDataUrl) {
        res.status(502).json({
          error: 'Не удалось получить изображение от модели генерации.',
        });
        return;
      }

      res.json({
        imageDataUrl,
        imageSourceType: 'ai_generated',
        imageSourceLabel: 'ИИ-иллюстрация (создана моделью генерации; не является исторической фотографией)',
      });
    } catch (error) {
      console.error('Object illustration generation error:', error);
      const rawMessage = error instanceof Error ? error.message : 'Ошибка генерации иллюстрации.';
      const isQuotaOrBilling =
        /RESOURCE_EXHAUSTED|PERMISSION_DENIED|429|403|billing|paid|quota/i.test(rawMessage);

      res.status(isQuotaOrBilling ? 402 : 500).json({
        requiresPaidKey: isQuotaOrBilling,
        error: isQuotaOrBilling
          ? 'Генерация ИИ-иллюстраций требует платного API-ключа Gemini (укажите ключ с биллингом в Settings > Secrets).'
          : rawMessage,
      });
    }
  });



  // 6. Personal Diary ("Личный дневник") AI Assistant & Book Sharing APIs
  const DIARY_DATA_DIR = path.resolve(process.cwd(), 'data');
  const DIARY_SHARES_PATH = path.resolve(DIARY_DATA_DIR, 'diary_shares.json');

  function ensureDiaryStore(): void {
    if (!fs.existsSync(DIARY_DATA_DIR)) {
      fs.mkdirSync(DIARY_DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DIARY_SHARES_PATH)) {
      fs.writeFileSync(DIARY_SHARES_PATH, JSON.stringify({}, null, 2), 'utf-8');
    }
  }

  function isSafeDiaryImageUrl(raw: unknown): raw is string {
    if (typeof raw !== 'string') return false;
    const trimmed = raw.trim();
    if (!trimmed) return false;
    if (
      (trimmed.startsWith('/images/') ||
        trimmed.startsWith('/src/assets/images/') ||
        trimmed.startsWith('/assets/')) &&
      !trimmed.includes('..')
    ) {
      return true;
    }
    if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
      return trimmed.length <= 3_000_000;
    }
    return false;
  }

  const DIARY_ASSIST_PROMPTS: Record<string, string> = {
    plot: 'Предложи 2–3 яркие идеи сюжетной линии в мире драмы «Гроза» с сохранением атмосферы Калинова и характеров героев Островского. Не пиши готовую книгу за автора — дай завязки и развилки для выбора.',
    title: 'Предложи 4–5 поэтичных литературных названий для книги в духе русской прозы XIX века, опираясь на выбранный замысел и героев.',
    opening: 'Предложи 2 коротких варианта выразительного зачина (по 2–4 предложения) для первой страницы, чтобы ученик мог выбрать тон повествования и продолжить сам.',
    continue: 'Помоги развить уже написанный фрагмент: подскажи 2–3 возможных дальнейших шага действия или художественные детали эпохи, чтобы ученик сам дописал сцену.',
    dialogue: 'Напиши короткий образец живого диалога (4–6 реплик) между выбранными героями в речевой манере середины XIX века и пьесы «Гроза».',
    character: 'Помоги описать внешность, характер и внутреннее состояние выбранных героев: дай точные детали эпохи и характеров по Островскому без подмены канона.',
    twist: 'Предложи 2 неожиданных, но правдоподобных для мира Калинова XIX века сюжетных поворота (тайна, встреча, письмо, поступок второстепенного героя).',
    ending: 'Предложи 2–3 направления для достойного финала истории (от лирического до драматического), оставив окончательный выбор и формулировку за учеником.',
    grammar: 'Аккуратно проверь приведённый текст страницы: перечисли найденные орфографические, пунктуационные и речевые недочёты и покажи исправленный вариант с бережным сохранением авторского стиля.',
    style: 'Помоги улучшить выразительность текста: предложи более точные эпитеты, сравнения и интонации XIX века, сохранив авторскую мысль ученика.',
    custom: 'Ответь на творческий вопрос ученика по его книге, опираясь на мир пьесы «Гроза» А. Н. Островского.',
  };

  app.post('/api/diary/ai-assist', async (req: Request, res: Response) => {
    try {
      const {
        action,
        bookTitle,
        plotIdea,
        characters,
        setting,
        chapterTitle,
        currentText,
        customQuestion,
      } = req.body as {
        action?: string;
        bookTitle?: string;
        plotIdea?: string;
        characters?: string[];
        setting?: string;
        chapterTitle?: string;
        currentText?: string;
        customQuestion?: string;
      };

      const actionKey = typeof action === 'string' && action in DIARY_ASSIST_PROMPTS ? action : 'custom';
      const safeTitle = typeof bookTitle === 'string' ? bookTitle.trim().slice(0, 160) : '';
      const safePlot = typeof plotIdea === 'string' ? plotIdea.trim().slice(0, 200) : '';
      const safeChars = Array.isArray(characters)
        ? characters.filter((c) => typeof c === 'string').slice(0, 10).join(', ')
        : '';
      const safeSetting = typeof setting === 'string' ? setting.trim().slice(0, 160) : '';
      const safeChapter = typeof chapterTitle === 'string' ? chapterTitle.trim().slice(0, 160) : '';
      const safeText = typeof currentText === 'string' ? currentText.trim().slice(0, 4000) : '';
      const safeCustom = typeof customQuestion === 'string' ? customQuestion.trim().slice(0, 600) : '';

      if ((actionKey === 'grammar' || actionKey === 'style') && !safeText) {
        res.status(400).json({
          error: 'Напишите хотя бы несколько предложений на текущей странице, чтобы ИИ смог проверить или улучшить текст.',
        });
        return;
      }

      const userPrompt = `Ученик работает над собственной интерактивной книгой по мотивам пьесы А. Н. Островского «Гроза» (1859).
Параметры книги:
- Название: «${safeTitle || 'Без названия'}»
- Замысел/сюжет: ${safePlot || 'не выбран'}
- Персонажи: ${safeChars || 'не указаны'}
- Место действия: ${safeSetting || 'город Калинов'}
- Текущая глава: «${safeChapter || 'Глава I'}»
- Текст текущей страницы:
${safeText ? `«${safeText}»` : '(страница пока пустая)'}
${safeCustom ? `\nДополнительный вопрос ученика: «${safeCustom}»` : ''}

Задача помощника:
${DIARY_ASSIST_PROMPTS[actionKey]}`;

      const fastModel = getFastModelName();
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: fastModel,
        input: userPrompt,
        system_instruction: `Ты — мудрый литературный наставник и редактор при музее А. Н. Островского.
Правила работы:
1. Помогай ученику развивать собственную фантазию, предлагай варианты, идеи, образные детали или редакторские правки, но НИКОГДА не пиши всю книгу целиком за ученика.
2. Учитывай характеры героев, быт уездного Калинова и исторический контекст середины XIX века.
3. Если вы обсуждаете альтернативный финал или новую сюжетную линию, обязательно мягко отмечай, что это авторский замысел ученика, а не оригинальный текст Островского.
4. Пиши на красивом, понятном русском языке, кратко и структурированно (до 1400 знаков), без канцелярита и разметки markdown-решётками.`,
        generation_config: {
          thinking_level: fastModel.includes('flash-lite') ? 'minimal' : 'low',
        },
        store: false,
      });

      const suggestion = interaction.output_text?.trim();
      if (!suggestion) {
        res.status(502).json({ error: 'ИИ не смог подготовить подсказку. Попробуйте ещё раз.' });
        return;
      }

      res.json({ suggestion });
    } catch (error) {
      console.error('Diary AI assist error:', error);
      const message =
        error instanceof Error ? error.message : 'Ошибка при обращении к помощнику ИИ.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/diary/share', (req: Request, res: Response) => {
    try {
      const body = req.body as {
        title?: unknown;
        author?: unknown;
        annotation?: unknown;
        coverUrl?: unknown;
        plotIdea?: unknown;
        characters?: unknown;
        setting?: unknown;
        status?: unknown;
        createdAt?: unknown;
        pages?: unknown;
      };

      const title = typeof body.title === 'string' ? body.title.trim().slice(0, 160) : '';
      const author = typeof body.author === 'string' ? body.author.trim().slice(0, 120) : '';
      if (!title) {
        res.status(400).json({ error: 'Укажите название книги перед публикацией.' });
        return;
      }

      const rawPages = Array.isArray(body.pages) ? body.pages.slice(0, 50) : [];
      if (rawPages.length === 0) {
        res.status(400).json({ error: 'В книге должна быть хотя бы одна страница.' });
        return;
      }

      const allowedLayouts = new Set(['image-top', 'image-left', 'image-right', 'text-only']);
      const allowedSizes = new Set(['small', 'medium', 'large']);

      const sanitizedPages = rawPages.map((p, idx) => {
        const pageObj = (p && typeof p === 'object' ? p : {}) as Record<string, unknown>;
        const imageUrl = isSafeDiaryImageUrl(pageObj.imageUrl) ? pageObj.imageUrl : undefined;
        return {
          id: `shared-page-${idx + 1}`,
          chapterTitle:
            typeof pageObj.chapterTitle === 'string'
              ? pageObj.chapterTitle.trim().slice(0, 160)
              : `Глава ${idx + 1}`,
          text: typeof pageObj.text === 'string' ? pageObj.text.slice(0, 12000) : '',
          imageUrl,
          imageCaption:
            typeof pageObj.imageCaption === 'string'
              ? pageObj.imageCaption.trim().slice(0, 180)
              : undefined,
          imageSize:
            typeof pageObj.imageSize === 'string' && allowedSizes.has(pageObj.imageSize)
              ? pageObj.imageSize
              : 'medium',
          layout:
            typeof pageObj.layout === 'string' && allowedLayouts.has(pageObj.layout)
              ? pageObj.layout
              : 'image-top',
        };
      });

      const shareId = crypto.randomBytes(6).toString('hex');
      const nowStr = new Date().toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });

      const sharedBook = {
        id: `shared-${shareId}`,
        shareId,
        title,
        author: author || 'Юный автор',
        annotation:
          typeof body.annotation === 'string' ? body.annotation.trim().slice(0, 800) : '',
        coverUrl: isSafeDiaryImageUrl(body.coverUrl)
          ? body.coverUrl
          : '/src/assets/images/watercolor_diary_cover_volga_1797109643483.jpg',
        plotIdea: typeof body.plotIdea === 'string' ? body.plotIdea.trim().slice(0, 200) : '',
        characters: Array.isArray(body.characters)
          ? body.characters.filter((c): c is string => typeof c === 'string').slice(0, 12)
          : [],
        setting: typeof body.setting === 'string' ? body.setting.trim().slice(0, 160) : '',
        status: body.status === 'completed' ? 'completed' : 'draft',
        createdAt: typeof body.createdAt === 'string' ? body.createdAt.slice(0, 20) : nowStr,
        updatedAt: nowStr,
        pages: sanitizedPages,
      };

      ensureDiaryStore();
      let store: Record<string, typeof sharedBook> = {};
      try {
        const raw = fs.readFileSync(DIARY_SHARES_PATH, 'utf-8');
        const parsed = JSON.parse(raw) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          store = parsed as Record<string, typeof sharedBook>;
        }
      } catch {
        store = {};
      }

      store[shareId] = sharedBook;
      fs.writeFileSync(DIARY_SHARES_PATH, JSON.stringify(store, null, 2), 'utf-8');

      res.json({
        shareId,
        sharePath: `?diaryShare=${shareId}`,
      });
    } catch (error) {
      console.error('Diary share error:', error);
      res.status(500).json({ error: 'Не удалось сохранить ссылку на книгу.' });
    }
  });

  app.get('/api/diary/share/:shareId', (req: Request, res: Response) => {
    const shareId = req.params.shareId;
    if (!shareId || !/^[a-f0-9]{12}$/.test(shareId)) {
      res.status(400).json({ error: 'Некорректный идентификатор ссылки.' });
      return;
    }

    ensureDiaryStore();
    try {
      const raw = fs.readFileSync(DIARY_SHARES_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const book = parsed && typeof parsed === 'object' ? parsed[shareId] : null;
      if (!book) {
        res.status(404).json({ error: 'Опубликованная книга не найдена.' });
        return;
      }
      res.json({ book });
    } catch {
      res.status(500).json({ error: 'Не удалось загрузить книгу по ссылке.' });
    }
  });

  // Vite integration (dev) or static dist serving (prod)
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Волжский рассвет запущен на http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
