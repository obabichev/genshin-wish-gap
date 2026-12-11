import type { PriceModel } from '../model/types';

const ru = (opts: Intl.NumberFormatOptions) => new Intl.NumberFormat('ru-RU', opts);
const int = ru({ maximumFractionDigits: 0 });
const compact = ru({ notation: 'compact', maximumFractionDigits: 1 });

export function formatPrice(value: number): string {
  if (!Number.isFinite(value)) return '∞';
  if (value === 0) return '0';
  if (value < 1) return ru({ maximumFractionDigits: 2, minimumFractionDigits: 2 }).format(value);
  if (value < 100) return ru({ maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(value);
  return int.format(value);
}

export function unit(model: PriceModel): string {
  return model === 'logp' ? 'бит' : 'у.е.';
}

/** "1 из N" for a logp price measured in bits. */
export function oneIn(bits: number): string {
  if (!Number.isFinite(bits)) return 'ни у кого';
  const n = 2 ** bits;
  if (n < 1.05) return 'почти у всех';
  if (n < 10) return `у 1 из ${ru({ maximumFractionDigits: 1 }).format(n)}`;
  if (n < 1e6) return `у 1 из ${int.format(n)}`;
  if (n < 1e12) return `у 1 из ${compact.format(n)}`;
  return `у 1 из 10^${Math.round(Math.log10(n))}`;
}

export function formatPercent(p: number): string {
  if (p >= 0.9995) return '100%';
  if (p < 0.001) return p === 0 ? '0%' : '<0,1%';
  return `${ru({ maximumFractionDigits: 1 }).format(p * 100)}%`;
}

export function formatCopies(e: number): string {
  return ru({ maximumFractionDigits: e < 10 ? 2 : 1 }).format(e);
}

export function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}
