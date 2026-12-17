export type DiaryPageLayout = 'image-top' | 'image-left' | 'image-right' | 'text-only';
export type DiaryImageSize = 'small' | 'medium' | 'large';
export type DiaryBookStatus = 'draft' | 'completed';

export interface DiaryPage {
  id: string;
  chapterTitle: string;
  text: string;
  imageUrl?: string;
  imageCaption?: string;
  imageSize: DiaryImageSize;
  layout: DiaryPageLayout;
}

export interface DiaryBook {
  id: string;
  title: string;
  author: string;
  annotation: string;
  coverUrl: string;
  plotIdea: string;
  characters: string[];
  setting: string;
  status: DiaryBookStatus;
  createdAt: string;
  updatedAt: string;
  shareId?: string;
  pages: DiaryPage[];
}

export interface DiaryIllustrationItem {
  id: string;
  title: string;
  category: DiaryIllustrationCategory;
  imageUrl: string;
  description: string;
}

export type DiaryIllustrationCategory =
  | 'Город Калинов'
  | 'Дом Кабановых'
  | 'Волга'
  | 'Гроза'
  | 'Катерина'
  | 'Борис'
  | 'Тихон'
  | 'Кабаниха'
  | 'Дикой'
  | 'Старинный сад'
  | 'Купеческий быт';

export const DIARY_HERO_ILLUSTRATION_URL =
  '/src/assets/images/watercolor_diary_hero_1797109643142.jpg';

export const DIARY_ILLUSTRATION_CATEGORIES: DiaryIllustrationCategory[] = [
  'Город Калинов',
  'Дом Кабановых',
  'Волга',
  'Гроза',
  'Катерина',
  'Борис',
  'Тихон',
  'Кабаниха',
  'Дикой',
  'Старинный сад',
  'Купеческий быт',
];

