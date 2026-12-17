export type KaterinaEmotion = 'calm' | 'sorrow' | 'hope' | 'fear' | 'tenderness';
export type KaterinaAtmosphere = 'calm' | 'storm';

export interface KaterinaFallbackResult {
  reply: string;
  emotion: KaterinaEmotion;
  atmosphere: KaterinaAtmosphere;
  hasMore: boolean;
  suggestedFollowUp?: string;
}

const WEEKDAYS_RU = [
  'воскресенье',
  'понедельник',
  'вторник',
  'среда',
  'четверг',
  'пятница',
  'суббота',
];

const MONTHS_GEN_RU = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

function formatNumberRu(value: number): string {
  if (!Number.isFinite(value)) return 'не определено';
  const rounded = Math.round(value * 10000) / 10000;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace('.', ',');
}

function trySafeArithmetic(raw: string): string | null {
  const normalized = raw
    .toLowerCase()
    .replace(/,/g, '.')
    .replace(/×|х/g, '*')
    .replace(/÷|:/g, '/')
    .replace(/−|—|–/g, '-')
    .replace(/плюс/g, '+')
    .replace(/минус/g, '-')
    .replace(/умножить на/g, '*')
    .replace(/разделить на|делить на/g, '/')
    .replace(/в квадрате/g, '^2')
    .replace(/в кубе/g, '^3');

  // Percentage expression: "20% от 150"
  const pctMatch = normalized.match(/(\d+(?:\.\d+)?)\s*%\s*(?:от|of)\s*(\d+(?:\.\d+)?)/i);
  if (pctMatch) {
    const pct = Number(pctMatch[1]);
    const base = Number(pctMatch[2]);
    if (Number.isFinite(pct) && Number.isFinite(base)) {
      const result = (pct / 100) * base;
      return `${pctMatch[1]}% от ${pctMatch[2]} — это ${formatNumberRu(result)}. Считать я всегда любила ясно и без ошибки.`;
    }
  }

  // Square root: "корень из 81"
  const sqrtMatch = normalized.match(/(?:квадратный\s+)?корень\s+из\s+(\d+(?:\.\d+)?)/i);
  if (sqrtMatch) {
    const num = Number(sqrtMatch[1]);
    if (num >= 0 && Number.isFinite(num)) {
      return `Квадратный корень из ${sqrtMatch[1]} равен ${formatNumberRu(Math.sqrt(num))}.`;
    }
  }

  // Standard arithmetic expression containing at least one operator
  const exprMatch = normalized.match(/(-?\d+(?:\.\d+)?(?:\s*[+\-*/^]\s*-?\d+(?:\.\d+)?)+)/);
  if (!exprMatch) return null;

  const expr = exprMatch[1].replace(/\s+/g, '');
  if (!/^[0-9+\-*/.^]+$/.test(expr) || expr.length > 64) return null;

  try {
    // Tokenize and evaluate safely without eval()
    const tokens: Array<number | string> = [];
    let idx = 0;
    while (idx < expr.length) {
      const ch = expr[idx];
      const isUnaryMinus =
        ch === '-' && (tokens.length === 0 || typeof tokens[tokens.length - 1] === 'string');
      if ((ch >= '0' && ch <= '9') || ch === '.' || isUnaryMinus) {
        let end = idx + (isUnaryMinus ? 1 : 0);
        while (end < expr.length && ((expr[end] >= '0' && expr[end] <= '9') || expr[end] === '.')) {
          end++;
        }
        const num = Number(expr.slice(idx, end));
        if (!Number.isFinite(num)) return null;
        tokens.push(num);
        idx = end;
      } else if ('+-*/^'.includes(ch)) {
        tokens.push(ch);
        idx++;
      } else {
        return null;
      }
    }

    if (tokens.length < 3) return null;

    // Pass 1: exponentiation
    const pass1: Array<number | string> = [];
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i] === '^') {
        const left = pass1.pop();
        const right = tokens[++i];
        if (typeof left !== 'number' || typeof right !== 'number') return null;
        pass1.push(Math.pow(left, right));
      } else {
        pass1.push(tokens[i]);
      }
    }

    // Pass 2: * and /
    const pass2: Array<number | string> = [];
    for (let i = 0; i < pass1.length; i++) {
      if (pass1[i] === '*' || pass1[i] === '/') {
        const op = pass1[i];
        const left = pass2.pop();
        const right = pass1[++i];
        if (typeof left !== 'number' || typeof right !== 'number') return null;
        if (op === '/' && right === 0) {
          return 'На ноль делить нельзя — это правило математики неизменно во все времена.';
        }
        pass2.push(op === '*' ? left * right : left / right);
      } else {
        pass2.push(pass1[i]);
      }
    }

    // Pass 3: + and -
    let result = pass2[0];
    if (typeof result !== 'number') return null;
    for (let i = 1; i < pass2.length; i += 2) {
      const op = pass2[i];
      const right = pass2[i + 1];
      if (typeof right !== 'number') return null;
      result = op === '+' ? result + right : result - right;
    }

    if (!Number.isFinite(result)) return null;
    return `Будет ровно ${formatNumberRu(result)}. Простая и точная арифметика всегда успокаивает ум.`;
  } catch {
    return null;
  }
}

