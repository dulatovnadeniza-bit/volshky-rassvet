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
    portraitUrl: '/src/assets/images/portrait_katerina_1797105775076.jpg',
    sunoUrl: 'https://suno.com/s/VWTzXpu1Ysn6zalY',
    musicStyleTag: 'Лирический романс у волжского берега',
    cardBorder: 'border-[#E99A7D]/70',
    cardGradient: 'from-[#FFFDF7] via-[#FFF8E9] to-[#F7D9C4]/45',
    accentText: 'text-[#873923]',
    buttonBg: 'bg-[#873923]',
    buttonHoverBg: 'hover:bg-[#6E2D1B]',
    noteBadgeBg: 'bg-[#F7D9C4]/60',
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
    portraitUrl: '/src/assets/images/portrait_boris_1797105776016.jpg',
    sunoUrl: 'https://suno.com/s/2gcHGjRSrnmxGymm',
    musicStyleTag: 'Сдержанный драматический мотив',
    cardBorder: 'border-[#A9D8E8]/85',
    cardGradient: 'from-[#FFFDF7] via-[#FFF8E9] to-[#A9D8E8]/35',
    accentText: 'text-[#1F4E63]',
    buttonBg: 'bg-[#1F4E63]',
    buttonHoverBg: 'hover:bg-[#173B4B]',
    noteBadgeBg: 'bg-[#A9D8E8]/45',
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
    portraitUrl: '/src/assets/images/portrait_kabanikha_1797105775181.jpg',
    sunoUrl: 'https://suno.com/s/WnNjL62ueCbYFN6O',
    musicStyleTag: 'Строгий купеческий распев',
    cardBorder: 'border-[#C29F53]/70',
    cardGradient: 'from-[#FFFDF7] via-[#FFF8E9] to-[#F4D46B]/30',
    accentText: 'text-[#6E5010]',
    buttonBg: 'bg-[#6E5010]',
    buttonHoverBg: 'hover:bg-[#573E0B]',
    noteBadgeBg: 'bg-[#F4D46B]/45',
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
    portraitUrl: '/src/assets/images/portrait_tikhon_1797105778590.jpg',
    sunoUrl: 'https://suno.com/s/k0AIMDZo31p8qn8J',
    musicStyleTag: 'Тихая покаянная исповедь',
    cardBorder: 'border-[#A9BDA0]/80',
    cardGradient: 'from-[#FFFDF7] via-[#FFF8E9] to-[#A9BDA0]/34',
    accentText: 'text-[#294E3B]',
    buttonBg: 'bg-[#294E3B]',
    buttonHoverBg: 'hover:bg-[#1F3D2E]',
    noteBadgeBg: 'bg-[#A9BDA0]/45',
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
    portraitUrl: '/src/assets/images/portrait_dikoy_1797105777748.jpg',
    sunoUrl: 'https://suno.com/s/Pt2MLHg52Ocktpc9',
    musicStyleTag: 'Властная купеческая баллада',
    cardBorder: 'border-[#D9C6E8]/85',
    cardGradient: 'from-[#FFFDF7] via-[#FFF8E9] to-[#D9C6E8]/38',
    accentText: 'text-[#51366B]',
    buttonBg: 'bg-[#51366B]',
    buttonHoverBg: 'hover:bg-[#3E2853]',
    noteBadgeBg: 'bg-[#D9C6E8]/55',
  },
];