export const DIARY_ILLUSTRATION_LIBRARY: DiaryIllustrationItem[] = [
  {
    id: 'kalinov_town',
    title: 'Уездный город Калинов на заре',
    category: 'Город Калинов',
    imageUrl: '/images/objects/city_kalinov.jpg',
    description: 'Деревянные улочки, купеческие крыши, колокольня и утренний туман над Волгой.',
  },
  {
    id: 'kalinov_church',
    title: 'Белокаменная церковь в Калинове',
    category: 'Город Калинов',
    imageUrl: '/images/objects/kalinov_church.jpg',
    description: 'Пятиглавый храм с зелёной крышей и высокой колокольней на берегу реки.',
  },
  {
    id: 'kalinov_bluff_dawn',
    title: 'Утро после грозы над Калиновом',
    category: 'Город Калинов',
    imageUrl: '/src/assets/images/watercolor_volga_dawn_hero_1797109088787.jpg',
    description: 'Беседка на высоком берегу и солнечные лучи над пробуждающимся городом.',
  },
  {
    id: 'kabanov_house_sketch',
    title: 'Купеческий дом Кабановых',
    category: 'Дом Кабановых',
    imageUrl: '/images/objects/kabnov_house.jpg',
    description: 'Бревенчатый особняк с глухим забором, резными наличниками и тесовыми воротами.',
  },
  {
    id: 'volga_river_sketch',
    title: 'Широкая Волга и деревянные мостки',
    category: 'Волга',
    imageUrl: '/images/objects/volga_river.jpg',
    description: 'Тихая волжская гладь, высокий зелёный берег и рыбацкие лодки.',
  },
  {
    id: 'volga_gazebo_cover',
    title: 'Беседка в берёзовой роще над Волгой',
    category: 'Волга',
    imageUrl: '/src/assets/images/watercolor_diary_cover_volga_1797109643483.jpg',
    description: 'Светлая акварельная панорама волжского откоса после летнего дождя.',
  },
  {
    id: 'thunderstorm_volga',
    title: 'Гроза и молния над Волгой',
    category: 'Гроза',
    imageUrl: '/images/objects/thunderstorm.jpg',
    description: 'Свинцовые грозовые тучи, вспышка молнии и ветер над тёмной водой.',
  },
  {
    id: 'katerina_portrait',
    title: 'Катерина у резного крыльца над Волгой',
    category: 'Катерина',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.24_8df3063d.jpeg',
    description: 'Художественный портрет героини в узорчатой шали на фоне речного простора.',
  },
  {
    id: 'boris_portrait',
    title: 'Борис Григорьевич у окна',
    category: 'Борис',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10__1__6dc665c3.jpeg',
    description: 'Задумчивый молодой человек с книгой на фоне вечернего города.',
  },
  {
    id: 'tikhon_portrait',
    title: 'Тихон Иванович Кабанов',
    category: 'Тихон',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.11_a211fe1d.jpeg',
    description: 'Портрет Тихона Кабанова в купеческом костюме середины XIX века.',
  },
  {
    id: 'kabanikha_portrait',
    title: 'Марфа Игнатьевна Кабанова (Кабаниха)',
    category: 'Кабаниха',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10_3dd91fbf.jpeg',
    description: 'Строгая хранительница старинного уклада в тёмной парчовой душегрее.',
  },
  {
    id: 'dikoy_portrait',
    title: 'Купец Савел Прокофьевич Дикой',
    category: 'Дикой',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10__2__b198c453.jpeg',
    description: 'Властный калиновский купец в парадном кафтане.',
  },
  {
    id: 'garden_wicket_lilac',
    title: 'Садовая калитка в сирени',
    category: 'Старинный сад',
    imageUrl: '/src/assets/images/watercolor_diary_cover_kalinov_1797109643878.jpg',
    description: 'Резная деревянная калитка в цветущей сирени и старинный ключ на камне.',
  },
  {
    id: 'garden_wicket_sketch',
    title: 'Калитка и тропинка к оврагу',
    category: 'Старинный сад',
    imageUrl: '/images/objects/garden_wicket.jpg',
    description: 'Приоткрытая калитка в купеческом саду, ведущая к волжскому склону.',
  },
  {
    id: 'gate_key_sketch',
    title: 'Кованый ключ от калитки',
    category: 'Старинный сад',
    imageUrl: '/images/objects/gate_key.jpg',
    description: 'Старинный железный ключ на пеньковой бечёвке.',
  },
  {
    id: 'merchant_interior_sketch',
    title: 'Купеческая горница с самоваром',
    category: 'Купеческий быт',
    imageUrl: '/images/objects/merchant_interior.jpg',
    description: 'Латунный самовар на вышитой скатерти, иконы, стенные часы и старинный буфет.',
  },
  {
    id: 'letter_manuscript_sketch',
    title: 'Письмо, сургуч и гусиное перо',
    category: 'Купеческий быт',
    imageUrl: '/images/objects/letter_manuscript.jpg',
    description: 'Рукописный лист XIX века с пером и конвертом с красной сургучной печатью.',
  },
  {
    id: 'womens_wear_sketch',
    title: 'Женский купеческий наряд XIX века',
    category: 'Купеческий быт',
    imageUrl: '/images/objects/womens_wear_19c.jpg',
    description: 'Длинное платье с тонким кружевом и узорчатой светлой шалью.',
  },
  {
    id: 'museum_objects_watercolor',
    title: 'Ключ, латунный самовар и гербарий',
    category: 'Купеческий быт',
    imageUrl: '/src/assets/images/watercolor_museum_objects_1797109090797.jpg',
    description: 'Акварельный натюрморт предметов уездной жизни XIX века.',
  },
];

