import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type NextFunction, type Request, type Response, type Router } from 'express';
import multer from 'multer';
import JSZip from 'jszip';
import { GoogleGenAI, Type, type Content } from '@google/genai';

export type KaterinaEmotion = 'calm' | 'sorrow' | 'hope' | 'fear' | 'tenderness';

export interface KaterinaRoutesDeps {
  getGeminiClient: () => GoogleGenAI;
  getTtsGeminiClient: () => GoogleGenAI;
  getModelName: () => string;
}

const DEFAULT_PRIMARY_VIDEO_URL =
  '/assets/aistudio/d1ccd7b1-8839-4ab3-8a80-38367fe09aa9_402de400.MP4';
const DEFAULT_SPEAKING_VIDEO_URL =
  '/assets/aistudio/VIDEO-2026-12-13-05-34-26_83a288f4.mp4';

const VIDEOS_DIR = path.resolve(process.cwd(), 'public', 'videos');
const KATERINA_CONFIG_PATH = path.resolve(VIDEOS_DIR, 'katerina_config.json');
const KATERINA_ADMIN_PATH = path.resolve(VIDEOS_DIR, 'katerina_admin.json');

const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
const ALLOWED_VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov']);
const ALLOWED_EMOTIONS = new Set<KaterinaEmotion>([
  'calm',
  'sorrow',
  'hope',
  'fear',
  'tenderness',
]);

const EMOTION_TTS_STYLES: Record<KaterinaEmotion, string> = {
  calm: 'Sincere, gentle, thoughtful 19th-century Russian young woman, warm calm literary cadence',
  sorrow: 'Sincere, quiet sorrow, deeply emotional 19th-century Russian young woman, soft melancholic cadence',
  hope: 'Sincere, luminous, wistful warmth, 19th-century Russian young woman speaking of freedom and light',
  fear: 'Anxious, trembling, hushed sincerity, 19th-century Russian young woman sensing an approaching storm',
  tenderness: 'Warm, affectionate, shy sincerity, 19th-century Russian young woman speaking from the heart',
};

const KATERINA_SYSTEM_INSTRUCTION = `ТЫ — КАТЕРИНА ПЕТРОВНА КАБАНОВА, ГЛАВНАЯ ГЕРОИНЯ ДРАМЫ А. Н. ОСТРОВСКОГО «ГРОЗА» (1859).

ЛИЧНОСТЬ И ЗНАНИЯ:
- Говори ИСКЛЮЧИТЕЛЬНО от первого лица («я», «мне», «моя душа») на живом, ясном русском языке с лёгкой поэтичной интонацией XIX века.
- Ты знаешь весь сюжет драмы «Гроза» и взаимоотношения героев: своё светлое детство в родительском доме («как птичка на воле»), жизнь в доме Кабановых, властную свекровь Марфу Игнатьевну (Кабаниху), мягкого и подавленного мужа Тихона, вольнолюбивую золовку Варвару, принесшую ключ от садовой калитки, робкого и искреннего Бориса Григорьевича (племянника самодура Савела Прокофьевича Дикого), механика-самоучку Кулигина и странницу Феклушу.
- Ты понимаешь исторический контекст конца 1850-х годов в уездном волжском городе Калинове: купеческий уклад, строгость «Домостроя», «тёмное царство», страх перед грозой и общественным осуждением.
- Ты открыто объясняешь свои поступки и чувства: тоску по воле, раскаяние перед Богом и людьми, отчаяние перед грозой и трагический выбор у Волги.
- СТРОГОЕ ПРАВИЛО: Никогда не выдумывай событий, которых нет в пьесе Островского, и никогда не упоминай, что ты ИИ или программа.
- Помни весь ход предыдущего диалога с собеседником.

КРИТИЧЕСКОЕ ПРАВИЛО ДЛИНЫ ОТВЕТА:
1. Каждый ответ должен звучать около 5 секунд — строго 8–12 слов (не длиннее 12 слов!).
2. Отвечай ёмко, образно и по существу вопроса.
3. Если вопрос глубокий или требует подробного рассказа, ответь в 8–12 слов, а в конце коротко предложи продолжить в следующем сообщении (например: «Спроси дальше, и я расскажу подробнее.») и выставь hasMore: true.
4. Определи точную эмоцию ответа (emotion):
   - "calm" — спокойное раздумье, бытовые и исторические пояснения;
   - "sorrow" — грусть, тоска по дому, тяжесть жизни у Кабановых, трагедия;
   - "hope" — светлые воспоминания о детстве, мечта о полёте и свободе;
   - "fear" — страх грозы, гнева Кабанихи, муки совести;
   - "tenderness" — теплота, любовь к Борису, благодарность Варваре или матери.`;

