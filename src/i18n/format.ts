import type { PriceModel } from '../model/types';

export type Lang = 'en' | 'ru';

const LOCALE: Record<Lang, string> = { en: 'en-US', ru: 'ru-RU' };
/** Roughly more than everyone who has ever played. */
const MORE_THAN_ALL_PLAYERS = 1e8;

export interface Formatters {
  lang: Lang;
  price: (value: number) => string;
  percent: (p: number) => string;
  copies: (e: number) => string;
  date: (iso: string) => string;
  /** "1 in N players" for a logp price measured in bits. */
  oneIn: (bits: number) => string;
  /** en: [one, other]; ru: [one, few, many]. */
  plural: (n: number, forms: string[]) => string;
  /** A price as a number and a unit that agrees with it ("1 wish", "84 крутки"). */
  cost: (value: number, model: PriceModel) => { value: string; unit: string };
  /** "7.4 versions". */
  versions: (n: number) => string;
  /** A rough duration: "5 days", "4 weeks", "1.5 months", "3 years". */
  duration: (days: number) => string;
}

const WORDS = {
  en: {
    wishes: ['wish', 'wishes'],
    versions: ['version', 'versions'],
    days: ['day', 'days'],
    weeks: ['week', 'weeks'],
    months: ['month', 'months'],
    years: ['year', 'years'],
    logp: 'bits',
    inverse: 'pts',
  },
  ru: {
    wishes: ['крутка', 'крутки', 'круток'],
    versions: ['версия', 'версии', 'версий'],
    days: ['день', 'дня', 'дней'],
    weeks: ['неделя', 'недели', 'недель'],
    months: ['месяц', 'месяца', 'месяцев'],
    years: ['год', 'года', 'лет'],
    logp: 'бит',
    inverse: 'у.е.',
  },
};

export function makeFormatters(lang: Lang): Formatters {
  const locale = LOCALE[lang];
  const num = (opts: Intl.NumberFormatOptions) => new Intl.NumberFormat(locale, opts);
  const int = num({ maximumFractionDigits: 0 });
  const fixed1 = num({ maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const fixed2 = num({ maximumFractionDigits: 2, minimumFractionDigits: 2 });
  const upTo1 = num({ maximumFractionDigits: 1 });
  const compact = num({ notation: 'compact', maximumFractionDigits: 1 });
  const dateFmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

  const plural = (n: number, forms: string[]) => {
    if (lang === 'en') return n === 1 ? forms[0] : forms[1];
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return forms[0];
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
    return forms[2];
  };

  const count = (n: number) => {
    if (n < 10) return upTo1.format(n);
    if (n < 1e6) return int.format(n);
    if (n < 1e12) return compact.format(n);
    return `10^${Math.round(Math.log10(n))}`;
  };

  /** A count with its noun; fractions take the "few" form in Russian ("0,4 крутки") and plural in English. */
  const counted = (n: number, forms: string[]) => {
    const shown = n >= 10 ? Math.round(n) : Math.round(n * 10) / 10;
    const text = n >= 10 ? int.format(shown) : upTo1.format(shown);
    return { text, word: Number.isInteger(shown) ? plural(shown, forms) : forms[1] };
  };
  const words = WORDS[lang];

  const price = (v: number) => {
    if (!Number.isFinite(v)) return '∞';
    if (v === 0) return '0';
    if (v < 1) return fixed2.format(v);
    if (v < 100) return fixed1.format(v);
    return int.format(v);
  };

  return {
    lang,
    plural,
    cost: (v, model) => {
      if (model !== 'wishes') return { value: price(v), unit: words[model] };
      if (!Number.isFinite(v)) return { value: '∞', unit: words.wishes[words.wishes.length - 1] };
      const { text, word } = counted(v, words.wishes);
      return { value: text, unit: word };
    },
    versions: (n) => {
      const { text, word } = counted(n, words.versions);
      return `${text} ${word}`;
    },
    duration: (days) => {
      const [n, forms] =
        days < 14
          ? [Math.round(days), words.days]
          : days < 45
            ? [Math.round(days / 7), words.weeks]
            : days < 730
              ? [days / 30.44, words.months]
              : [days / 365.25, words.years];
      const { text, word } = counted(n, forms);
      return `${text} ${word}`;
    },
    price,
    percent: (p) => {
      if (p >= 0.9995) return '100%';
      if (p === 0) return '0%';
      if (p < 0.001) return `<${upTo1.format(0.1)}%`;
      return `${upTo1.format(p * 100)}%`;
    },
    copies: (e) => num({ maximumFractionDigits: e < 10 ? 2 : 1 }).format(e),
    date: (iso) => {
      if (lang === 'ru') {
        const [y, m, d] = iso.split('-');
        return `${d}.${m}.${y}`;
      }
      return dateFmt.format(new Date(`${iso}T00:00:00Z`));
    },
    oneIn: (bits) => {
      if (!Number.isFinite(bits)) return lang === 'ru' ? 'ни у кого' : 'no players';
      const n = 2 ** bits;
      if (n < 1.05) return lang === 'ru' ? 'почти у всех игроков' : 'almost all players';
      // Rarer than one in all the game's players: the exact number stops meaning anything.
      if (n > MORE_THAN_ALL_PLAYERS) return lang === 'ru' ? 'практически ни у кого' : 'virtually no players';
      return lang === 'ru' ? `у 1 из ${count(n)} игроков` : `1 in ${count(n)} players`;
    },
  };
}