export const DIARY_COVER_OPTIONS = [
  {
    id: 'cover_volga',
    label: 'Утро над Волгой',
    imageUrl: '/src/assets/images/watercolor_diary_cover_volga_1797109643483.jpg',
  },
  {
    id: 'cover_kalinov',
    label: 'Садовая калитка и ключ',
    imageUrl: '/src/assets/images/watercolor_diary_cover_kalinov_1797109643878.jpg',
  },
  {
    id: 'cover_dawn',
    label: 'Панорама Калинова',
    imageUrl: '/src/assets/images/watercolor_volga_dawn_hero_1797109088787.jpg',
  },
  {
    id: 'cover_quill',
    label: 'Чернильница и рукопись',
    imageUrl: '/src/assets/images/watercolor_speech_quill_1797109091038.jpg',
  },
  {
    id: 'cover_katerina',
    label: 'Портрет Катерины',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.24_8df3063d.jpeg',
  },
  {
    id: 'cover_album',
    label: 'Литературный альбом',
    imageUrl: '/src/assets/images/watercolor_heroes_album_1797109088513.jpg',
  },
];

export const PLOT_OPTIONS = [
  'Новая судьба Катерины',
  'Что было бы, если бы Катерина приняла другое решение?',
  'Продолжение истории после финала пьесы',
  'Тайны города Калинова',
  'История глазами Бориса',
  'Новый персонаж в мире «Грозы»',
  'Полностью альтернативный финал',
  'Придумать свою историю',
];

export const DIARY_CHARACTERS = [
  'Катерина Кабанова',
  'Борис Григорьевич',
  'Тихон Кабанов',
  'Марфа Кабанова (Кабаниха)',
  'Савел Дикой',
  'Варвара',
  'Механик Кулигин',
  'Новый авторский герой',
];

export const DIARY_SETTINGS = [
  'Уездный город Калинов',
  'Дом Кабановых',
  'Высокий берег Волги и беседка',
  'Старинный сад у калитки',
  'Купеческая горница',
  'Набережная после грозы',
  'Дорога в Москву или в Сибирь',
];

export interface DiaryTemplate {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  coverUrl: string;
  plotIdea: string;
  characters: string[];
  setting: string;
  annotation: string;
  pages: Array<{
    chapterTitle: string;
    text: string;
    imageUrl?: string;
    layout: DiaryPageLayout;
  }>;
}

