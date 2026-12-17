export type VoiceCharacterId = 'katerina' | 'boris' | 'kabanikha' | 'tikhon' | 'dikoy';

export interface VoiceSongItem {
  id: VoiceCharacterId;
  orderNumber: string;
  characterName: string;
  characterRole: string;
  songTitle: string;
  description: string;
  heartfeltLyrics: string;
  portraitUrl: string;
  sunoUrl: string;
  musicStyleTag: string;
  /** Distinct light-classic «Волжский рассвет» card theme */
  cardBorder: string;
  cardGradient: string;
  accentText: string;
  buttonBg: string;
  buttonHoverBg: string;
  noteBadgeBg: string;
}

/**
 * Verified mapping from Suno share codes (/s/<code>) to canonical Suno song UUIDs
 * so embedded Suno AI players load cleanly in an iframe without X-Frame-Options blocks.
 */
const SUNO_SHARE_TO_SONG_ID: Record<string, string> = {
  VWTzXpu1Ysn6zalY: '70f2edeb-eed4-4752-ba20-7a7fd67767c4',
  '2gcHGjRSrnmxGymm': '66e3f7c5-4a21-41cf-a778-826704a4367e',
  WnNjL62ueCbYFN6O: 'f72ec1ab-4475-4352-afb7-dc82427b01d4',
  k0AIMDZo31p8qn8J: 'f5ba0ebd-f1d9-4ca3-b75a-e37da52ed957',
  Pt2MLHg52Ocktpc9: '2a23f77c-7a28-49e8-b8bb-ee950c6b53c9',
};

const UUID_REGEX =
  /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;

export function isValidSunoUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'suno.com' || parsed.hostname.endsWith('.suno.com'))
    );
  } catch {
    return false;
  }
}

export function resolveSunoEmbedUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!isValidSunoUrl(trimmed)) return null;

  try {
    const parsed = new URL(trimmed);
    const embedMatch = parsed.pathname.match(/\/embed\/([0-9a-f-]{36})/i);
    if (embedMatch?.[1]) {
      return `https://suno.com/embed/${embedMatch[1]}`;
    }

    const songMatch = parsed.pathname.match(/\/song\/([0-9a-f-]{36})/i);
    if (songMatch?.[1]) {
      return `https://suno.com/embed/${songMatch[1]}`;
    }

    const shareMatch = parsed.pathname.match(/\/s\/([A-Za-z0-9_-]+)/);
    if (shareMatch?.[1]) {
      const mappedId = SUNO_SHARE_TO_SONG_ID[shareMatch[1]];
      if (mappedId) {
        return `https://suno.com/embed/${mappedId}`;
      }
    }

    const fallbackUuid = trimmed.match(UUID_REGEX);
    if (fallbackUuid?.[1]) {
      return `https://suno.com/embed/${fallbackUuid[1]}`;
    }

    return null;
  } catch {
    return null;
  }
}

