export interface LiteraryObjectItem {
  id:
    | 'kabnov_house'
    | 'volga_river'
    | 'gate_key'
    | 'garden_wicket'
    | 'thunderstorm'
    | 'kalinov_church'
    | 'merchant_interior'
    | 'letter_manuscript'
    | 'womens_wear_19c'
    | 'city_kalinov';
  title: string;
  imageUrl: string;
  tags: string[];
  shortDescription: string;
  visualSigns: string[];
  symbolism: string;
  characters: string[];
  quote: string;
  quoteSource: string;
}

export const LITERARY_OBJECTS_CATALOG: LiteraryObjectItem[] = [
  {
    id: 'kabnov_house',
    title: 'Дом Кабановых',
    imageUrl: '/images/objects/kabnov_house.jpg',
    tags: [
      'дом кабановых',
      'дом кабановой',
      'кабаниха',
      'особняк',
      'двор',
      'ворота',
      'тёмное царство',
      'забор',
      'усадьба',
      'семья',
    ],
    shortDescription:
      'Крепкий бревенчатый купеческий дом за высоким глухим забором и запертыми воротами в городе Калинове.',
    visualSigns: [
      'Высокий глухой деревянный забор и массивные ворота',
      'Резные наличники на окнах купеческого сруба',
      'Замкнутое дворовое пространство, отгороженное от улицы',
    ],
    symbolism:
      'Воплощение «тёмного царства», патриархального застоя и домашней неволи, где внешнее благочестие скрывает душевное угнетение.',
    characters: ['Кабаниха', 'Катерина', 'Тихон', 'Варвара'],
    quote: 'Вон у них и ворота заперты, и собаки спущены… Всякий шаг на счету.',
    quoteSource: 'Драма «Гроза», мир купеческой семьи Кабановых',
  },
  {
    id: 'volga_river',
    title: 'Река Волга',
    imageUrl: '/images/objects/volga_river.jpg',
    tags: [
      'волга',
      'река',
      'берег',
      'обрыв',
      'простор',
      'свобода',
      'лодки',
      'вода',
      'пристань',
    ],
    shortDescription:
      'Широкий волжский простор у высокого обрывистого берега с деревянными мостками и лодками на воде.',
    visualSigns: [
      'Широкая водная гладь и дальние лесные берега',
      'Высокий крутой обрыв и деревянные мостки у воды',
      'Рыбацкие лодки, плывущие по течению',
    ],
    symbolism:
      'Символ красоты Божьего мира, душевного простора, воли и одновременно трагического исхода Катерины, уходящей от неволи.',
    characters: ['Катерина', 'Кулигин', 'Кудряш', 'Борис'],
    quote: 'Вид необыкновенный! Красота! Душа радуется.',
    quoteSource: 'Кулигин, действие I, явление 1',
  },
  {
    id: 'gate_key',
    title: 'Ключ от калитки',
    imageUrl: '/images/objects/gate_key.jpg',
    tags: [
      'ключ',
      'ключ от калитки',
      'связка ключей',
      'замок',
      'тайная встреча',
      'запрет',
      'искушение',
    ],
    shortDescription:
      'Старинный кованый железный ключ на бечёвке — предмет, решающий судьбу Катерины.',
    visualSigns: [
      'Кованое железо с фигурной бородкой и круглым кольцом',
      'Грубая пеньковая бечёвка на деревянном столе',
      'Ощущение тайны и запретного порога',
    ],
    symbolism:
      'Знак выбора между страхом греха и жаждой живой любви; момент нравственного перелома, с которого начинается падение прежней жизни Катерины.',
    characters: ['Катерина', 'Варвара', 'Борис'],
    quote: 'Вот ключ! Хочешь, брось его в реку… а не хочешь — так вот он, возьми.',
    quoteSource: 'Варвара и Катерина, действие II, явление 10',
  },
  {
    id: 'garden_wicket',
    title: 'Садовая калитка',
    imageUrl: '/images/objects/garden_wicket.jpg',
    tags: [
      'калитка',
      'садовая калитка',
      'сад',
      'овраг',
      'забор',
      'свидание',
      'борис',
      'сирень',
      'тропинка',
    ],
    shortDescription:
      'Приоткрытая деревянная калитка в дощатом заборе, ведущая через заросший сад к волжскому оврагу.',
    visualSigns: [
      'Дощатая калитка под деревянной перекладиной',
      'Кусты сирени и садовая зелень вдоль забора',
      'Узкая тропинка в густой сад к оврагу',
    ],
    symbolism:
      'Граница между затхлым домостроевским двором и тайной, краткой свободой чувств, обретаемой под покровом ночи.',
    characters: ['Катерина', 'Борис', 'Варвара', 'Кудряш'],
    quote: 'Как стемнеет, выходи в сад, за калитку, в овраг…',
    quoteSource: 'Сцена ночных свиданий, действие III',
  },
  {
    id: 'thunderstorm',
    title: 'Гроза над Волгой',
    imageUrl: '/images/objects/thunderstorm.jpg',
    tags: [
      'гроза',
      'молния',
      'тучи',
      'гром',
      'буря',
      'божья гроза',
      'катерина',
      'стихия',
      'ветер',
      'дождь',
    ],
    shortDescription:
      'Тёмные грозовые тучи над широкой рекой, вспышка молнии и склонённое ветром дерево на берегу.',
    visualSigns: [
      'Тяжёлые свинцово-серые тучи и полоса ливня',
      'Яркий росчерк молнии над речной гладью',
      'Гнущееся от порывистого ветра прибрежное дерево',
    ],
    symbolism:
      'Центральный символ драмы: для Дикого и Кабанихи — кара Божия, для Кулигина — явление природы (электричество), для Катерины — голос собственной совести и предвестие очищения.',
    characters: ['Катерина', 'Дикой', 'Кулигин', 'Барыня', 'Кабаниха'],
    quote: 'Гроза-то нам в наказание посылается, чтобы мы чувствовали!',
    quoteSource: 'Савел Дикой, действие IV, явление 2',
  },
  {
    id: 'kalinov_church',
    title: 'Церковь в Калинове',
    imageUrl: '/images/objects/kalinov_church.jpg',
    tags: [
      'церковь',
      'храм',
      'купола',
      'колокольня',
      'покаяние',
      'молитва',
      'галерея',
      'вера',
    ],
    shortDescription:
      'Белокаменный пятиглавый храм с высокой колокольней и зелёными куполами на берегу Волги.',
    visualSigns: [
      'Пять тёмно-зелёных глав с крестами и шатровая колокольня',
      'Белые стены со сводчатыми окнами и невысокая ограда',
      'Вид на реку за церковным двором',
    ],
    symbolism:
      'Для Катерины храм — место светлой детской веры и искреннего покаяния; в стенах полуразрушенной галереи происходит её всенародная исповедь во время грозы.',
    characters: ['Катерина', 'Кабаниха', 'Тихон', 'Феклуша'],
    quote: 'Бывало, в церковь войду — точно в рай войду… И ангелы поют в столпе света.',
    quoteSource: 'Монолог Катерины о детстве, действие I, явление 7',
  },
  {
    id: 'merchant_interior',
    title: 'Купеческий интерьер',
    imageUrl: '/images/objects/merchant_interior.jpg',
    tags: [
      'интерьер',
      'комната',
      'горница',
      'самовар',
      'иконы',
      'мебель',
      'быт купцов',
      'стол',
      'часы',
      'дом',
    ],
    shortDescription:
      'Старинная купеческая горница с иконой в красном углу, самоваром на вышитой скатерти, буфетом и напольными часами.',
    visualSigns: [
      'Красный угол с иконой, вышитым рушником и лампадой',
      'Латунный самовар на столе под белой кружевной скатертью',
      'Тёмный резной буфет, напольные часы и семейные портреты',
    ],
    symbolism:
      'Устойчивый, размеренный и душный быт замоскворецкого и поволжского купечества, где внешний чинный порядок важнее живых чувств.',
    characters: ['Кабаниха', 'Тихон', 'Катерина', 'Феклуша'],
    quote: 'Маменька, я ведь вам во всём покорен… Как прикажете, так и будет.',
    quoteSource: 'Бытовые сцены в доме Кабановых, действие II',
  },
  {
    id: 'letter_manuscript',
    title: 'Письмо и рукопись',
    imageUrl: '/images/objects/letter_manuscript.jpg',
    tags: [
      'письмо',
      'рукопись',
      'записка',
      'перо',
      'конверт',
      'сургуч',
      'признание',
      'бумага',
      'чернила',
    ],
    shortDescription:
      'Рукописные листы с каллиграфическим почерком, гусиное перо, чернильные следы и запечатанный сургучом конверт.',
    visualSigns: [
      'Сложенные листы плотной бумаги с рукописным текстом XIX века',
      'Очинённое перо и следы чернил на деревянной столешнице',
      'Конверт с красной сургучной печатью',
    ],
    symbolism:
      'Слово, доверенное бумаге: невысказанная вслух тоска, письма и драматическая речь, сохраняющая исповедь души сквозь эпохи.',
    characters: ['Борис', 'Катерина', 'А. Н. Островский'],
    quote: 'Прощай! Не поминай меня лихом… Душа моя болит и рвётся.',
    quoteSource: 'Мотив прощания и исповеди в драме «Гроза»',
  },
  {
    id: 'womens_wear_19c',
    title: 'Женская одежда XIX века',
    imageUrl: '/images/objects/womens_wear_19c.jpg',
    tags: [
      'одежда',
      'костюм',
      'платье',
      'сарафан',
      'платок',
      'шаль',
      'наряд катерины',
      'xix век',
      'кружево',
    ],
    shortDescription:
      'Скромное длинное платье середины XIX века с кружевной отделкой и узорчатой шёлковой шалью с бахромой.',
    visualSigns: [
      'Закрытый ворот и длинные рукава с манжетами',
      'Свободная юбка с кружевной оборкой по подолу',
      'Тёплая узорчатая шаль с бахромой на плечах',
    ],
    symbolism:
      'Скромность, чистота и купеческое достоинство облика Катерины, противопоставленное грубости калиновских нравов.',
    characters: ['Катерина', 'Варвара', 'Кабаниха'],
    quote: 'Платье скромное, да душа-то светлая, как весенний день.',
    quoteSource: 'Историко-бытовой образ героинь Островского',
  },
  {
    id: 'city_kalinov',
    title: 'Город Калинов',
    imageUrl: '/images/objects/city_kalinov.jpg',
    tags: [
      'калинов',
      'город',
      'город калинов',
      'уездный город',
      'волжский городок',
      'нравы',
      'сплетни',
      'бульвар',
      'провинция',
    ],
    shortDescription:
      'Провинциальный волжский город на высоком берегу с деревянными купеческими домами, храмами и пристанью.',
    visualSigns: [
      'Скученные деревянные дома и улочки, спускающиеся к реке',
      'Золотые и синие главы собора над пристанью',
      'Тихий утренний дым и сонная провинциальная панорама',
    ],
    symbolism:
      'Собирательный образ уездной России середины XIX века, где за внешней благостной красотой волжского пейзажа скрываются «жестокие нравы» и власть самодуров.',
    characters: ['Кулигин', 'Дикой', 'Кабаниха', 'Катерина', 'Борис'],
    quote: 'Жестокие нравы, сударь, в нашем городе, жестокие!',
    quoteSource: 'Кулигин, действие I, явление 3',
  },
];