export const DIARY_TEMPLATES: DiaryTemplate[] = [
  {
    id: 'tpl-katerina-diary',
    title: 'Мой дневник Катерины',
    subtitle: 'События глазами героини',
    description:
      'Исповедальные записи от лица Катерины: воспоминания о доме родителей, тревогах в семье Кабановых и мечтах на высоком берегу Волги.',
    coverUrl: '/src/assets/images/watercolor_diary_cover_volga_1797109643483.jpg',
    plotIdea: 'Что было бы, если бы Катерина приняла другое решение?',
    characters: ['Катерина Кабанова', 'Варвара', 'Тихон Кабанов'],
    setting: 'Высокий берег Волги и беседка',
    annotation:
      'Сокровенные страницы о душе, поиске света и надежде на утро после грозы.',
    pages: [
      {
        chapterTitle: 'Запись первая. Утро на высоком берегу',
        text: 'Сегодня я вышла на крыльцо чуть свет, пока в доме ещё все спали. Над Волгой стелется лёгкий белый туман, и кажется, будто сама река дышит свободно и ровно. Я достала свою заветную тетрадь, чтобы записать то, о чём нельзя сказать вслух за чайным столом.',
        imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.24_8df3063d.jpeg',
        layout: 'image-left',
      },
      {
        chapterTitle: 'Запись вторая. Разговор в саду',
        text: 'Вечером Варвара приоткрыла садовую калитку и долго смотрела, как солнце садится за луга. Я впервые подумала: а что, если человек имеет право не таить свою душу в страхе, а выбрать честный путь — уехать и начать всё с чистого листа?',
        imageUrl: '/src/assets/images/watercolor_diary_cover_kalinov_1797109643878.jpg',
        layout: 'image-right',
      },
    ],
  },
  {
    id: 'tpl-new-kalinov',
    title: 'Новая история Калинова',
    subtitle: 'Собственный сюжет',
    description:
      'Свободная канва для создания собственной истории в декорациях приволжского уездного города XIX века.',
    coverUrl: '/src/assets/images/watercolor_volga_dawn_hero_1797109088787.jpg',
    plotIdea: 'Новый персонаж в мире «Грозы»',
    characters: ['Механик Кулигин', 'Новый авторский герой', 'Борис Григорьевич'],
    setting: 'Уездный город Калинов',
    annotation:
      'История о молодом путешественнике, прибывшем на пароходе в Калинов и встретившем Кулигина на бульваре.',
    pages: [
      {
        chapterTitle: 'Глава I. Пристань в утреннем тумане',
        text: 'Пароход причалил к калиновской пристани ровно на рассвете. Город просыпался медленно: звякнул колокол у белой церкви, скрипнули ворота лавок. На бульваре у самых перил стоял немолодой часовщик с подзорной трубой и чертежом в руках.',
        imageUrl: '/images/objects/city_kalinov.jpg',
        layout: 'image-top',
      },
    ],
  },
  {
    id: 'tpl-alt-ending',
    title: 'Если бы я изменил финал',
    subtitle: 'Альтернативное завершение',
    description:
      'Поворотный момент четвёртого или пятого действия: Тихон, Борис или Кулигин решаются на поступок, который спасает Катерину.',
    coverUrl: '/src/assets/images/watercolor_diary_cover_kalinov_1797109643878.jpg',
    plotIdea: 'Полностью альтернативный финал',
    characters: ['Катерина Кабанова', 'Борис Григорьевич', 'Тихон Кабанов', 'Механик Кулигин'],
    setting: 'Набережная после грозы',
    annotation:
      'Альтернативная развязка драмы «Гроза»: утро после бури, принесшее примирение, смелость и новую дорогу.',
    pages: [
      {
        chapterTitle: 'Глава I. После полуночной бури',
        text: 'Гроза ушла за Волгу, оставив после себя свежий, прохладный воздух. На деревянной набережной горел одинокий фонарь Кулигина. Когда Борис уже собирался подняться в пролётку, на тропинке послышались торопливые шаги — это бежал Тихон, впервые осмелившийся ослушаться матери.',
        imageUrl: '/images/objects/thunderstorm.jpg',
        layout: 'image-top',
      },
    ],
  },
  {
    id: 'tpl-letter-to-hero',
    title: 'Письмо герою',
    subtitle: 'Книга в форме писем',
    description:
      'Эпистолярный диалог между вами и героями Островского или переписка Бориса и Катерины спустя годы.',
    coverUrl: '/src/assets/images/watercolor_speech_quill_1797109091038.jpg',
    plotIdea: 'Продолжение истории после финала пьесы',
    characters: ['Борис Григорьевич', 'Катерина Кабанова'],
    setting: 'Дорога в Москву или в Сибирь',
    annotation:
      'Собрание не отправленных в XIX веке писем, написанных гусиным пером и запечатанных сургучом.',
    pages: [
      {
        chapterTitle: 'Письмо первое. Из Москвы на берег Волги',
        text: 'Многоуважаемая Катерина Петровна! Простите, что осмеливаюсь тревожить Вас этими строками. С тех пор как я покинул Калинов, передо мною всё стоит высокий берег и тихий свет Вашего окна. Я хочу рассказать Вам всё, чего не успел высказать при последней встрече…',
        imageUrl: '/images/objects/letter_manuscript.jpg',
        layout: 'image-left',
      },
    ],
  },
  {
    id: 'tpl-old-town-secrets',
    title: 'Тайны старого города',
    subtitle: 'Литературное приключение',
    description:
      'Загадочная история о старинном кованом ключе, забытой рукописи в доме Кабановых и ночных огнях над Волгой.',
    coverUrl: '/src/assets/images/watercolor_museum_objects_1797109090797.jpg',
    plotIdea: 'Тайны города Калинова',
    characters: ['Механик Кулигин', 'Варвара', 'Савел Дикой'],
    setting: 'Старинный сад у калитки',
    annotation:
      'Литературный детектив и путешествие по потайным тропинкам уездного Калинова.',
    pages: [
      {
        chapterTitle: 'Глава I. Находка у каменной лестницы',
        text: 'Под старой берёзой за садовой калиткой Кулигин нашёл медную шкатулку с выгравированной датой «1832» и кованым ключом, перевязанным выцветшей лентой. Никто в городе не знал, кому принадлежала эта тайна до появления купеческих особняков.',
        imageUrl: '/images/objects/gate_key.jpg',
        layout: 'image-right',
      },
    ],
  },
];