export const VOICES_KALINOV_SONGS: VoiceSongItem[] = [
  {
    id: 'katerina',
    orderNumber: '01',
    characterName: 'Катерина',
    characterRole: 'Главная героиня драмы «Гроза»',
    songTitle: '«Ах, Волга»',
    description:
      'Песня о свободе, любви, мечтах и душе, которая стремится вырваться из несчастливой жизни.',
    heartfeltLyrics:
      'Ах, Волга, широкая, забери мои печали. Я так мечтала о свободе, о любви, о жизни, в которой можно быть собой. Иногда моя душа говорит громче, чем мои слова.',
    portraitUrl: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.24_8df3063d.jpeg',
    sunoUrl: 'https://suno.com/s/VWTzXpu1Ysn6zalY',
    musicStyleTag: 'Лирический романс у волжского берега',
    cardBorder: 'border-[#E1889B]/55',
    cardGradient: 'from-[#361624] via-[#2C131E] to-[#210D16]',
    accentText: 'text-[#F0B8C7]',
    buttonBg: 'bg-[#9E4B67]',
    buttonHoverBg: 'hover:bg-[#B25877]',
    noteBadgeBg: 'bg-[#4B2133]/85',
  },
  {
    id: 'boris',
    orderNumber: '02',
    characterName: 'Борис',
    characterRole: 'Племянник купца Дикого',
    songTitle: '«Мне плевать на ваши правила»',
    description:
      'Песня о внутреннем протесте, любви к Катерине и желании освободиться от чужой власти.',
    heartfeltLyrics:
      'Все считают меня слабым, потому что я не смог изменить свою судьбу. Но никто не знает, сколько чувств я скрываю за своей гордостью. Я тоже мечтал о свободе, но не нашёл в себе сил за неё бороться.',
    portraitUrl: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10__1__6dc665c3.jpeg',
    sunoUrl: 'https://suno.com/s/2gcHGjRSrnmxGymm',
    musicStyleTag: 'Сдержанный драматический мотив',
    cardBorder: 'border-[#E5C3CE]/55',
    cardGradient: 'from-[#351727] via-[#2B121F] to-[#1E0B14]',
    accentText: 'text-[#E5C3CE]',
    buttonBg: 'bg-[#6E3B55]',
    buttonHoverBg: 'hover:bg-[#844767]',
    noteBadgeBg: 'bg-[#3D1C2D]/85',
  },
  {
    id: 'kabanikha',
    orderNumber: '03',
    characterName: 'Кабаниха',
    characterRole: 'Марфа Игнатьевна Кабанова',
    songTitle: '«В моём доме мой закон»',
    description:
      'Песня о власти, традициях, семейных порядках и стремлении всё контролировать.',
    heartfeltLyrics:
      'Я всю жизнь держала этот дом на своих правилах. Мне кажется, что без строгости всё разрушится. Но, возможно, я слишком поздно замечаю, что близкие уже боятся меня больше, чем любят.',
    portraitUrl: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10_3dd91fbf.jpeg',
    sunoUrl: 'https://suno.com/s/WnNjL62ueCbYFN6O',
    musicStyleTag: 'Строгий купеческий распев',
    cardBorder: 'border-[#D4A5B5]/55',
    cardGradient: 'from-[#331523] via-[#2B121D] to-[#1F0C15]',
    accentText: 'text-[#E5C3CE]',
    buttonBg: 'bg-[#7A354F]',
    buttonHoverBg: 'hover:bg-[#8E405E]',
    noteBadgeBg: 'bg-[#461E2F]/85',
  },
  {
    id: 'tikhon',
    orderNumber: '04',
    characterName: 'Тихон',
    characterRole: 'Тихон Иванович Кабанов',
    songTitle: '«Прости, Катерина»',
    description:
      'Песня-исповедь о любви, сожалении и невозможности защитить дорогого человека.',
    heartfeltLyrics:
      'Прости меня, Катерина. Я хотел быть рядом, хотел защитить тебя, но так и не научился противостоять чужой воле. Теперь я понимаю, сколько раз должен был сказать то, что тогда промолчал.',
    portraitUrl: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.11_a211fe1d.jpeg',
    sunoUrl: 'https://suno.com/s/k0AIMDZo31p8qn8J',
    musicStyleTag: 'Тихая покаянная исповедь',
    cardBorder: 'border-[#CFA0B1]/55',
    cardGradient: 'from-[#311524] via-[#29111C] to-[#1E0C14]',
    accentText: 'text-[#E2B5C4]',
    buttonBg: 'bg-[#8B3F59]',
    buttonHoverBg: 'hover:bg-[#9E4B67]',
    noteBadgeBg: 'bg-[#461E2F]/85',
  },
  {
    id: 'dikoy',
    orderNumber: '05',
    characterName: 'Дикой',
    characterRole: 'Савел Прокофьевич Дикой',
    songTitle: '«Весь Калинов подвластен»',
    description:
      'Песня о характере Дикого, его гневе, богатстве, власти и привычке командовать окружающими.',
    heartfeltLyrics:
      'Весь город знает мой характер. Все привыкли уступать мне дорогу. Я называю это силой, но никогда не задумывался, почему люди рядом со мной чаще молчат, чем говорят.',
    portraitUrl: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10__2__b198c453.jpeg',
    sunoUrl: 'https://suno.com/s/Pt2MLHg52Ocktpc9',
    musicStyleTag: 'Властная купеческая баллада',
    cardBorder: 'border-[#D88396]/55',
    cardGradient: 'from-[#381523] via-[#2A111C] to-[#1D0B13]',
    accentText: 'text-[#F0B8C7]',
    buttonBg: 'bg-[#86354E]',
    buttonHoverBg: 'hover:bg-[#9E4260]',
    noteBadgeBg: 'bg-[#4B2133]/85',
  },
];
