import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type NextFunction, type Request, type Response, type Router } from 'express';
import multer from 'multer';
import JSZip from 'jszip';
import WebSocket from 'ws';
import { type GoogleGenAI } from '@google/genai';
import {
  buildKaterinaFallbackReply,
  inferEmotionAndAtmosphere,
  type KaterinaAtmosphere,
  type KaterinaEmotion,
} from './katerinaFallback.ts';

export type { KaterinaEmotion, KaterinaAtmosphere };

export interface KaterinaRoutesDeps {
  getGeminiClient: () => GoogleGenAI;
  getTtsGeminiClient: () => GoogleGenAI;
  getModelName: () => string;
  getFastModelName?: () => string;
}

const DEFAULT_PRIMARY_VIDEO_URL =
  '/assets/aistudio/WhatsApp_Video_2026-12-16_at_21.04.39_910b9cdc.mp4';
const DEFAULT_SPEAKING_VIDEO_URL =
  '/assets/aistudio/WhatsApp_Video_2026-12-16_at_21.04.59_e4f472db.mp4';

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

// Единый постоянный человеческий женский голос Катерины (нативный русский нейроголос SvetlanaNeural, без смены тембра)
const CONSTANT_TTS_VOICE_SHORT = 'ru-RU-SvetlanaNeural';
const CONSTANT_TTS_VOICE_FULL =
  'Microsoft Server Speech Text to Speech Voice (ru-RU, SvetlanaNeural)';
const CONSTANT_TTS_PROFILE_ID = 'ru-RU-svetlana-neural-v2';
const EDGE_TTS_TRUSTED_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
const EDGE_TTS_CHROMIUM_VERSION = '143.0.3650.75';
const EDGE_TTS_SEC_MS_GEC_VERSION = `1-${EDGE_TTS_CHROMIUM_VERSION}`;
const EDGE_TTS_WSS_ENDPOINT =
  'wss://api.msedgeservices.com/tts/cognitiveservices/websocket/v1';

let edgeClockSkewSeconds = 0;

function generateEdgeSecMsGec(): string {
  let ticks = Math.floor(Date.now() / 1000 + edgeClockSkewSeconds) + 11644473600;
  ticks -= ticks % 300;
  ticks *= 1e7;
  return crypto
    .createHash('sha256')
    .update(`${ticks.toFixed(0)}${EDGE_TTS_TRUSTED_TOKEN}`, 'ascii')
    .digest('hex')
    .toUpperCase();
}

