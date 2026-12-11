import { describe, expect, it } from 'vitest';
import { makeFormatters } from './format';

const en = makeFormatters('en');
const ru = makeFormatters('ru');

describe('formatters', () => {
  it('formats prices with the locale decimal separator', () => {
    expect(en.price(1.94)).toBe('1.9');
    expect(ru.price(1.94)).toBe('1,9');
    expect(en.price(0.104)).toBe('0.10');
    expect(en.price(Infinity)).toBe('∞');
    expect(en.price(0)).toBe('0');
  });

  it('turns bits into "1 in N" in both languages', () => {
    expect(en.oneIn(0)).toBe('almost all players');
    expect(en.oneIn(Infinity)).toBe('no players');
    expect(ru.oneIn(0)).toBe('почти у всех игроков');
    expect(en.oneIn(Math.log2(171))).toBe('1 in 171 players');
    expect(ru.oneIn(Math.log2(171))).toBe('у 1 из 171 игроков');
  });

  it('uses Russian plural forms', () => {
    expect(ru.plural(1, ['отряд', 'отряда', 'отрядов'])).toBe('отряд');
    expect(ru.plural(3, ['отряд', 'отряда', 'отрядов'])).toBe('отряда');
    expect(ru.plural(11, ['отряд', 'отряда', 'отрядов'])).toBe('отрядов');
    expect(en.plural(1, ['squad', 'squads'])).toBe('squad');
    expect(en.plural(2, ['squad', 'squads'])).toBe('squads');
  });

  it('formats dates per locale', () => {
    expect(ru.date('2026-12-03')).toBe('03.12.2026');
    expect(en.date('2026-12-03')).toBe('Dec 3, 2026');
  });

  it('formats percentages', () => {
    expect(en.percent(0.266)).toBe('26.6%');
    expect(ru.percent(0.266)).toBe('26,6%');
    expect(en.percent(0.0001)).toBe('<0.1%');
  });
});