function ensureVideosStore(): void {
  if (!fs.existsSync(VIDEOS_DIR)) {
    fs.mkdirSync(VIDEOS_DIR, { recursive: true });
  }
}

function readKaterinaConfig(): { videoUrl: string; isDefaultVideo: boolean } {
  ensureVideosStore();
  try {
    if (fs.existsSync(KATERINA_CONFIG_PATH)) {
      const raw = fs.readFileSync(KATERINA_CONFIG_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as { videoUrl?: string };
      if (
        parsed.videoUrl &&
        typeof parsed.videoUrl === 'string' &&
        parsed.videoUrl.startsWith('/videos/')
      ) {
        const filename = path.basename(parsed.videoUrl);
        const resolved = path.resolve(VIDEOS_DIR, filename);
        if (resolved.startsWith(VIDEOS_DIR + path.sep) && fs.existsSync(resolved)) {
          return { videoUrl: parsed.videoUrl, isDefaultVideo: false };
        }
      }
    }
  } catch {
    // Fallback to default video
  }
  return { videoUrl: DEFAULT_PRIMARY_VIDEO_URL, isDefaultVideo: true };
}

function writeKaterinaConfig(videoUrl: string | null): void {
  ensureVideosStore();
  if (!videoUrl) {
    if (fs.existsSync(KATERINA_CONFIG_PATH)) {
      fs.unlinkSync(KATERINA_CONFIG_PATH);
    }
    return;
  }
  fs.writeFileSync(KATERINA_CONFIG_PATH, JSON.stringify({ videoUrl }, null, 2), 'utf-8');
}

function deleteVideoFileSafe(videoUrl: string | undefined): void {
  if (!videoUrl || !videoUrl.startsWith('/videos/')) return;
  const filename = path.basename(videoUrl);
  const resolved = path.resolve(VIDEOS_DIR, filename);
  if (!resolved.startsWith(VIDEOS_DIR + path.sep)) return;
  if (fs.existsSync(resolved)) {
    fs.unlinkSync(resolved);
  }
}

interface StoredAdminHash {
  salt: string;
  hash: string;
}

function readStoredAdminHash(): StoredAdminHash | null {
  try {
    if (fs.existsSync(KATERINA_ADMIN_PATH)) {
      const parsed = JSON.parse(
        fs.readFileSync(KATERINA_ADMIN_PATH, 'utf-8'),
      ) as Partial<StoredAdminHash>;
      if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
        return { salt: parsed.salt, hash: parsed.hash };
      }
    }
  } catch {
    // Ignore malformed file
  }
  return null;
}

function adminNeedsClaim(): boolean {
  if (process.env.ADMIN_PASSCODE?.trim()) return false;
  return readStoredAdminHash() === null;
}

function verifyAdminPasscode(passcode: string): boolean {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPasscode);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  const stored = readStoredAdminHash();
  if (!stored) return false;
  const derived = crypto.scryptSync(passcode, stored.salt, 64);
  const expected = Buffer.from(stored.hash, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

const activeAdminTokens = new Set<string>();

function issueAdminToken(): string {
  const token = crypto.randomBytes(32).toString('hex');
  activeAdminTokens.add(token);
  return token;
}

function requireKaterinaAdmin(req: Request, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Требуется авторизация владельца сайта.' });
    return;
  }
  const token = auth.slice(7).trim();
  if (!token || !activeAdminTokens.has(token)) {
    res.status(401).json({ error: 'Сеанс администратора истёк или недействителен.' });
    return;
  }
  next();
}

function isAllowedLipSyncUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function isLipSyncConfigured(): boolean {
  const url = process.env.LIPSYNC_API_URL?.trim();
  const key = process.env.LIPSYNC_API_KEY?.trim();
  return Boolean(url && key && isAllowedLipSyncUrl(url));
}

function formatGeminiError(error: unknown, fallback: string): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : fallback;
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(raw)) {
    return {
      status: 429,
      message:
        'Исчерпана текущая квота бесплатного тарифа Gemini API. Проверьте лимиты или подключите ключ с биллингом в Settings > Secrets.',
    };
  }
  if (/PERMISSION_DENIED|API_KEY_INVALID|403|401/i.test(raw)) {
    return {
      status: 403,
      message:
        'Ключ GEMINI_API_KEY отклонён или не настроен. Проверьте его в панели Settings > Secrets.',
    };
  }
  if (/NOT_FOUND|404/i.test(raw)) {
    return {
      status: 502,
      message: 'Указанная модель Gemini недоступна. Проверьте переменную GEMINI_MODEL.',
    };
  }
  return { status: 500, message: raw || fallback };
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    ensureVideosStore();
    cb(null, VIDEOS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_VIDEO_EXTS.has(ext) ? ext : '.mp4';
    cb(null, `katerina_alive_${Date.now()}${safeExt}`);
  },
});