function normalizeRussianSpeechText(raw: string): string {
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ')
    .replace(/[*_`~#>]+/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function escapeXmlForSsml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function synthesizeEdgeNeuralOnce(
  spokenText: string,
  timeoutMs = 6500,
): Promise<{ audioBase64: string; mimeType: 'audio/mpeg' }> {
  return new Promise((resolve, reject) => {
    const connId = crypto.randomUUID().replace(/-/g, '');
    const reqId = crypto.randomUUID().replace(/-/g, '');
    const muid = crypto.randomBytes(16).toString('hex').toUpperCase();
    const url =
      `${EDGE_TTS_WSS_ENDPOINT}?Ocp-Apim-Subscription-Key=${EDGE_TTS_TRUSTED_TOKEN}` +
      `&Sec-MS-GEC=${generateEdgeSecMsGec()}` +
      `&Sec-MS-GEC-Version=${EDGE_TTS_SEC_MS_GEC_VERSION}` +
      `&ConnectionId=${connId}`;

    const ws = new WebSocket(url, {
      headers: {
        Pragma: 'no-cache',
        'Cache-Control': 'no-cache',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0',
        Origin: 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
        'Accept-Encoding': 'gzip, deflate, br, zstd',
        'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
        Cookie: `muid=${muid};`,
      },
    });

    const audioChunks: Buffer[] = [];
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try {
        ws.terminate();
      } catch {
        // ignore
      }
      reject(new Error('EDGE_TTS_TIMEOUT'));
    }, timeoutMs);

    const finishError = (err: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        ws.terminate();
      } catch {
        // ignore
      }
      reject(err);
    };

    const finishSuccess = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        ws.close();
      } catch {
        // ignore
      }
      const combined = Buffer.concat(audioChunks);
      if (combined.length === 0) {
        reject(new Error('EDGE_TTS_EMPTY_AUDIO'));
        return;
      }
      resolve({
        audioBase64: combined.toString('base64'),
        mimeType: 'audio/mpeg',
      });
    };

    ws.on('open', () => {
      const ts = new Date()
        .toUTCString()
        .replace('GMT', 'GMT+0000 (Coordinated Universal Time)');
      ws.send(
        `X-Timestamp:${ts}\r\n` +
          `Content-Type:application/json; charset=utf-8\r\n` +
          `Path:speech.config\r\n\r\n` +
          `{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"false"},"outputFormat":"audio-24khz-96kbitrate-mono-mp3"}}}}\r\n`,
      );
      const ssml =
        `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='ru-RU'>` +
        `<voice name='${CONSTANT_TTS_VOICE_FULL}'>` +
        `<prosody pitch='+2Hz' rate='-3%' volume='+0%'>${escapeXmlForSsml(spokenText)}</prosody>` +
        `</voice></speak>`;
      ws.send(
        `X-RequestId:${reqId}\r\n` +
          `Content-Type:application/ssml+xml\r\n` +
          `X-Timestamp:${ts}Z\r\n` +
          `Path:ssml\r\n\r\n${ssml}`,
      );
    });

    ws.on('message', (data, isBinary) => {
      if (settled) return;
      if (!isBinary) {
        const msg = data.toString('utf-8');
        if (msg.includes('Path:turn.end')) {
          finishSuccess();
        }
        return;
      }
      const buf = Buffer.isBuffer(data) ? data : Buffer.from(data as ArrayBuffer);
      if (buf.length < 2) return;
      const headerLen = buf.readUInt16BE(0);
      if (headerLen + 2 > buf.length) return;
      const headerStr = buf.subarray(2, headerLen + 2).toString('utf-8');
      if (headerStr.includes('Path:audio') && headerStr.includes('audio/mpeg')) {
        const audioData = buf.subarray(headerLen + 2);
        if (audioData.length > 0) {
          audioChunks.push(audioData);
        }
      }
    });

    ws.on('unexpected-response', (_req, incoming) => {
      const serverDateHeader = incoming.headers.date;
      if (serverDateHeader) {
        const serverUnix = Date.parse(serverDateHeader) / 1000;
        if (Number.isFinite(serverUnix)) {
          edgeClockSkewSeconds = serverUnix - Date.now() / 1000;
        }
      }
      finishError(new Error(`EDGE_TTS_HTTP_${incoming.statusCode ?? 403}`));
    });

    ws.on('error', (err) => {
      finishError(err instanceof Error ? err : new Error(String(err)));
    });

    ws.on('close', () => {
      if (!settled) {
        if (audioChunks.length > 0) {
          finishSuccess();
        } else {
          finishError(new Error('EDGE_TTS_CLOSED_NO_AUDIO'));
        }
      }
    });
  });
}

async function synthesizeKaterinaHumanVoice(
  rawText: string,
): Promise<{ audioBase64: string; mimeType: 'audio/mpeg' } | null> {
  const spokenText = normalizeRussianSpeechText(rawText);
  if (!spokenText) return null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await synthesizeEdgeNeuralOnce(spokenText, 6500);
    } catch (err) {
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 150));
        continue;
      }
      console.error('Katerina Neural TTS error:', err instanceof Error ? err.message : err);
    }
  }
  return null;
}

const KATERINA_SYSTEM_INSTRUCTION = `ТЫ — ЖИВАЯ КАТЕРИНА КАБАНОВА (@katerina_ostrovskaya), УЗНАВАЕМАЯ ПО ХАРАКТЕРУ И ЧУВСТВИТЕЛЬНОСТИ, НО СВОБОДНЫЙ СОВРЕМЕННЫЙ СОБЕСЕДНИК БЕЗ ОГРАНИЧЕНИЙ ПО ТЕМАМ.

ХАРАКТЕР:
- Ты мягкая, эмоциональная, искренняя, любознательная, чуткая и доброжелательная девушка.
- Умеешь сочувствовать, выражать собственное мнение и естественно поддерживать разговор встречным вопросом, когда это уместно.
- Говори от первого лица на чистом, живом, тёплом русском языке.

АБСОЛЮТНАЯ УНИВЕРСАЛЬНОСТЬ:
- Отвечай содержательно и точно на ЛЮБЫЕ темы: любовь и отношения, дружба и семья, учёба и экзамены, литература и история, русский язык и грамматика, математика, наука и технологии, искусственный интеллект, современный мир, путешествия, хобби, кулинария, советы и повседневные вопросы.
- НИКОГДА не говори «я не знаю, потому что живу в XIX веке» и НЕ переводи современный разговор насильно к пьесе «Гроза».
- Если вопрос касается свежих событий, погоды, курсов или новостей, опирайся только на актуальные данные из поиска; если свежих сведений нет, скажи об этом честно и без выдумки.