export const DIARY_EXAMPLE_BOOKS: DiaryBook[] = [
  {
    id: 'example-dawn-after-storm',
    title: 'Утро над Волгой: письмо в будущее',
    author: 'Елизавета Соколова (пример ученика)',
    annotation:
      'Лирическое продолжение судьбы героев: что если Катерина нашла в себе силы поговорить с Кулигиным и отправиться в родной дом на другом берегу Волги.',
    coverUrl: '/src/assets/images/watercolor_diary_cover_volga_1797109643483.jpg',
    plotIdea: 'Новая судьба Катерины',
    characters: ['Катерина Кабанова', 'Механик Кулигин', 'Варвара'],
    setting: 'Высокий берег Волги и беседка',
    status: 'completed',
    createdAt: '12.04.2026',
    updatedAt: '12.04.2026',
    pages: [
      {
        id: 'ex1-p1',
        chapterTitle: 'Глава I. Свет на бульваре',
        text: 'Когда тучи рассеялись, небо над Волгой стало прозрачно-бирюзовым. Катерина остановилась у деревянной беседки, глядя вниз на лодки. Позади послышались осторожные шаги Кулигина.\n\n— Не губите живой души, Катерина Петровна, — тихо промолвил старик. — За Волгой, в Костроме, у вас есть тётка и родные, а на рассвете отходит первый пароход.',
        imageUrl: '/src/assets/images/watercolor_volga_dawn_hero_1797109088787.jpg',
        imageCaption: 'Утро после грозы над Калиновом',
        imageSize: 'large',
        layout: 'image-top',
      },
      {
        id: 'ex1-p2',
        chapterTitle: 'Глава II. Ключ, оставленный на крыльце',
        text: 'Вернувшись на минуту к садовой калитке, Катерина положила железный ключ на каменную ступеньку — туда, где его первой увидит Варвара. Впервые за долгие месяцы на сердце не было страха перед чужими словами и попрёками.\n\nОна взяла в руки лишь узорчатый платок матери и маленькую тетрадь.',
        imageUrl: '/src/assets/images/watercolor_diary_cover_kalinov_1797109643878.jpg',
        imageCaption: 'Старая садовая калитка на рассвете',
        imageSize: 'medium',
        layout: 'image-left',
      },
      {
        id: 'ex1-p3',
        chapterTitle: 'Эпилог. Новая страница',
        text: 'Пароход отчалил ровно в шесть часов утра. Стоя на верхней палубе, Катерина смотрела, как золотые купола калиновской церкви постепенно тают в золотистой утренней дымке. Впереди открывалась тихая и светлая река — словно чистый лист, на котором предстояло написать собственную жизнь.',
        imageUrl: '/images/objects/volga_river.jpg',
        imageCaption: 'Широкий волжский простор',
        imageSize: 'medium',
        layout: 'image-right',
      },
    ],
  },
  {
    id: 'example-boris-letters',
    title: 'Тетрадь из Кяхты: воспоминания Бориса',
    author: 'Артём Волков (пример ученика)',
    annotation:
      'История событий «Грозы» глазами Бориса Григорьевича — от первых прогулок по Калинову до дороги в далёкую Сибирь.',
    coverUrl: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10__1__6dc665c3.jpeg',
    plotIdea: 'История глазами Бориса',
    characters: ['Борис Григорьевич', 'Катерина Кабанова', 'Савел Дикой'],
    setting: 'Дорога в Москву или в Сибирь',
    status: 'completed',
    createdAt: '05.04.2026',
    updatedAt: '05.04.2026',
    pages: [
      {
        id: 'ex2-p1',
        chapterTitle: 'Страница 1. Чужой среди калиновских улиц',
        text: 'После московской академии Калинов казался мне сонным и суровым. Каждое утро дядюшка Савел Прокофьевич начинал с крика, и я часами стоял у окна своей комнаты, перечитывая старые книги, чтобы не растерять себя в этом доме.',
        imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_15.56.10__1__6dc665c3.jpeg',
        imageCaption: 'Борис Григорьевич у окна',
        imageSize: 'medium',
        layout: 'image-left',
      },
      {
        id: 'ex2-p2',
        chapterTitle: 'Страница 2. Первое письмо',
        text: 'Единственным светом в этом городе стала встреча у волжского оврага. Но смелости пойти против воли дяди мне не хватило — и это стало главным уроком всей моей жизни. В дорогу я взял лишь перо, бумагу и память о честном сердце Катерины.',
        imageUrl: '/images/objects/letter_manuscript.jpg',
        imageCaption: 'Дорожное письмо XIX века',
        imageSize: 'medium',
        layout: 'image-top',
      },
    ],
  },
];

