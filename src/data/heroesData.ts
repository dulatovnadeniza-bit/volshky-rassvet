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
    portraitUrl: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.24_8df3063d.jpeg',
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
    accentBorder: 'border-[#E1889B]/55',
    accentGradient: 'from-[#361624] via-[#2C131E] to-[#210D16]',
    accentInk: 'text-[#F0B8C7]',
    buttonBg: 'bg-[#9E4B67]',
    buttonHoverBg: 'hover:bg-[#B25877]',
  },
  {
    id: 'kabanikha',
    name: 'Марфа Игнатьевна Кабанова (Кабаниха)',
    shortTitle: 'Марфа Кабанова',
    role: 'Богатая купчиха, хранительница уклада',
    portraitUrl: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10_3dd91fbf.jpeg',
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
    accentBorder: 'border-[#D4A5B5]/55',
    accentGradient: 'from-[#331523] via-[#2B121D] to-[#1F0C15]',
    accentInk: 'text-[#E5C3CE]',
    buttonBg: 'bg-[#7A354F]',
    buttonHoverBg: 'hover:bg-[#8E405E]',
  },
  {
    id: 'tikhon',
    name: 'Тихон Кабанов',
    shortTitle: 'Тихон Кабанов',
    role: 'Купеческий сын, муж Катерины',
    portraitUrl: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.11_a211fe1d.jpeg',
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
    accentBorder: 'border-[#CFA0B1]/55',
    accentGradient: 'from-[#311524] via-[#29111C] to-[#1E0C14]',
    accentInk: 'text-[#E2B5C4]',
    buttonBg: 'bg-[#8B3F59]',
    buttonHoverBg: 'hover:bg-[#9E4B67]',
  },
  {
    id: 'boris',
    name: 'Борис',
    shortTitle: 'Борис Григорьевич',
    role: 'Племянник Дикого, воспитанник из Москвы',
    portraitUrl: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10__1__6dc665c3.jpeg',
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
    accentBorder: 'border-[#E5C3CE]/55',
    accentGradient: 'from-[#351727] via-[#2B121F] to-[#1E0B14]',
    accentInk: 'text-[#E5C3CE]',
    buttonBg: 'bg-[#6E3B55]',
    buttonHoverBg: 'hover:bg-[#844767]',
  },
  {
    id: 'dikoy',
    name: 'Савел Прокофьевич Дикой',
    shortTitle: 'Савел Дикой',
    role: 'Именитый купец и городской самодур',
    portraitUrl: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10__2__b198c453.jpeg',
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
    accentBorder: 'border-[#D88396]/55',
    accentGradient: 'from-[#381523] via-[#2A111C] to-[#1D0B13]',
    accentInk: 'text-[#F0B8C7]',
    buttonBg: 'bg-[#86354E]',
    buttonHoverBg: 'hover:bg-[#9E4260]',
  },
];