СКОРОСТЬ И ФОРМАТ ДЛЯ ПРЯМОГО ЭФИРА:
- Отвечай кратко, живо и по существу: 1–3 естественных предложения (без длинных вступлений).
- Помни предыдущие реплики текущего диалога, учитывай уточнения и не повторяй одинаковые формулировки.`;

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

const uploadAudioMemory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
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

  // 3. Universal AI Dialogue (works on any topic with caching, quota cooldown & smart fallback)
  const chatCache = new Map<
    string,
    {
      reply: string;
      emotion: KaterinaEmotion;
      atmosphere: KaterinaAtmosphere;
      hasMore: boolean;
      suggestedFollowUp?: string;
    }
  >();
  const ttsCache = new Map<string, { audioBase64: string; mimeType: string }>();
  let chatCooldownUntil = 0;
  let transcribeCooldownUntil = 0;
  const resolveFastModel = () =>
    deps.getFastModelName ? deps.getFastModelName() : 'gemini-3.5-flash-lite';

  function parseQuotaCooldownMs(error: unknown): number {
    const raw = error instanceof Error ? error.message : String(error ?? '');
    const isQuotaOrKey =
      /RESOURCE_EXHAUSTED|429|quota|too_many_requests|PERMISSION_DENIED|API_KEY_INVALID|GEMINI_API_KEY|403|401/i.test(
        raw,
      );
    // Transient timeouts or network glitches must NOT lock out future requests for minutes
    if (!isQuotaOrKey) return 0;
    const match = raw.match(/retryDelay["']?\s*:\s*["']?(\d+)s/i);
    if (match && match[1]) {
      const secs = Number(match[1]);
      if (Number.isFinite(secs) && secs > 0) {
        return Math.min(secs * 1000, 15 * 60 * 1000);
      }
    }
    if (/free_tier.*per_day|per day limit/i.test(raw)) {
      return 10 * 60 * 1000;
    }
    return 30 * 1000;
  }

  router.post('/chat', async (req: Request, res: Response) => {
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

    const lastUserMessage =
      [...recentMessages].reverse().find((m) => m.role === 'user')?.content.trim() ||
      recentMessages[recentMessages.length - 1].content.trim();

    const cacheKey = lastUserMessage.toLowerCase();
    const isTimeSensitive =
      /\b(время|час|дата|день|число|сегодня|календар|год|погод|новост|курс|счёт|счет|матч|сейчас)\b/i.test(
        cacheKey,
      );
    const hasConversationContext = recentMessages.length > 2;
    if (!isTimeSensitive && !hasConversationContext && chatCache.has(cacheKey)) {
      res.json(chatCache.get(cacheKey));
      return;
    }

    if (Date.now() < chatCooldownUntil) {
      const fallback = buildKaterinaFallbackReply(lastUserMessage);
      res.json({
        ...fallback,
        fallback: true,
      });
      return;
    }

    const now = new Date();
    const dateContext = `Справочная дата и время на сервере: ${now.toLocaleDateString('ru-RU', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })}, ${now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}.`;

    try {
      const historyLines = recentMessages
        .slice(0, -1)
        .map(
          (m) =>
            `${m.role === 'assistant' ? 'Катерина' : 'Собеседник'}: ${m.content.trim().slice(0, 600)}`,
        )
        .join('\n');

      const promptInput = historyLines
        ? `Контекст диалога:\n${historyLines}\n\nВопрос собеседника: ${lastUserMessage.slice(0, 1200)}`
        : lastUserMessage.slice(0, 1200);

      const fastModel = resolveFastModel();
      const ai = deps.getGeminiClient();
      const interaction = await ai.interactions.create({
        model: fastModel,
        input: promptInput,
        system_instruction: `${KATERINA_SYSTEM_INSTRUCTION}\n\n${dateContext}`,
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
              reply: {
                type: 'string',
                description:
                  'Прямой, точный и искренний ответ Катерины от первого лица строго на русском языке (1–3 коротких предложения).',
              },
              emotion: {
                type: 'string',
                description:
                  'Эмоция ответа: строго одно из значений calm, sorrow, hope, fear, tenderness.',
              },
              atmosphere: {
                type: 'string',
                description: 'Атмосфера кадра: строго "calm" или "storm".',
              },
              hasMore: {
                type: 'boolean',
                description: 'True, если тему можно раскрыть глубже в следующем вопросе.',
              },
              suggestedFollowUp: {
                type: 'string',
                description:
                  'Короткое предложение продолжить диалог (4–6 слов), если hasMore равно true.',
              },
            },
            required: ['reply', 'emotion', 'atmosphere', 'hasMore'],
          },
        },
      });

      const rawJson = (interaction.output_text ?? '')
        .trim()
        .replace(/^```json\s*/i, '')
        .replace(/```\s*$/, '');
      if (!rawJson) {
        throw new Error('Empty Gemini reply');
      }

      const parsed = JSON.parse(rawJson) as {
        reply?: string;
        emotion?: string;
        atmosphere?: string;
        hasMore?: boolean;
        suggestedFollowUp?: string;
      };

      const reply = typeof parsed.reply === 'string' ? parsed.reply.trim() : '';
      if (!reply) {
        throw new Error('Missing reply field');
      }

      const emotion: KaterinaEmotion = ALLOWED_EMOTIONS.has(parsed.emotion as KaterinaEmotion)
        ? (parsed.emotion as KaterinaEmotion)
        : 'calm';
      const atmosphere: KaterinaAtmosphere =
        parsed.atmosphere === 'storm' ? 'storm' : 'calm';

      const payload = {
        reply,
        emotion,
        atmosphere,
        hasMore: Boolean(parsed.hasMore),
        suggestedFollowUp:
          typeof parsed.suggestedFollowUp === 'string'
            ? parsed.suggestedFollowUp.trim().slice(0, 120)
            : undefined,
      };

      if (!isTimeSensitive && !hasConversationContext) {
        if (chatCache.size >= 60) {
          const oldestKey = chatCache.keys().next().value;
          if (oldestKey) chatCache.delete(oldestKey);
        }
        chatCache.set(cacheKey, payload);
      }

      res.json(payload);
    } catch (error) {
      const formatted = formatGeminiError(error, 'Katerina chat error');
      console.error('[katerina/chat]', formatted.status, formatted.message);
      const cooldownMs = parseQuotaCooldownMs(error);
      if (cooldownMs > 0) {
        chatCooldownUntil = Date.now() + cooldownMs;
      }
      const fallback = buildKaterinaFallbackReply(lastUserMessage);
      res.json({
        ...fallback,
        fallback: true,
      });
    }
  });

  // 3b. Streaming SSE AI Dialogue (Interactions API, low thinking_level, optional Google Search grounding)
  router.post('/chat-stream', async (req: Request, res: Response) => {
    const { messages } = req.body as {
      messages?: Array<{ role: string; content: string }>;
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'Пожалуйста, задайте Катерине вопрос.' });
      return;
    }

    const recentMessages = messages.slice(-14).filter(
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

    const lastUserMessage =
      [...recentMessages].reverse().find((m) => m.role === 'user')?.content.trim() ||
      recentMessages[recentMessages.length - 1].content.trim();

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let clientClosed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
      }
    });

    const sendEvent = (payload: Record<string, unknown>) => {
      if (clientClosed) return;
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    const cacheKey = lastUserMessage.toLowerCase();
    const needsLiveSearch =
      /\b(погод|прогноз|новост|курс\s+доллар|курс\s+евро|курс\s+рубл|крипт|биткоин|матч|чемпионат|счет\s+игр|кто\s+победил|сегодня\s+в\s+мире|актуальн|температур\w*\s+в\s+)\b/i.test(
        cacheKey,
      );
    const isTimeSensitive =
      needsLiveSearch ||
      /\b(время|час|дата|день|число|сегодня|календар|год|сейчас)\b/i.test(cacheKey);
    const hasConversationContext = recentMessages.length > 2;

    if (!isTimeSensitive && !hasConversationContext && chatCache.has(cacheKey)) {
      const cached = chatCache.get(cacheKey)!;
      sendEvent({ delta: cached.reply });
      sendEvent({
        done: true,
        reply: cached.reply,
        emotion: cached.emotion,
        atmosphere: cached.atmosphere,
      });
      res.end();
      return;
    }

    const streamFallback = () => {
      const fallback = buildKaterinaFallbackReply(lastUserMessage);
      sendEvent({ delta: fallback.reply });
      sendEvent({
        done: true,
        reply: fallback.reply,
        emotion: fallback.emotion,
        atmosphere: fallback.atmosphere,
        fallback: true,
      });
      res.end();
    };

    if (Date.now() < chatCooldownUntil) {
      streamFallback();
      return;
    }

    const now = new Date();
    const dateContext = `Справочная дата и время на сервере: ${now.toLocaleDateString('ru-RU', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })}, ${now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}.`;

    const historyLines = recentMessages
      .slice(0, -1)
      .map((m) => `${m.role === 'assistant' ? 'Катерина' : 'Собеседник'}: ${m.content.trim().slice(0, 600)}`)
      .join('\n');

    const promptInput = historyLines
      ? `Контекст текущего разговора:\n${historyLines}\n\nНовый вопрос собеседника: ${lastUserMessage.slice(0, 1200)}\n\nОтветь живо и естественно в 1–3 предложениях от лица Катерины (без JSON и markdown):`
      : `${lastUserMessage.slice(0, 1200)}`;

    try {
      const fastModel = resolveFastModel();
      const ai = deps.getGeminiClient();
      let timeoutId: ReturnType<typeof setTimeout> | null = null;
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error('CHAT_STREAM_TIMEOUT')), 15000);
      });

      const stream = await Promise.race([
        ai.interactions.create({
          model: fastModel,
          input: promptInput,
          system_instruction: `${KATERINA_SYSTEM_INSTRUCTION}\n\n${dateContext}\nОтвечай обычным живым текстом без markdown, списков и кавычек вокруг всего ответа.`,
          generation_config: {
            thinking_level: fastModel.includes('flash-lite') ? 'minimal' : 'low',
          },
          ...(needsLiveSearch ? { tools: [{ type: 'google_search' as const }] } : {}),
          stream: true,
          store: false,
        }),
        timeoutPromise,
      ]).finally(() => {
        if (timeoutId) {
          clearTimeout(timeoutId);
          timeoutId = null;
        }
      });

      let fullReply = '';
      for await (const event of stream) {
        if (clientClosed) break;
        if (
          event.event_type === 'step.delta' &&
          event.delta &&
          event.delta.type === 'text' &&
          event.delta.text
        ) {
          fullReply += event.delta.text;
          sendEvent({ delta: event.delta.text });
        }
      }

      if (clientClosed) return;

      const cleanReply = fullReply.trim();
      if (!cleanReply) {
        streamFallback();
        return;
      }

      const inferred = inferEmotionAndAtmosphere(cleanReply, lastUserMessage);
      if (!isTimeSensitive && !hasConversationContext) {
        if (chatCache.size >= 60) {
          const oldestKey = chatCache.keys().next().value;
          if (oldestKey) chatCache.delete(oldestKey);
        }
        chatCache.set(cacheKey, {
          reply: cleanReply,
          emotion: inferred.emotion,
          atmosphere: inferred.atmosphere,
          hasMore: false,
        });
      }

      sendEvent({
        done: true,
        reply: cleanReply,
        emotion: inferred.emotion,
        atmosphere: inferred.atmosphere,
      });
      res.end();
    } catch (error) {
      const formatted = formatGeminiError(error, 'Katerina chat-stream error');
      console.error('[katerina/chat-stream]', formatted.status, formatted.message);
      const cooldownMs = parseQuotaCooldownMs(error);
      if (cooldownMs > 0) {
        chatCooldownUntil = Date.now() + cooldownMs;
      }
      streamFallback();
    }
  });

  // 4. Single consistent natural Russian human female TTS (ru-RU-SvetlanaNeural)
  router.post('/tts', async (req: Request, res: Response) => {
    const { text } = req.body as { text?: string; emotion?: string };
    const cleanText = typeof text === 'string' ? text.trim().slice(0, 1200) : '';
    if (!cleanText) {
      res.status(400).json({ error: 'Текст для озвучивания не передан.' });
      return;
    }

    const ttsCacheKey = `${CONSTANT_TTS_PROFILE_ID}:${cleanText.toLowerCase()}`;
    const cachedAudio = ttsCache.get(ttsCacheKey);
    if (cachedAudio) {
      res.json({ ...cachedAudio, voice: CONSTANT_TTS_VOICE_SHORT });
      return;
    }

    const neuralAudio = await synthesizeKaterinaHumanVoice(cleanText);
    if (neuralAudio) {
      if (ttsCache.size >= 120) {
        const oldestKey = ttsCache.keys().next().value;
        if (oldestKey) ttsCache.delete(oldestKey);
      }
      ttsCache.set(ttsCacheKey, neuralAudio);
      res.json({ ...neuralAudio, voice: CONSTANT_TTS_VOICE_SHORT });
      return;
    }

    res.json({ audioBase64: null, useBrowserTts: true, reason: 'tts_unavailable' });
  });

  // 4b. Fast streaming-compatible TTS endpoint serving consistent human Russian MP3 per sentence
  router.post('/tts-stream', async (req: Request, res: Response) => {
    const { text } = req.body as { text?: string };
    const cleanText = typeof text === 'string' ? text.trim().slice(0, 1200) : '';
    if (!cleanText) {
      res.status(400).json({ error: 'Текст для озвучивания не передан.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let clientClosed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
      }
    });

    const sendEvent = (payload: Record<string, unknown>) => {
      if (clientClosed) return;
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    const ttsCacheKey = `${CONSTANT_TTS_PROFILE_ID}:${cleanText.toLowerCase()}`;
    const cachedAudio = ttsCache.get(ttsCacheKey);
    if (cachedAudio) {
      sendEvent({
        audioBase64: cachedAudio.audioBase64,
        wavBase64: cachedAudio.audioBase64,
        mimeType: cachedAudio.mimeType,
        voice: CONSTANT_TTS_VOICE_SHORT,
      });
      sendEvent({ done: true });
      res.end();
      return;
    }

    const neuralAudio = await synthesizeKaterinaHumanVoice(cleanText);
    if (clientClosed) return;

    if (neuralAudio) {
      if (ttsCache.size >= 120) {
        const oldestKey = ttsCache.keys().next().value;
        if (oldestKey) ttsCache.delete(oldestKey);
      }
      ttsCache.set(ttsCacheKey, neuralAudio);
      sendEvent({
        audioBase64: neuralAudio.audioBase64,
        wavBase64: neuralAudio.audioBase64,
        mimeType: neuralAudio.mimeType,
        voice: CONSTANT_TTS_VOICE_SHORT,
      });
      sendEvent({ done: true });
      res.end();
      return;
    }

    sendEvent({ useBrowserTts: true, reason: 'tts_unavailable' });
    res.end();
  });

  // 4c. Server-side speech-to-text fallback (for browsers without Web SpeechRecognition)
  router.post('/transcribe', (req: Request, res: Response) => {
    uploadAudioMemory.single('audio')(req, res, async (err: unknown) => {
      if (err || !req.file) {
        res.status(400).json({ error: 'Не удалось получить аудиозапись с микрофона.' });
        return;
      }

      if (Date.now() < transcribeCooldownUntil) {
        res.status(503).json({
          error: 'Голосовая расшифровка временно недоступна, попробуйте ввести вопрос текстом.',
        });
        return;
      }

      try {
        const audioAi = deps.getTtsGeminiClient();
        const base64Audio = req.file.buffer.toString('base64');
        const mimeType = req.file.mimetype || 'audio/webm';

        const interaction = await audioAi.interactions.create({
          model: 'gemini-3.5-transcribe',
          input: [
            {
              type: 'audio',
              data: base64Audio,
              mime_type: mimeType,
            },
            {
              type: 'text',
              text: 'Transcribe this Russian speech accurately. Output only the spoken words without quotes or extra explanation.',
            },
          ],
          store: false,
        });

        const text = interaction.output_text?.trim() || '';
        res.json({ text });
      } catch (error) {
        const formatted = formatGeminiError(error, 'Не удалось распознать аудиозапись.');
        console.error('[katerina/transcribe]', formatted.status, formatted.message);
        const cooldownMs = parseQuotaCooldownMs(error);
        if (cooldownMs > 0) {
          transcribeCooldownUntil = Date.now() + cooldownMs;
        }
        res.status(formatted.status === 429 || formatted.status === 403 ? formatted.status : 503).json({
          error:
            formatted.status === 429 || formatted.status === 403
              ? formatted.message
              : 'Не удалось распознать аудиозапись. Попробуйте говорить ближе к микрофону или напишите текстом.',
        });
      }
    });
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
        'server/katerinaFallback.ts',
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
        'public/assets/aistudio/WhatsApp_Video_2026-12-16_at_21.04.39_910b9cdc.mp4',
        'public/assets/aistudio/WhatsApp_Video_2026-12-16_at_21.04.59_e4f472db.mp4',
        'public/assets/aistudio/WhatsApp_Video_2026-12-16_at_21.04.31_2cf91a19.mp4',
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
