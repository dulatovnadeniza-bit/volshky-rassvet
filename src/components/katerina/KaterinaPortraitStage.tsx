import { useState, type RefObject } from 'react';
import {
  AlertCircle,
  KeyRound,
  Loader2,
  Lock,
  Settings,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';

export type KaterinaEmotion = 'calm' | 'sorrow' | 'hope' | 'fear' | 'tenderness';

export const EMOTION_LABELS: Record<KaterinaEmotion, string> = {
  calm: 'Спокойное раздумье',
  sorrow: 'Тихая печаль',
  hope: 'Светлая надежда',
  fear: 'Тревога перед грозой',
  tenderness: 'Душевная нежность',
};

interface KaterinaPortraitStageProps {
  videoUrl: string;
  secondaryVideoUrl: string;
  activeScene: 'standing' | 'window';
  onSelectScene: (scene: 'standing' | 'window') => void;
  hasExternalSyncedVideo: boolean;
  isCustomUploadedVideo: boolean;
  emotion: KaterinaEmotion;
  isSpeaking: boolean;
  audioLevel: number;
  lipSyncAvailable: boolean;
  videoStageRef: RefObject<HTMLDivElement | null>;
  // Admin management props
  adminNeedsClaim: boolean;
  adminToken: string | null;
  onAdminAuthSuccess: (token: string, stillNeedsClaim: boolean) => void;
  onAdminLock: () => void;
  onVideoUpdated: (nextUrl: string, isDefault: boolean) => void;
}

export function KaterinaPortraitStage({
  videoUrl,
  secondaryVideoUrl,
  activeScene,
  onSelectScene,
  hasExternalSyncedVideo,
  isCustomUploadedVideo,
  emotion,
  isSpeaking,
  audioLevel,
  lipSyncAvailable,
  videoStageRef,
  adminNeedsClaim,
  adminToken,
  onAdminAuthSuccess,
  onAdminLock,
  onVideoUpdated,
}: KaterinaPortraitStageProps) {
  const [adminOpen, setAdminOpen] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [adminAuthLoading, setAdminAuthLoading] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminSuccess, setAdminSuccess] = useState<string | null>(null);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);

  const resolvedVideoSrc =
    hasExternalSyncedVideo || activeScene === 'standing' ? videoUrl : secondaryVideoUrl;

  const isLandscapeScene = !hasExternalSyncedVideo && activeScene === 'window';

  const handleAdminAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcodeInput.trim() || adminAuthLoading) return;
    setAdminError(null);
    setAdminSuccess(null);
    setAdminAuthLoading(true);

    try {
      const endpoint = adminNeedsClaim
        ? '/api/katerina/admin/claim'
        : '/api/katerina/admin/login';

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput.trim() }),
      });

      const data = (await response.json()) as {
        token?: string;
        adminNeedsClaim?: boolean;
        error?: string;
      };

      if (!response.ok || !data.token) {
        throw new Error(data.error || 'Не удалось войти в панель администратора.');
      }

      onAdminAuthSuccess(data.token, Boolean(data.adminNeedsClaim));
      setPasscodeInput('');
      setAdminSuccess('Панель владельца открыта.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Ошибка авторизации.');
    } finally {
      setAdminAuthLoading(false);
    }
  };

  const handleVideoFileChange = async (file: File | undefined) => {
    if (!file || !adminToken) return;
    setAdminError(null);
    setAdminSuccess(null);

    if (file.size > 100 * 1024 * 1024) {
      setAdminError('Файл превышает 100 МБ.');
      return;
    }
    if (!/\.(mp4|mov|webm)$/i.test(file.name)) {
      setAdminError('Поддерживаются только форматы MP4, MOV и WEBM.');
      return;
    }

    setIsUploadingVideo(true);
    try {
      const formData = new FormData();
      formData.append('video', file);

      const response = await fetch('/api/katerina/video', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: formData,
      });

      const data = (await response.json()) as {
        videoUrl?: string;
        error?: string;
      };

      if (!response.ok || !data.videoUrl) {
        if (response.status === 401) {
          onAdminLock();
        }
        throw new Error(data.error || 'Не удалось загрузить видеопортрет.');
      }

      onVideoUpdated(data.videoUrl, false);
      setAdminSuccess('Портрет Катерины обновлён.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Ошибка загрузки видео.');
    } finally {
      setIsUploadingVideo(false);
    }
  };

  const handleRestoreDefault = async () => {
    if (!adminToken) return;
    setAdminError(null);
    setAdminSuccess(null);

    try {
      const response = await fetch('/api/katerina/video', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await response.json()) as {
        videoUrl?: string;
        error?: string;
      };
      if (!response.ok || !data.videoUrl) {
        if (response.status === 401) {
          onAdminLock();
        }
        throw new Error(data.error || 'Не удалось восстановить исходный портрет.');
      }
      onVideoUpdated(data.videoUrl, true);
      setAdminSuccess('Исходный портрет Катерины восстановлен.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Ошибка восстановления.');
    }
  };

  const bars = [0.45, 0.85, 1, 0.72, 0.5];

  return (
    <div className="space-y-5">
      {/* Museum Portrait Frame */}
      <div
        ref={videoStageRef}
        data-speaking={isSpeaking ? 'true' : 'false'}
        className={`katerina-portrait-mat rounded-2xl p-3.5 sm:p-4 katerina-emotion-${emotion}`}
      >
        <div
          data-speaking={isSpeaking ? 'true' : 'false'}
          className={`katerina-portrait-viewport relative w-full rounded-xl border border-[#C29F53]/40 ${
            isLandscapeScene
              ? 'aspect-[4/3] sm:aspect-[16/11]'
              : 'mx-auto aspect-[3/4] max-h-[600px]'
          }`}
        >
          <video
            key={resolvedVideoSrc}
            src={resolvedVideoSrc}
            loop
            playsInline
            autoPlay
            muted={!hasExternalSyncedVideo}
            className="katerina-living-video h-full w-full object-cover object-top"
          />

          {/* Emotion ambient wash & subtle natural blink veil */}
          <div className="katerina-emotion-wash" aria-hidden="true" />
          <div className="katerina-blink-veil" aria-hidden="true" />

          {/* Measured bottom museum scrim with emotion & lip-sync activity */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1F1A14]/80 via-[#1F1A14]/35 to-transparent px-4 pb-3.5 pt-10 text-[#FFF8E9]">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#F4D46B]">
                  Катерина Петровна Кабанова
                </p>
                <p className="font-serif text-lg italic leading-snug text-[#FFF8E9]">
                  {EMOTION_LABELS[emotion]}
                </p>
              </div>

              {/* Real-time audio-driven lip-sync bars */}
              <div className="flex h-6 items-end gap-1" aria-hidden="true">
                {bars.map((mult, idx) => {
                  const heightPx = isSpeaking
                    ? Math.round(5 + Math.min(1, audioLevel * mult * 1.45) * 18)
                    : 4;
                  return (
                    <span
                      key={idx}
                      className="katerina-lip-meter-bar"
                      style={{
                        height: `${heightPx}px`,
                        opacity: isSpeaking ? 0.95 : 0.45,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Scene Switcher & Portrait Metadata */}
      <div className="rounded-xl border border-[#C29F53]/40 bg-[#FFFDF7] px-4 py-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B6059]">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-[#C29F53]" />
            <span>
              {hasExternalSyncedVideo
                ? 'Внешняя синхронизация губ активна'
                : lipSyncAvailable
                  ? 'Живой портрет · Lip-Sync готов'
                  : 'Живой портрет: моргание, мимика и речь'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setAdminOpen((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#1F4E63] hover:underline whitespace-nowrap"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>{adminOpen ? 'Скрыть настройки видео' : 'Заменить портрет'}</span>
          </button>
        </div>

        {/* Two authentic uploaded scenes switcher */}
        <div className="flex items-center gap-2 border-t border-[#C29F53]/25 pt-3">
          <span className="text-xs text-[#5B6059]">Ракурс портрета:</span>
          <div className="flex items-center gap-1 rounded-lg bg-[#F9F0DB] p-1">
            <button
              type="button"
              onClick={() => onSelectScene('standing')}
              className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                activeScene === 'standing'
                  ? 'bg-[#FFFDF7] text-[#252A26] shadow-xs'
                  : 'text-[#5B6059] hover:text-[#252A26]'
              }`}
            >
              Портрет у окна
            </button>
            <button
              type="button"
              onClick={() => onSelectScene('window')}
              className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                activeScene === 'window'
                  ? 'bg-[#FFFDF7] text-[#252A26] shadow-xs'
                  : 'text-[#5B6059] hover:text-[#252A26]'
              }`}
            >
              Беседа у окна
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Owner Video Upload */}
      {adminOpen && (
        <div className="rounded-xl border border-[#C29F53]/45 bg-[#FFFDF7] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C29F53]/25 pb-3">
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#252A26]">
                Управление видеопортретом
              </h3>
              <p className="text-xs text-[#5B6059]">MP4, MOV или WEBM до 100 МБ</p>
            </div>
            {adminToken && (
              <button
                type="button"
                onClick={() => {
                  onAdminLock();
                  setAdminSuccess(null);
                }}
                className="cursor-pointer text-xs font-medium text-[#873923] hover:underline"
              >
                Выйти
              </button>
            )}
          </div>

          {!adminToken ? (
            <form onSubmit={handleAdminAuthSubmit} className="space-y-3">
              <div className="flex items-center gap-2 text-xs text-[#1F4E63]">
                {adminNeedsClaim ? (
                  <>
                    <KeyRound className="h-4 w-4 shrink-0" />
                    <span>Задайте пароль администратора (мин. 4 символа).</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4 shrink-0" />
                    <span>Введите пароль администратора для замены видео.</span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Пароль"
                  className="flex-1 rounded-lg border border-[#C29F53]/45 bg-[#FFF8E9] px-3 py-2 text-xs text-[#252A26] focus:border-[#1F4E63] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={adminAuthLoading || !passcodeInput.trim()}
                  className="cursor-pointer rounded-lg bg-[#1F4E63] px-4 py-2 text-xs font-medium text-[#FFF8E9] hover:bg-[#173B4B] disabled:opacity-50 whitespace-nowrap"
                >
                  {adminAuthLoading ? 'Проверка…' : adminNeedsClaim ? 'Сохранить' : 'Войти'}
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                id="katerina-stage-video-upload"
                type="file"
                accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
                onChange={(e) => void handleVideoFileChange(e.target.files?.[0])}
                className="hidden"
              />
              <label
                htmlFor="katerina-stage-video-upload"
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#294E3B] px-4 py-2 text-xs font-medium text-[#FFF8E9] hover:bg-[#1F4E63] whitespace-nowrap"
              >
                {isUploadingVideo ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Загрузка…</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-3.5 w-3.5" />
                    <span>Загрузить видео</span>
                  </>
                )}
              </label>

              {isCustomUploadedVideo && (
                <button
                  type="button"
                  onClick={() => void handleRestoreDefault()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E99A7D] bg-[#FFF8E9] px-3.5 py-2 text-xs font-medium text-[#873923] hover:bg-[#E99A7D]/25 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Вернуть исходное</span>
                </button>
              )}
            </div>
          )}

          {adminError && (
            <p className="flex items-center gap-1.5 text-xs text-[#873923]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{adminError}</span>
            </p>
          )}
          {adminSuccess && <p className="text-xs font-medium text-[#294E3B]">{adminSuccess}</p>}
        </div>
      )}
    </div>
  );
}
