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

  it('formats wishes as whole pulls with a matching unit', () => {
    expect(en.cost(83.6, 'wishes')).toEqual({ value: '84', unit: 'wishes' });
    expect(en.cost(1.04, 'wishes')).toEqual({ value: '1', unit: 'wish' });
    expect(en.cost(0.43, 'wishes')).toEqual({ value: '0.4', unit: 'wishes' });
    expect(en.cost(1234.4, 'wishes')).toEqual({ value: '1,234', unit: 'wishes' });
    expect(en.cost(0, 'wishes')).toEqual({ value: '0', unit: 'wishes' });
    expect(ru.cost(84, 'wishes')).toEqual({ value: '84', unit: 'крутки' });
    expect(ru.cost(81, 'wishes')).toEqual({ value: '81', unit: 'крутка' });
    expect(ru.cost(90, 'wishes')).toEqual({ value: '90', unit: 'круток' });
    expect(ru.cost(0.43, 'wishes')).toEqual({ value: '0,4', unit: 'крутки' });
    expect(ru.cost(1234.4, 'wishes').value).toBe('1\u00a0234');
  });

  it('formats the other price models', () => {
    expect(en.cost(3.79, 'logp')).toEqual({ value: '3.8', unit: 'bits' });
    expect(ru.cost(3.79, 'logp')).toEqual({ value: '3,8', unit: 'бит' });
    expect(en.cost(0.5, 'inverse')).toEqual({ value: '0.50', unit: 'pts' });
    expect(en.cost(Infinity, 'inverse').value).toBe('∞');
  });

  it('counts versions, fractional ones too', () => {
    expect(en.versions(7.43)).toBe('7.4 versions');
    expect(en.versions(1)).toBe('1 version');
    expect(ru.versions(7.43)).toBe('7,4 версии');
    expect(ru.versions(5)).toBe('5 версий');
    expect(ru.versions(2)).toBe('2 версии');
    expect(ru.versions(21)).toBe('21 версия');
  });

  it('turns days into a rough duration', () => {
    expect(en.duration(5)).toBe('5 days');
    expect(en.duration(1)).toBe('1 day');
    expect(en.duration(25)).toBe('4 weeks');
    expect(en.duration(122)).toBe('4 months');
    expect(en.duration(46)).toBe('1.5 months');
    expect(en.duration(1100)).toBe('3 years');
    expect(ru.duration(122)).toBe('4 месяца');
    expect(ru.duration(46)).toBe('1,5 месяца');
    expect(ru.duration(25)).toBe('4 недели');
    expect(ru.duration(5)).toBe('5 дней');
    expect(ru.duration(1100)).toBe('3 года');
    expect(ru.duration(2000)).toBe('5,5 года');
    expect(ru.duration(1830)).toBe('5 лет');
  });

  it('turns bits into "1 in N" in both languages', () => {
    expect(en.oneIn(0)).toBe('almost all players');
    expect(en.oneIn(Infinity)).toBe('no players');
    expect(ru.oneIn(0)).toBe('почти у всех игроков');
    expect(en.oneIn(Math.log2(171))).toBe('1 in 171 players');
    expect(ru.oneIn(Math.log2(171))).toBe('у 1 из 171 игроков');
    // More than there are players: the number stops meaning anything.
    expect(en.oneIn(Math.log2(3e8))).toBe('virtually no players');
    expect(ru.oneIn(Math.log2(3e8))).toBe('практически ни у кого');
    expect(en.oneIn(Math.log2(5e7))).toBe('1 in 50M players');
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