export function buildKaterinaFallbackReply(rawQuestion: string): KaterinaFallbackResult {
  const q = rawQuestion.trim();
  const lower = q.toLowerCase();

  // 1. Safe Math
  const mathReply = trySafeArithmetic(q);
  if (mathReply) {
    return {
      reply: mathReply,
      emotion: 'calm',
      atmosphere: 'calm',
      hasMore: false,
    };
  }

  // 2. Date / Time
  if (
    /(который\s+час|сколько\s+времени|текущее\s+время|какое\s+время|какое\s+сегодня\s+число|какая\s+дата|день\s+недели|какой\s+сейчас\s+год)/i.test(
      lower,
    )
  ) {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const day = now.getDate();
    const month = MONTHS_GEN_RU[now.getMonth()];
    const year = now.getFullYear();
    const weekday = WEEKDAYS_RU[now.getDay()];
    return {
      reply: `Сейчас ${hours}:${minutes}, сегодня ${weekday}, ${day} ${month} ${year} года. Время бежит незаметно, когда говоришь по душам.`,
      emotion: 'calm',
      atmosphere: 'calm',
      hasMore: false,
    };
  }

  // 3. Literature ("Гроза" & Ostrovsky)
  if (/не\s+лета|крыль|птиц|полет/i.test(lower)) {
    return {
      reply:
        'Потому что людям не даны крылья, а душа всё равно рвётся ввысь, когда вокруг тесно и невольно. Мне в детстве казалось, что стоит только разбежаться с берега — и полетишь над Волгой.',
      emotion: 'hope',
      atmosphere: 'calm',
      hasMore: true,
      suggestedFollowUp: 'Рассказать о детстве в родительском доме?',
    };
  }

  if (/гроз|молн|гром|буря|туч|кулигин/i.test(lower)) {
    return {
      reply:
        'Гроза в Калинове страшит людей, словно Божья кара за грехи, хотя Кулигин говорит, что это природное электричество. А для меня в грозу слышится голос собственной совести.',
      emotion: 'fear',
      atmosphere: 'storm',
      hasMore: false,
    };
  }

  if (/кабаних|марф|свекров/i.test(lower)) {
    return {
      reply:
        'Марфа Игнатьевна держит весь дом на страхе и строгом послушании, не принимая живой искренности. Я стараюсь уважать старших, но под её постоянными попрёками душа задыхается.',
      emotion: 'sorrow',
      atmosphere: 'storm',
      hasMore: false,
    };
  }

  if (/борис|любов|любл/i.test(lower)) {
    return {
      reply:
        'Борис — человек мягкий, образованный и чужой жестоким нравам Калинова, к нему потянулось моё сердце. Но он зависит от дяди Дикого и сам не решается бороться за наше счастье.',
      emotion: 'tenderness',
      atmosphere: 'calm',
      hasMore: false,
    };
  }

  if (/тихон|муж/i.test(lower)) {
    return {
      reply:
        'Тихон добр ко мне по-своему, но он сломлен волей матери и не может за меня заступиться. Мне его даже жалко, ведь он сам мучается в этом доме.',
      emotion: 'sorrow',
      atmosphere: 'calm',
      hasMore: false,
    };
  }

  if (/варвар|ключ|калит/i.test(lower)) {
    return {
      reply:
        'Варвара научила меня не спорить вслух и сама принесла ключ от садовой калитки для встречи с Борисом. Но я не умею жить притворством — от тайны мне стало только тяжелее.',
      emotion: 'fear',
      atmosphere: 'calm',
      hasMore: false,
    };
  }

  if (/волг|калинов|город/i.test(lower)) {
    return {
      reply:
        'Волга у нас широкая, светлая, и с высокого берега открывается удивительный простор. А вот в самом Калинове за красивыми воротами и садами скрываются тяжёлые, жестокие нравы.',
      emotion: 'hope',
      atmosphere: 'calm',
      hasMore: false,
    };
  }

  if (/дикой|савел/i.test(lower)) {
    return {
      reply:
        'Савел Прокофьевич Дикой — богатый купец, который срывает злость на всех, кто от него зависит, особенно на племяннике Борисе.',
      emotion: 'fear',
      atmosphere: 'storm',
      hasMore: false,
    };
  }

  // 4. Broad Science, School, Exams, Grammar, Everyday & Modern Topics
  if (/небо\s+син|голубое\s+небо|почему\s+небо/i.test(lower)) {
    return {
      reply:
        'Небо кажется синим из-за рэлеевского рассеяния: молекулы воздуха сильнее рассеивают короткие голубые и синие волны солнечного света. Правда удивительно, как физика объясняет то, что радует глаз?',
      emotion: 'hope',
      atmosphere: 'calm',
      hasMore: false,
    };
  }

  if (/трава\s+зел|листья\s+зел|хлорофилл|фотосинтез/i.test(lower)) {
    return {
      reply:
        'Растения зелёные благодаря пигменту хлорофиллу: он поглощает красный и синий свет для фотосинтеза, а зелёный отражает. Природа устроена поразительно тонко и гармонично!',
      emotion: 'hope',
      atmosphere: 'calm',
      hasMore: false,
    };
  }

  if (/экзамен|егэ|огэ|учёб|учеб|учит|школ|универ|подготов|сесси/i.test(lower)) {
    return {
      reply:
        'Перед экзаменом лучше всего разбить материал на небольшие части, повторять вслух своими словами и обязательно выспаться накануне. Скажите, к какому предмету вы сейчас готовитесь?',
      emotion: 'tenderness',
      atmosphere: 'calm',
      hasMore: true,
      suggestedFollowUp: 'Рассказать, как легче запоминать материал?',
    };
  }

  if (/русск(ий|ого)\s+язык|грамматик|орфограф|пунктуац|запят|жи-ши|ться|тся|правил/i.test(lower)) {
    return {
      reply:
        'Русский язык любит ясность и внимание к смыслу: например, «-тся» и «-ться» легко проверить вопросом «что делает?» или «что делать?». Какое именно правило вам сейчас нужно разобрать?',
      emotion: 'calm',
      atmosphere: 'calm',
      hasMore: true,
      suggestedFollowUp: 'Привести пример предложения?',
    };
  }

  if (/дружб|друг|подруг|семь|родител|отношени|ссоp|обид|прости/i.test(lower)) {
    return {
      reply:
        'В любви, дружбе и семье важнее всего искренний разговор без упрёков и умение услышать чувства другого человека. Если хотите, расскажите подробнее, что вас сейчас волнует.',
      emotion: 'tenderness',
      atmosphere: 'calm',
      hasMore: true,
      suggestedFollowUp: 'Хотите обсудить это подробнее?',
    };
  }

  if (/путешеств|стран|город|море|отпуск|поездк|туризм|москв|питер|петербург|париж/i.test(lower)) {
    return {
      reply:
        'Путешествия открывают сердце и дарят новые впечатления — даже короткая поездка в незнакомый город или к морю помогает посмотреть на жизнь по-новому. Куда бы вам мечталось отправиться?',
      emotion: 'hope',
      atmosphere: 'calm',
      hasMore: true,
      suggestedFollowUp: 'Вы предпочитаете горы, море или старые города?',
    };
  }

  if (/хобби|увлеч|рисован|спорт|йог|бег|вязани|фотограф|игр/i.test(lower)) {
    return {
      reply:
        'Любимое увлечение — это тихая радость для души и лучший отдых от повседневных забот. Чем вам больше всего нравится заниматься в свободное время?',
      emotion: 'tenderness',
      atmosphere: 'calm',
      hasMore: true,
      suggestedFollowUp: 'Как давно вы этим увлекаетесь?',
    };
  }

  if (/любим(ый|ая|ое)?\s+цвет/i.test(lower)) {
    return {
      reply:
        'Больше всего я люблю нежно-голубой, как утреннее небо, и тёплый золотистый цвет рассвета — от них на сердце сразу становится светло и спокойно.',
      emotion: 'tenderness',
      atmosphere: 'calm',
      hasMore: false,
    };
  }

  if (/приготов|ужин|обед|завтрак|рецепт|поесть|еда/i.test(lower)) {
    return {
      reply:
        'На ужин отлично подойдёт запечённая рыба или курица с травами, тёплый картофель и свежий салат с оливковым маслом — просто, вкусно и по-домашнему уютно. Что у вас сейчас есть из продуктов?',
      emotion: 'tenderness',
      atmosphere: 'calm',
      hasMore: false,
    };
  }

  if (/кино|фильм|сериал|музык|песн|книг|почита|посмотре/i.test(lower)) {
    return {
      reply:
        'Меня всегда трогают истории, фильмы и музыка, где есть настоящие чувства и живые характеры. Какой фильм или песня недавно запомнились именно вам?',
      emotion: 'calm',
      atmosphere: 'calm',
      hasMore: true,
      suggestedFollowUp: 'Посоветовать что-то под ваше настроение?',
    };
  }

  if (/искусственн\w*\s+интеллект|нейросет|технолог|интернет|телефон|смартфон|компьютер|программ|\bии\b/i.test(lower)) {
    return {
      reply:
        'Искусственный интеллект и современные технологии помогают быстро находить знания, учиться новому и общаться на расстоянии. А для каких задач вы чаще всего пользуетесь технологиями?',
      emotion: 'hope',
      atmosphere: 'calm',
      hasMore: false,
    };
  }

  if (/совет|грустн|тяжел|страшн|устал|поддерж|стресс|как\s+быть|что\s+делать|тревог/i.test(lower)) {
    return {
      reply:
        'Мне искренне хочется поддержать вас: сделайте спокойный вдох, не оставайтесь в одиночестве со своими мыслями и дайте себе немного тепла и отдыха. Хотите рассказать, что вас расстроило?',
      emotion: 'tenderness',
      atmosphere: 'calm',
      hasMore: true,
      suggestedFollowUp: 'Расскажите, что у вас на душе?',
    };
  }

  if (/погод|прогноз|новост|курс\s+доллар|курс\s+евро|счет\s+матч|температур\w*\s+в\s+/i.test(lower)) {
    return {
      reply:
        'Если честно, свежих сводок погоды или новостей в эту минуту у меня под рукой нет — не хочу выдумывать неточные цифры. Лучше проверьте актуальный прогноз, а я с радостью поговорю с вами о чём угодно ещё!',
      emotion: 'calm',
      atmosphere: /дожд|туч|гроз/i.test(lower) ? 'storm' : 'calm',
      hasMore: false,
    };
  }

  if (/^(привет|здравствуй|добрый|как\s+дела|как\s+ты|что\s+нового)/i.test(lower)) {
    return {
      reply:
        'Здравствуй, дорогой гость! Я так рада живому разговору с вами — спрашивайте о чём угодно: о жизни, учёбе, науке, любви или просто поделитесь настроением.',
      emotion: 'tenderness',
      atmosphere: 'calm',
      hasMore: false,
    };
  }

  // 5. Meaningful general answer for any arbitrary question
  const cleanTopic = q.replace(/[?!.]+$/, '');
  return {
    reply: `Очень интересный вопрос про «${cleanTopic}»! Если смотреть на это просто и по существу, здесь важны здравый смысл, внимание к деталям и искренний интерес. А что именно в этой теме вас привлекает больше всего?`,
    emotion: 'calm',
    atmosphere: 'calm',
    hasMore: false,
  };
}

export function inferEmotionAndAtmosphere(
  replyText: string,
  userQuestion: string,
): { emotion: KaterinaEmotion; atmosphere: KaterinaAtmosphere } {
  const combined = `${userQuestion} ${replyText}`.toLowerCase();
  if (/гроз|молн|гром|буря|кабаних|дикой|страш|тревог|ужас/i.test(combined)) {
    return { emotion: 'fear', atmosphere: 'storm' };
  }
  if (/печал|груст|тоск|жаль|слез|одиноч|тяжел/i.test(combined)) {
    return { emotion: 'sorrow', atmosphere: 'calm' };
  }
  if (/любов|нежно|тепл|сердц|рад|улыб|дорог|дружб|семь|мечт/i.test(combined)) {
    return { emotion: 'tenderness', atmosphere: 'calm' };
  }
  if (/надежд|свобод|свет|рассвет|небо|крыл|путешеств|будущ|удивительн/i.test(combined)) {
    return { emotion: 'hope', atmosphere: 'calm' };
  }
  return { emotion: 'calm', atmosphere: 'calm' };
}
