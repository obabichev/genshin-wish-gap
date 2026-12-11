export type Lang = 'en' | 'ru';

const LOCALE: Record<Lang, string> = { en: 'en-US', ru: 'ru-RU' };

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
}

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

  return {
    lang,
    plural,
    price: (v) => {
      if (!Number.isFinite(v)) return '∞';
      if (v === 0) return '0';
      if (v < 1) return fixed2.format(v);
      if (v < 100) return fixed1.format(v);
      return int.format(v);
    },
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
      return lang === 'ru' ? `у 1 из ${count(n)} игроков` : `1 in ${count(n)} players`;
    },
  };
}
