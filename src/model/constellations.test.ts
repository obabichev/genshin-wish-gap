import { describe, expect, it } from 'vitest';
import { freeConstellationChances } from './constellations';
import { toDay } from './dates';
import type { ConstellationSeason } from './types';

const season = (start: string, end: string, pool: string[], number = 1): ConstellationSeason => ({ number, start, end, pool });
const chances = (seasons: ConstellationSeason[], owned: Record<string, number>, cohort = '2020-01-01', asOf = '2021-01-01') =>
  freeConstellationChances(seasons, (id) => owned[id] ?? 0, toDay(cohort), toDay(asOf));

describe('freeConstellationChances', () => {
  it('gives the copy to the only pool character a player owns', () => {
    expect(chances([season('2020-02-01', '2020-04-25', ['a', 'b'])], { a: 1 }).get('a')).toBeCloseTo(1, 9);
  });

  it('splits a season between the pool characters a player owns', () => {
    const r = chances([season('2020-02-01', '2020-04-25', ['a', 'b', 'c'])], { a: 1, b: 1, c: 0.5 });
    expect(r.get('a')).toBeCloseTo(1 / 2.5, 9);
    expect(r.get('c')).toBeCloseTo(1 / 3, 9);
  });

  it('never gives one character two copies: later seasons go to the others', () => {
    const seasons = [season('2020-02-01', '2020-04-25', ['a', 'b']), season('2020-04-25', '2020-07-18', ['a', 'b'], 2)];
    const r = chances(seasons, { a: 1, b: 1 });
    expect(r.get('a')).toBeCloseTo(1, 9);
    expect(r.get('b')).toBeCloseTo(1, 9);
  });

  it('only counts seasons the player was there for and that ended by the as-of date', () => {
    const seasons = [season('2020-02-01', '2020-04-25', ['a']), season('2020-04-25', '2020-07-18', ['b'], 2)];
    expect(chances(seasons, { a: 1, b: 1 }, '2020-03-01').has('a')).toBe(false);
    expect(chances(seasons, { a: 1, b: 1 }, '2020-01-01', '2020-06-01').has('b')).toBe(false);
    expect(chances(seasons, { a: 1, b: 1 }, '2020-01-01', '2020-06-01').get('a')).toBeCloseTo(1, 9);
  });
});