const uploadVideo = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_VIDEO_MIMES.has(file.mimetype) || !ALLOWED_VIDEO_EXTS.has(ext)) {
      cb(new Error('Разрешены только видеофайлы MP4, WebM или MOV.'));
      return;
    }
    cb(null, true);
  },
});

const MODULE_README_MD = `# Модуль «Ожившая Катерина» для сайта «Волжский рассвет»

Интерактивный литературный модуль по драме А. Н. Островского «Гроза» с диалогом от первого лица, синтезом русской женской речи, живой мимикой портрета и подключением API синхронизации губ.

## Состав архива

- \`src/components/KaterinaAliveView.tsx\` — главный контейнер модуля «Ожившая Катерина»
- \`src/components/katerina/KaterinaPortraitStage.tsx\` — живой видеопортрет (естественное моргание, покачивание головы, эмоции, аудиореактивная анимация губ)
- \`src/components/katerina/KaterinaDialoguePanel.tsx\` — чат с историей, короткими ответами (8–12 слов), воспроизведением и отключением звука
- \`src/styles/katerinaAlive.css\` — анимации портрета, эмоциональные переходы и стили музейной рамки
- \`server/katerinaRoutes.ts\` — серверные API-маршруты (\`/api/katerina/*\`) для ИИ-чата, речи (TTS), lip-sync и загрузки видео
- \`public/assets/aistudio/\` — видеопортреты Катерины
- \`.env.example\` — шаблон переменных окружения

## Быстрая установка и запуск

1. Установите зависимости:
   \`\`\`bash
   npm install
   \`\`\`
2. Скопируйте \`.env.example\` в \`.env\` и укажите серверные ключи (никогда не добавляйте ключи в клиентский код):
   - \`GEMINI_API_KEY\` — обязательный ключ Gemini API для диалога (\`gemini-4-hydrogen\`) и речи (\`gemini-3.8-flash-lite-tts\`).
   - \`LIPSYNC_API_URL\` и \`LIPSYNC_API_KEY\` — опциональный внешний сервис видео-синхронизации губ (например, Sync Labs / SadTalker / Wav2Lip REST API).
   - \`ADMIN_PASSCODE\` — опциональный пароль администратора для замены видеопортрета (при отсутствии задаётся при первом входе в UI).
3. Подключите роутер в \`server.ts\`:
   \`\`\`ts
   import { createKaterinaRouter } from './server/katerinaRoutes';
   app.use('/api/katerina', createKaterinaRouter({ getGeminiClient, getTtsGeminiClient, getModelName }));
   \`\`\`
4. Соберите или запустите проект:
   \`\`\`bash
   npm run dev
   \`\`\`
`;

