export type PlayGenreFilter = 'Все' | 'Драма' | 'Комедия' | 'Весенняя сказка' | 'Сцены';
export type PlayPeriodFilter = 'all' | 'early' | 'middle' | 'late';
export type PlaySortOrder = 'asc' | 'desc';

export interface PlayCharacterDetail {
  name: string;
  role: string;
  portraitUrl?: string;
  characteristics: string;
  relations: string;
  keyActions: string;
  meaning: string;
}

export interface PlayActDetail {
  title: string;
  summary: string;
  keyEpisodes: string;
  relationChanges: string;
}

export interface PlayDetailItem {
  id: string;
  title: string;
  author: string;
  year: number;
  yearWritten: string;
  yearPublished: string;
  yearStaged: string;
  genre: string;
  genreFilter: Exclude<PlayGenreFilter, 'Все'>;
  actsCount: number;
  actsLabel: string;
  coverUrl: string;
  coverAlt: string;
  setting: string;
  shortAnnotation: string;
  creationHistory: string;
  detailedPlot: string;
  problematics: string;
  mainIdea: string;
  theme: string;
  charactersSummary: string;
  conflict: string;
  composition: string;
  significance: string;
  quote: string;
  quoteAuthor: string;
  wikipediaUrl: string;
  characters: PlayCharacterDetail[];
  acts: PlayActDetail[];
}

export const OSTROVSKY_PORTRAIT_URL =
  '/src/assets/images/portrait_ostrovsky_1797110642986.jpg';

export const OSTROVSKY_BIOGRAPHY = {
  fullName: 'Александр Николаевич Островский',
  dates: '1823–1886',
  title: 'Создатель русского национального театра',
  summary:
    'Великий русский драматург, родоначальник современного русского сценического репертуара. Родившись в московском Замоскворечье и прослужив в судах, он досконально изучил быт, язык и нравственный уклад купечества, чиновничества, провинциального дворянства и актёрской среды. Автор 47 оригинальных пьес, тесно связанный с московским Малым театром («Дом Островского»).',
  highlights: [
    '1823 — рождение в Москве, в купеческо-судебной среде Замоскворечья',
    '1849 — триумфальный литературный дебют комедией «Свои люди — сочтёмся»',
    '1853 — первая постановка пьесы на сцене Малого театра («Не в свои сани не садись»)',
    '1859 — вершина волжского цикла, народная трагедия и драма «Гроза»',
    '1873–1884 — расцвет психологической и театральной драмы («Снегурочка», «Бесприданница», «Таланты и поклонники», «Без вины виноватые»)',
  ],
};