export const POPULAR_OBJECT_CHIPS = [
  { label: 'Дом Кабановых', query: 'Дом Кабановых' },
  { label: 'Ключ от калитки', query: 'Ключ от калитки' },
  { label: 'Садовая калитка', query: 'калитка' },
  { label: 'Гроза над Волгой', query: 'Гроза' },
  { label: 'Река Волга', query: 'Волга' },
  { label: 'Город Калинов', query: 'Калинов' },
  { label: 'Письмо', query: 'Письмо' },
  { label: 'Платок и платье', query: 'одежда' },
];

export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"'.,!?;:()—–-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getWordStem(word: string): string {
  if (word.length <= 4) return word;
  if (word.length <= 6) return word.slice(0, word.length - 1);
  return word.slice(0, word.length - 2);
}

export interface ScoredObjectMatch {
  item: LiteraryObjectItem;
  score: number;
  matchedTerms: string[];
}

export function matchLiteraryObjects(rawQuery: string): ScoredObjectMatch[] {
  const normalized = normalizeSearchText(rawQuery);
  if (!normalized) return [];

  const queryWords = normalized.split(' ').filter((w) => w.length >= 2);
  const queryStems = queryWords.map(getWordStem);

  const results: ScoredObjectMatch[] = [];

  for (const item of LITERARY_OBJECTS_CATALOG) {
    let score = 0;
    const matchedTerms = new Set<string>();

    const normTitle = normalizeSearchText(item.title);
    const normDesc = normalizeSearchText(item.shortDescription);
    const normTags = item.tags.map(normalizeSearchText);
    const normChars = item.characters.map(normalizeSearchText);

    if (normTitle === normalized) {
      score += 120;
      matchedTerms.add(item.title);
    } else if (normTitle.includes(normalized)) {
      score += 80;
      matchedTerms.add(item.title);
    }

    for (const tag of normTags) {
      if (tag === normalized) {
        score += 100;
        matchedTerms.add(tag);
      } else if (tag.includes(normalized) || normalized.includes(tag)) {
        score += 55;
        matchedTerms.add(tag);
      }
    }

    for (let i = 0; i < queryWords.length; i++) {
      const word = queryWords[i];
      const stem = queryStems[i];

      if (normTitle.includes(word) || (stem.length >= 4 && normTitle.includes(stem))) {
        score += 40;
        matchedTerms.add(word);
      }

      for (const tag of normTags) {
        if (tag.includes(word) || (stem.length >= 4 && tag.includes(stem))) {
          score += 30;
          matchedTerms.add(tag);
        }
      }

      for (const ch of normChars) {
        if (ch.includes(word) || (stem.length >= 4 && ch.includes(stem))) {
          score += 22;
          matchedTerms.add(ch);
        }
      }

      if (normDesc.includes(word) || (stem.length >= 4 && normDesc.includes(stem))) {
        score += 14;
      }
    }

    if (score > 0) {
      results.push({
        item,
        score,
        matchedTerms: Array.from(matchedTerms).slice(0, 4),
      });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}
