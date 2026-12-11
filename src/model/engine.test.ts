import { describe, expect, it } from 'vitest';
import { expectedCopies } from './engine';
import { toDay } from './dates';
import { meanPullsPerDrop, PITY } from './pity';
import { banner, makeConfig, makeData, makeSettings } from './testWorld';

const LAUNCH = toDay('2020-01-01');
const r5c = 1 / meanPullsPerDrop(PITY.char5);
const r5w = 1 / meanPullsPerDrop(PITY.weapon5);
const r4c = 1 / meanPullsPerDrop(PITY.char4);
const lambda = (m: ReturnType<typeof expectedCopies>, id: string) => m.get(id)?.lambda ?? 0;

describe('expectedCopies', () => {
  it('gives the featured 5★ 2/3 of character banner 5★ drops and the standard pool the rest', () => {
    const data = makeData([banner('character', '2020-01-01', '2020-02-12', ['lim5'])]);
    const m = expectedCopies(data, makeConfig(), makeSettings({ weaponShare: 0 }), LAUNCH);
    expect(lambda(m, 'lim5')).toBeCloseTo(42 * r5c * (2 / 3), 9);
    expect(lambda(m, 'std5')).toBeCloseTo(42 * r5c * (1 / 3), 9);
  });

  it('uses the 50/50 win rate that applies on the banner date', () => {
    const config = makeConfig({ rules: [{ from: '2020-01-01', charWin: 1, weaponFatePoints: 0, weaponFeaturedChance: 0.75 }] });
    const data = makeData([banner('character', '2020-01-01', '2020-02-12', ['lim5'])]);
    const m = expectedCopies(data, config, makeSettings({ weaponShare: 0 }), LAUNCH);
    expect(lambda(m, 'lim5')).toBeCloseTo(42 * r5c, 9);
    expect(lambda(m, 'std5')).toBe(0);
  });

  it('splits weapon banner 5★ drops between the two featured weapons and the standard weapons', () => {
    const data = makeData([banner('weapon', '2020-01-01', '2020-02-12', ['limw5a', 'limw5b'])]);
    const m = expectedCopies(data, makeConfig(), makeSettings({ weaponShare: 1 }), LAUNCH);
    expect(lambda(m, 'limw5a')).toBeCloseTo(42 * r5w * 0.4, 9);
    expect(lambda(m, 'limw5b')).toBeCloseTo(42 * r5w * 0.4, 9);
    expect(lambda(m, 'stdw5')).toBeCloseTo(42 * r5w * 0.2, 9);
  });

  it('gives featured 4★ 2/3 of 4★ drops and splits the rest between pool characters and standard weapons', () => {
    const data = makeData([banner('character', '2020-01-01', '2020-02-12', ['lim5'], ['new4'])]);
    const m = expectedCopies(data, makeConfig(), makeSettings({ weaponShare: 0 }), LAUNCH);
    const drops4 = 42 * r4c;
    expect(lambda(m, 'new4')).toBeCloseTo(drops4 * (2 / 3), 9);
    expect(lambda(m, 'pool4')).toBeCloseTo(drops4 * (1 / 6), 9);
    expect(lambda(m, 'stdw4')).toBeCloseTo(drops4 * (1 / 6), 9);
  });

  it('adds a new 4★ to the off-banner pool after its debut banner ends', () => {
    const data = makeData([
      banner('character', '2020-01-01', '2020-01-22', ['lim5'], ['new4']),
      banner('character', '2020-01-22', '2020-02-12', ['lim5b'], ['limw4']),
    ]);
    const m = expectedCopies(data, makeConfig(), makeSettings({ weaponShare: 0 }), LAUNCH);
    const drops4 = 21 * r4c;
    // banner 1: featured; banner 2: in the pool with pool4 (2 characters share 1/6)
    expect(lambda(m, 'new4')).toBeCloseTo(drops4 * (2 / 3) + drops4 * (1 / 12), 9);
  });

  it('ignores chronicled banners: nobody pulls on them', () => {
    const data = makeData([banner('chronicled', '2020-01-01', '2020-02-12', ['lim5', 'limw5a'], ['new4'])]);
    const m = expectedCopies(data, makeConfig(), makeSettings({ weaponShare: 0 }), LAUNCH);
    expect(lambda(m, 'lim5')).toBe(0);
    expect(lambda(m, 'limw5a')).toBe(0);
    expect(lambda(m, 'new4')).toBe(0);
  });

  it('splits standard banner 5★ drops between standard characters and weapons', () => {
    const config = makeConfig({ versions: [{ version: '1.0', start: '2020-01-01', eventFates: 0, standardFates: 42 }] });
    const m = expectedCopies(makeData([]), config, makeSettings(), LAUNCH);
    expect(lambda(m, 'std5')).toBeCloseTo(42 * r5c * 0.5, 9);
    expect(lambda(m, 'stdw5')).toBeCloseTo(42 * r5c * 0.5, 9);
  });

  describe('gifts', () => {
    const gifts = [
      { date: '2020-01-10', options: ['lim5'], permanent: false, note: { en: 'limited', ru: 'limited' } },
      { date: '2020-01-10', options: ['pool4'], permanent: true, note: { en: 'permanent', ru: 'permanent' } },
      { date: '2020-01-10', options: ['lim5b', 'new4'], permanent: false, note: { en: 'choice', ru: 'choice' } },
    ];
    const noIncome = makeConfig({ gifts, versions: [{ version: '1.0', start: '2020-01-01', eventFates: 0, standardFates: 0 }] });

    it('gives a fixed copy to players who were there at the gift date', () => {
      const m = expectedCopies(makeData([]), noIncome, makeSettings(), LAUNCH);
      expect(m.get('lim5')?.fixed).toBe(1);
      expect(m.get('pool4')?.fixed).toBe(1);
    });

    it('still gives permanent gifts to later starters, but not limited ones', () => {
      const m = expectedCopies(makeData([]), noIncome, makeSettings(), toDay('2020-01-20'));
      expect(m.get('lim5')?.fixed ?? 0).toBe(0);
      expect(m.get('pool4')?.fixed).toBe(1);
    });

    it('treats a "choose one" selector as an equal chance for each option', () => {
      const m = expectedCopies(makeData([]), noIncome, makeSettings(), LAUNCH);
      expect(lambda(m, 'lim5b')).toBeCloseTo(0.5, 9);
      expect(lambda(m, 'new4')).toBeCloseTo(0.5, 9);
    });
  });
});