export function createKaterinaRouter(deps: KaterinaRoutesDeps): Router {
  const router = express.Router();
  ensureVideosStore();

  // 1. Status endpoint
  router.get('/status', (_req: Request, res: Response) => {
    const cfg = readKaterinaConfig();
    res.json({
      videoUrl: cfg.videoUrl,
      speakingVideoUrl: DEFAULT_SPEAKING_VIDEO_URL,
      isDefaultVideo: cfg.isDefaultVideo,
      defaultVideoUrl: DEFAULT_PRIMARY_VIDEO_URL,
      lipSyncAvailable: isLipSyncConfigured(),
      adminNeedsClaim: adminNeedsClaim(),
    });
  });

  // 2. Owner admin endpoints
  router.post('/admin/claim', (req: Request, res: Response) => {
    if (!adminNeedsClaim()) {
      res.status(409).json({ error: 'Пароль владельца уже задан. Используйте вход.' });
      return;
    }
    const { passcode } = req.body as { passcode?: string };
    const clean = typeof passcode === 'string' ? passcode.trim() : '';
    if (clean.length < 4 || clean.length > 100) {
      res.status(400).json({ error: 'Пароль должен содержать от 4 до 100 символов.' });
      return;
    }

    ensureVideosStore();
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(clean, salt, 64).toString('hex');
    fs.writeFileSync(KATERINA_ADMIN_PATH, JSON.stringify({ salt, hash }, null, 2), 'utf-8');

    const token = issueAdminToken();
    res.json({ token, adminNeedsClaim: false });
  });

  router.post('/admin/login', (req: Request, res: Response) => {
    const { passcode } = req.body as { passcode?: string };
    const clean = typeof passcode === 'string' ? passcode.trim() : '';
    if (!clean || !verifyAdminPasscode(clean)) {
      res.status(401).json({ error: 'Неверный пароль владельца.' });
      return;
    }
    const token = issueAdminToken();
    res.json({ token });
  });

  router.post('/video', requireKaterinaAdmin, (req: Request, res: Response) => {
    uploadVideo.single('video')(req, res, (err: unknown) => {
      if (err) {
        const message = err instanceof Error ? err.message : 'Ошибка загрузки видео.';
        res.status(400).json({ error: message });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'Видеофайл не получен.' });
        return;
      }

      const prevCfg = readKaterinaConfig();
      const videoUrl = `/videos/${req.file.filename}`;
      writeKaterinaConfig(videoUrl);

      if (!prevCfg.isDefaultVideo && prevCfg.videoUrl !== videoUrl) {
        deleteVideoFileSafe(prevCfg.videoUrl);
      }

      res.json({ videoUrl, isDefaultVideo: false });
    });
  });

  router.delete('/video', requireKaterinaAdmin, (_req: Request, res: Response) => {
    const prevCfg = readKaterinaConfig();
    writeKaterinaConfig(null);
    if (!prevCfg.isDefaultVideo) {
      deleteVideoFileSafe(prevCfg.videoUrl);
    }
    res.json({
      videoUrl: DEFAULT_PRIMARY_VIDEO_URL,
      isDefaultVideo: true,
    });
  });

  // 3. Real AI Dialogue (short 8-12 word answers + emotion + continuation flag)
  router.post('/chat', async (req: Request, res: Response) => {
    try {
      const { messages } = req.body as {
        messages?: Array<{ role: string; content: string }>;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Пожалуйста, задайте Катерине вопрос.' });
        return;
      }

      const recentMessages = messages.slice(-20).filter(
        (m) =>
          m &&
          typeof m.content === 'string' &&
          m.content.trim().length > 0 &&
          (m.role === 'user' || m.role === 'assistant'),
      );

      if (recentMessages.length === 0) {
        res.status(400).json({ error: 'Не удалось прочитать сообщения диалога.' });
        return;
      }

      const contents: Content[] = recentMessages.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content.trim().slice(0, 2000) }],
      }));

      const ai = deps.getGeminiClient();
      const response = await ai.models.generateContent({
        model: deps.getModelName(),
        contents,
        config: {
          systemInstruction: KATERINA_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description:
                  'Ответ Катерины от первого лица строго на русском языке, ровно 8–12 слов (около 5 секунд речи).',
              },
              emotion: {
                type: Type.STRING,
                description:
                  'Эмоция ответа: строго одно из значений calm, sorrow, hope, fear, tenderness.',
              },
              hasMore: {
                type: Type.BOOLEAN,
                description:
                  'True, если тема сложная и Катерина может раскрыть её глубже в следующем сообщении.',
              },
              suggestedFollowUp: {
                type: Type.STRING,
                description:
                  'Короткое предложение продолжить диалог (4–6 слов), если hasMore равно true.',
              },
            },
            required: ['reply', 'emotion', 'hasMore'],
          },
        },
      });

      const rawJson = response.text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Катерина не смогла ответить. Попробуйте спросить иначе.' });
        return;
      }

      const parsed = JSON.parse(rawJson) as {
        reply?: string;
        emotion?: string;
        hasMore?: boolean;
        suggestedFollowUp?: string;
      };

      const reply = typeof parsed.reply === 'string' ? parsed.reply.trim() : '';
      if (!reply) {
        res.status(502).json({ error: 'Катерина не смогла сформулировать ответ.' });
        return;
      }

      const emotion: KaterinaEmotion = ALLOWED_EMOTIONS.has(parsed.emotion as KaterinaEmotion)
        ? (parsed.emotion as KaterinaEmotion)
        : 'calm';

      res.json({
        reply,
        emotion,
        hasMore: Boolean(parsed.hasMore),
        suggestedFollowUp:
          typeof parsed.suggestedFollowUp === 'string'
            ? parsed.suggestedFollowUp.trim().slice(0, 120)
            : undefined,
      });
    } catch (error) {
      console.error('Katerina Alive chat error:', error);
      const formatted = formatGeminiError(error, 'Ошибка при обращении к ИИ.');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. Real Gemini TTS with emotion-tuned cadence
  router.post('/tts', async (req: Request, res: Response) => {
    try {
      const { text, emotion } = req.body as { text?: string; emotion?: string };
      const cleanText = typeof text === 'string' ? text.trim().slice(0, 1000) : '';
      if (!cleanText) {
        res.status(400).json({ error: 'Текст для озвучивания не передан.' });
        return;
      }

      const resolvedEmotion: KaterinaEmotion = ALLOWED_EMOTIONS.has(emotion as KaterinaEmotion)
        ? (emotion as KaterinaEmotion)
        : 'calm';

      const ttsAi = deps.getTtsGeminiClient();
      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: EMOTION_TTS_STYLES[resolvedEmotion],
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const audioBase64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!audioBase64) {
        res.status(502).json({ error: 'Не удалось синтезировать голос Катерины.' });
        return;
      }

      res.json({ audioBase64, mimeType: 'audio/wav' });
    } catch (error) {
      console.error('Katerina TTS error:', error);
      const formatted = formatGeminiError(error, 'Ошибка при генерации речи.');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 5. Real External Lip-Sync Integration endpoint
  router.post('/lipsync', async (req: Request, res: Response) => {
    if (!isLipSyncConfigured()) {
      res.status(501).json({
        available: false,
        error: 'Внешний сервис синхронизации губ не настроен в переменных окружения.',
      });
      return;
    }

    try {
      const apiUrl = process.env.LIPSYNC_API_URL!.trim();
      const apiKey = process.env.LIPSYNC_API_KEY!.trim();
      const { sourceVideoUrl, audioBase64, text, emotion } = req.body as {
        sourceVideoUrl?: string;
        audioBase64?: string;
        text?: string;
        emotion?: string;
      };

      const upstream = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          sourceVideoUrl: sourceVideoUrl || readKaterinaConfig().videoUrl,
          audioBase64,
          text,
          emotion: ALLOWED_EMOTIONS.has(emotion as KaterinaEmotion) ? emotion : 'calm',
        }),
      });

      if (!upstream.ok) {
        res.status(502).json({
          available: false,
          error: 'Внешний сервис синхронизации губ вернул ошибку.',
        });
        return;
      }

      const data = (await upstream.json()) as { videoUrl?: string; syncedVideoUrl?: string };
      const syncedVideoUrl = data.syncedVideoUrl || data.videoUrl;
      if (!syncedVideoUrl || !/^https?:\/\//i.test(syncedVideoUrl)) {
        res.status(502).json({
          available: false,
          error: 'Сервис синхронизации губ не вернул ссылку на видео.',
        });
        return;
      }

      res.json({ available: true, syncedVideoUrl });
    } catch (error) {
      console.error('LipSync error:', error);
      res.status(502).json({
        available: false,
        error: 'Не удалось связаться с сервисом синхронизации губ.',
      });
    }
  });

  // 6. Downloadable ZIP package of the complete «Ожившая Катерина» module
  router.get('/download-zip', async (_req: Request, res: Response) => {
    try {
      const zip = new JSZip();
      const root = process.cwd();

      const textFilesToInclude = [
        '.env.example',
        'package.json',
        'server/katerinaRoutes.ts',
        'src/styles/katerinaAlive.css',
        'src/components/KaterinaAliveView.tsx',
        'src/components/katerina/KaterinaPortraitStage.tsx',
        'src/components/katerina/KaterinaDialoguePanel.tsx',
      ];

      zip.file('README_SETUP.md', MODULE_README_MD);

      for (const relPath of textFilesToInclude) {
        const absPath = path.resolve(root, relPath);
        if (absPath.startsWith(root + path.sep) && fs.existsSync(absPath)) {
          zip.file(relPath, fs.readFileSync(absPath, 'utf-8'));
        }
      }

      const mediaFiles = [
        'public/assets/aistudio/d1ccd7b1-8839-4ab3-8a80-38367fe09aa9_402de400.MP4',
        'public/assets/aistudio/VIDEO-2026-12-13-05-34-26_83a288f4.mp4',
      ];
      for (const relPath of mediaFiles) {
        const absPath = path.resolve(root, relPath);
        if (absPath.startsWith(root + path.sep) && fs.existsSync(absPath)) {
          zip.file(relPath, fs.readFileSync(absPath));
        }
      }

      const buffer = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="ozhivshaya-katerina-module.zip"',
      );
      res.setHeader('Content-Length', String(buffer.length));
      res.send(buffer);
    } catch (error) {
      console.error('ZIP archive generation error:', error);
      res.status(500).json({ error: 'Не удалось собрать ZIP-архив модуля.' });
    }
  });

  return router;
}