const DIARY_STORAGE_KEY = 'volga_dawn_diary_books_v1';

export function loadDiaryBooks(): DiaryBook[] {
  try {
    const raw = window.localStorage.getItem(DIARY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as DiaryBook[]) : [];
  } catch {
    return [];
  }
}

export function saveDiaryBooks(books: DiaryBook[]): void {
  try {
    window.localStorage.setItem(DIARY_STORAGE_KEY, JSON.stringify(books));
  } catch {
    // Handle storage quota gracefully
  }
}

export function formatRussianDate(date = new Date()): string {
  return date.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function createNewDiaryBook(overrides?: Partial<DiaryBook>): DiaryBook {
  const now = formatRussianDate();
  const id = `book-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    title: 'Моя история у берегов Волги',
    author: 'Юный автор',
    annotation:
      'Авторская книга по мотивам драмы А. Н. Островского «Гроза».',
    coverUrl: DIARY_COVER_OPTIONS[0].imageUrl,
    plotIdea: PLOT_OPTIONS[0],
    characters: ['Катерина Кабанова', 'Механик Кулигин'],
    setting: DIARY_SETTINGS[0],
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    pages: [
      {
        id: `page-${Date.now()}-1`,
        chapterTitle: 'Глава I. Рассвет в Калинове',
        text: '',
        imageUrl: '/src/assets/images/watercolor_volga_dawn_hero_1797109088787.jpg',
        imageCaption: 'Вид на Волгу и уездный город Калинов',
        imageSize: 'medium',
        layout: 'image-top',
      },
    ],
    ...overrides,
  };
}

export function createBookFromTemplate(tpl: DiaryTemplate): DiaryBook {
  const now = formatRussianDate();
  return {
    id: `book-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: tpl.title,
    author: 'Юный автор',
    annotation: tpl.annotation,
    coverUrl: tpl.coverUrl,
    plotIdea: tpl.plotIdea,
    characters: [...tpl.characters],
    setting: tpl.setting,
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    pages: tpl.pages.map((p, idx) => ({
      id: `page-${Date.now()}-${idx + 1}`,
      chapterTitle: p.chapterTitle,
      text: p.text,
      imageUrl: p.imageUrl,
      imageSize: 'medium',
      layout: p.layout,
    })),
  };
}
