export type HeroId = 'katerina' | 'kabanikha' | 'tikhon' | 'boris' | 'dikoy';

export interface AliveHeroItem {
  id: HeroId;
  name: string;
  shortTitle: string;
  role: string;
  portraitUrl: string;
  videoUrl: string;
  description: string;
  introSpeech: string;
  emotions: string[];
  accentBorder: string;
  accentGradient: string;
  accentInk: string;
  buttonBg: string;
  buttonHoverBg: string;
}

export const ALIVE_HEROES_LIST: AliveHeroItem[] = [
  {
    id: 'katerina',
    name: 'Катерина',
    shortTitle: 'Катерина Кабанова',
    role: 'Молодая жена Тихона, мечтающая о воле',
    portraitUrl: '/src/assets/images/portrait_katerina_1797105775076.jpg',
    videoUrl: '/videos/katerina.mp4',
    description:
      'Искренняя, поэтичная душа с чуткой совестью. Выросла в любви и свободе, но задыхается в строгом доме Кабановых и ищет искреннего чувства.',
    introSpeech:
      'Я Катерина Кабанова. Живу в доме Кабановых, но мечтаю о свободе и настоящей любви.',
    emotions: [
      'Искренняя улыбка',
      'Мягкие движения головы',
      'Выразительные глаза',
      'Лёгкая грусть и надежда',
    ],
    accentBorder: 'border-[#E99A7D]/70',
    accentGradient: 'from-[#FFFDF7] via-[#FFF8E9] to-[#F7D9C4]/45',
    accentInk: 'text-[#873923]',
    buttonBg: 'bg-[#873923]',
    buttonHoverBg: 'hover:bg-[#6E2D1B]',
  },
  {
    id: 'kabanikha',
    name: 'Марфа Игнатьевна Кабанова (Кабаниха)',
    shortTitle: 'Марфа Кабанова',
    role: 'Богатая купчиха, хранительница уклада',
    portraitUrl: '/src/assets/images/portrait_kabanikha_1797105775181.jpg',
    videoUrl: '/videos/kabanikha.mp4',
    description:
      'Властная и непреклонная хозяйка купеческого дома, убеждённая, что порядок в семье и городе держится только на страхе и почитании старших.',
    introSpeech:
      'Я Марфа Кабанова. В моём доме порядок, традиции и послушание превыше всего!',
    emotions: [
      'Строгий взгляд',
      'Приподнятый подбородок',
      'Суровая мимика',
      'Властное выражение лица',
    ],
    accentBorder: 'border-[#C29F53]/65',
    accentGradient: 'from-[#FFFDF7] via-[#FFF8E9] to-[#F4D46B]/30',
    accentInk: 'text-[#6E5010]',
    buttonBg: 'bg-[#6E5010]',
    buttonHoverBg: 'hover:bg-[#573E0B]',
  },
  {
    id: 'tikhon',
    name: 'Тихон Кабанов',
    shortTitle: 'Тихон Кабанов',
    role: 'Купеческий сын, муж Катерины',
    portraitUrl: '/src/assets/images/portrait_tikhon_1797105778590.jpg',
    videoUrl: '/videos/tikhon.mp4',
    description:
      'Добрый по натуре, но сломленный материнским деспотизмом. Не решается защитить жену перед Кабанихой и тоскует по минутной воле.',
    introSpeech:
      'Я Тихон Кабанов. Живу под властью матери и не могу обрести свободу.',
    emotions: [
      'Нерешительный взгляд',
      'Лёгкая грусть',
      'Сдержанная мимика',
      'Естественные движения головы',
    ],
    accentBorder: 'border-[#A9BDA0]/75',
    accentGradient: 'from-[#FFFDF7] via-[#FFF8E9] to-[#A9BDA0]/32',
    accentInk: 'text-[#294E3B]',
    buttonBg: 'bg-[#294E3B]',
    buttonHoverBg: 'hover:bg-[#1F3D2E]',
  },
  {
    id: 'boris',
    name: 'Борис',
    shortTitle: 'Борис Григорьевич',
    role: 'Племянник Дикого, воспитанник из Москвы',
    portraitUrl: '/src/assets/images/portrait_boris_1797105776016.jpg',
    videoUrl: '/videos/boris.mp4',
    description:
      'Образованный и мягкий юноша, чужой суровым калиновским нравам. Полюбил Катерину всем сердцем, но связан зависимостью от своего дяди.',
    introSpeech:
      'Я Борис. Люблю Катерину, но завишу от своего дяди Дикого.',
    emotions: [
      'Спокойный взгляд',
      'Лёгкая улыбка',
      'Нежность и задумчивость',
      'Выразительные глаза',
    ],
    accentBorder: 'border-[#A9D8E8]/85',
    accentGradient: 'from-[#FFFDF7] via-[#FFF8E9] to-[#A9D8E8]/36',
    accentInk: 'text-[#1F4E63]',
    buttonBg: 'bg-[#1F4E63]',
    buttonHoverBg: 'hover:bg-[#173B4B]',
  },
  {
    id: 'dikoy',
    name: 'Савел Прокофьевич Дикой',
    shortTitle: 'Савел Дикой',
    role: 'Именитый купец и городской самодур',
    portraitUrl: '/src/assets/images/portrait_dikoy_1797105777748.jpg',
    videoUrl: '/videos/dikoy.mp4',
    description:
      'Богатый и грубый купец Калинова, привыкший криком и деньгами подчинять себе слабых и спорить даже с наукой.',
    introSpeech:
      'Я Савел Дикой, богатый купец Калинова. Здесь все должны меня слушаться!',
    emotions: [
      'Хмурый взгляд',
      'Выражение раздражения',
      'Движения бровей',
      'Надменная мимика',
    ],
    accentBorder: 'border-[#E99A7D]/70',
    accentGradient: 'from-[#FFFDF7] via-[#F9F0DB] to-[#E99A7D]/28',
    accentInk: 'text-[#873923]',
    buttonBg: 'bg-[#7A3520]',
    buttonHoverBg: 'hover:bg-[#5E2818]',
  },
];
