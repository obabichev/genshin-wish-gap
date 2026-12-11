import { describe, expect, it } from 'vitest';
import { meanPullsPerDrop, PITY } from './pity';
import { computePrices, priceOf, squadCost } from './pricing';
import { featuredShareWithGuarantee, weaponPathShares } from './shares';
import { banner, makeConfig, makeData, makeSettings } from './testWorld';

const noIncome = (gifts = makeConfig().gifts) =>
  makeConfig({ gifts, freeItems: ['traveler'], versions: [{ version: '1.0', start: '2020-01-01', eventFates: 0, standardFates: 0 }] });

describe('computePrices', () => {
  it('prices k copies as -log2 P(at least k copies) in the logp model', () => {
    const data = makeData([banner('character', '2020-01-01', '2020-02-12', ['lim5'])]);
    const table = computePrices(data, makeConfig(), makeSettings({ weaponShare: 0 }));
    const item = table.items.get('lim5')!;
    expect(priceOf(table, 'lim5', 1)).toBeCloseTo(-Math.log2(item.atLeast[1]), 9);
    expect(priceOf(table, 'lim5', 2)).toBeGreaterThan(priceOf(table, 'lim5', 1));
  });

  it('prices k copies as k / expected copies in the inverse model', () => {
    const data = makeData([banner('character', '2020-01-01', '2020-02-12', ['lim5'])]);
    const table = computePrices(data, makeConfig(), makeSettings({ weaponShare: 0, priceModel: 'inverse' }));
    const e = table.items.get('lim5')!.expected;
    expect(priceOf(table, 'lim5', 3)).toBeCloseTo(3 / e, 9);
  });

  it('prices k copies in wishes as the missing copies times the pulls one copy costs', () => {
    const data = makeData([banner('character', '2020-01-01', '2020-02-12', ['lim5'])]);
    const table = computePrices(data, makeConfig(), makeSettings({ weaponShare: 0, priceModel: 'wishes' }));
    const item = table.items.get('lim5')!;
    const missing = (k: number) => item.atLeast.slice(1, k + 1).reduce((sum, p) => sum + (1 - p), 0);
    expect(priceOf(table, 'lim5', 1)).toBeCloseTo(item.pullsPerCopy * missing(1), 9);
    expect(priceOf(table, 'lim5', 3)).toBeCloseTo(item.pullsPerCopy * missing(3), 9);
  });

  it('charges nothing for a copy everyone owns and the full price for one nobody owns', () => {
    const config = noIncome([{ date: '2020-01-05', options: ['lim5'], permanent: true, note: { en: '', ru: '' } }]);
    const table = computePrices(makeData([]), config, makeSettings({ priceModel: 'wishes' }));
    const item = table.items.get('lim5')!;
    expect(priceOf(table, 'lim5', 1)).toBe(0);
    expect(priceOf(table, 'lim5', 3)).toBeCloseTo(2 * item.pullsPerCopy, 9);
  });

  it('values a copy at what it costs on a rate-up banner under the rules of the as-of date', () => {
    const config = makeConfig({
      rules: [
        { from: '2020-01-01', charWin: 0.5, weaponFatePoints: 0, weaponFeaturedChance: 0.75 },
        { from: '2020-02-01', charWin: 0.55, weaponFatePoints: 1, weaponFeaturedChance: 0.75 },
      ],
    });
    const table = computePrices(makeData([]), config, makeSettings({ asOf: '2020-02-12' }));
    const per = (id: string) => table.items.get(id)!.pullsPerCopy;
    expect(per('lim5')).toBeCloseTo(meanPullsPerDrop(PITY.char5) / featuredShareWithGuarantee(0.55), 9);
    expect(per('std5')).toBeCloseTo(per('lim5'), 9);
    expect(per('limw5a')).toBeCloseTo(meanPullsPerDrop(PITY.weapon5) / weaponPathShares({ featuredChance: 0.75, fatePoints: 1 }).target, 9);
    expect(per('new4')).toBeCloseTo(meanPullsPerDrop(PITY.char4) / (featuredShareWithGuarantee(0.5) / 3), 9);
    expect(per('limw4')).toBeCloseTo(meanPullsPerDrop(PITY.weapon4) / (featuredShareWithGuarantee(0.75) / 5), 9);
    expect(per('lim5')).toBeGreaterThan(85);
    expect(per('lim5')).toBeLessThan(95);
  });

  it('measures free income as the average event pulls of recent versions', () => {
    const config = makeConfig({
      versions: [
        { version: '1.0', start: '2020-01-01', eventFates: 40, standardFates: 0 },
        { version: '1.1', start: '2020-02-01', eventFates: 60, standardFates: 0 },
        { version: '1.2', start: '2020-03-01', eventFates: 1000, standardFates: 0 },
      ],
    });
    const table = computePrices(makeData([]), config, makeSettings({ asOf: '2020-02-12' }));
    expect(table.freePullsPerVersion).toBeCloseTo(50, 9);
  });

  it('adds a free constellation only to players who own the character', () => {
    // Everyone owns lim5 (permanent gift); nobody can pull lim5b. One season with both in the pool.
    const seasons = [{ number: 1, start: '2020-01-10', end: '2020-02-01', pool: ['lim5', 'lim5b'] }];
    const gift = [{ date: '2020-01-05', options: ['lim5'], permanent: true, note: { en: '', ru: '' } }];
    const config = { ...noIncome(gift), constellationSeasons: seasons };
    const table = computePrices(makeData([]), config, makeSettings({ priceModel: 'wishes' }));
    const lim5 = table.items.get('lim5')!;
    expect(lim5.atLeast[2]).toBeCloseTo(1, 9);
    expect(lim5.atLeast[3]).toBeCloseTo(0, 9);
    expect(lim5.expected).toBeCloseTo(2, 9);
    expect(lim5.freeConstellations).toBe(true);
    expect(priceOf(table, 'lim5', 2)).toBe(0);
    expect(table.items.get('lim5b')!.atLeast[1]).toBe(0);
    expect(table.items.get('lim5b')!.atLeast[2]).toBe(0);
  });

  it('makes a guaranteed copy free', () => {
    const config = noIncome([{ date: '2020-01-05', options: ['lim5'], permanent: true, note: { en: '', ru: '' } }]);
    const table = computePrices(makeData([]), config, makeSettings());
    expect(priceOf(table, 'lim5', 1)).toBe(0);
  });

  it('never prices free items: listed free characters and weapons outside wishes', () => {
    const table = computePrices(makeData([]), noIncome(), makeSettings());
    expect(table.items.get('traveler')!.status).toBe('free');
    expect(table.items.get('craft4')!.status).toBe('free');
    expect(priceOf(table, 'traveler', 7)).toBe(0);
    expect(priceOf(table, 'craft4', 5)).toBe(0);
  });

  it('averages ownership over player cohorts in the "all" mode', () => {
    // Only players who were there on day 5 got the limited gift; cohorts start every 30 days.
    const config = noIncome([{ date: '2020-01-05', options: ['lim5'], permanent: false, note: { en: '', ru: '' } }]);
    const table = computePrices(makeData([]), config, makeSettings({ cohortMode: 'all', asOf: '2020-03-01' }));
    expect(table.items.get('lim5')!.atLeast[1]).toBeCloseTo(0.5, 9);
    expect(priceOf(table, 'lim5', 1)).toBeCloseTo(1, 9);
  });

  it('does not count chronicled appearances as banners of an item', () => {
    const data = makeData([
      banner('character', '2020-01-01', '2020-01-20', ['lim5']),
      banner('chronicled', '2020-01-20', '2020-02-10', ['lim5']),
    ]);
    const table = computePrices(data, makeConfig(), makeSettings());
    expect(table.items.get('lim5')!.featuredCount).toBe(1);
    expect(table.items.get('lim5')!.lastFeatured?.date).toBe('2020-01-01');
  });
});

describe('squadCost', () => {
  it('needs constellation + 1 character copies and refinement weapon copies', () => {
    const data = makeData([
      banner('character', '2020-01-01', '2020-02-12', ['lim5']),
      banner('weapon', '2020-01-01', '2020-02-12', ['limw5a', 'limw5b']),
    ]);
    const table = computePrices(data, makeConfig(), makeSettings());
    const cost = squadCost(table, [{ characterId: 'lim5', constellation: 2, weaponId: 'limw5a', refinement: 1 }]);
    expect(cost.slots[0].character).toBeCloseTo(priceOf(table, 'lim5', 3), 9);
    expect(cost.slots[0].weapon).toBeCloseTo(priceOf(table, 'limw5a', 1), 9);
    expect(cost.total).toBeCloseTo(cost.slots[0].character + cost.slots[0].weapon, 9);
  });

  it('also reports how rare the whole squad is, whatever the price model', () => {
    const data = makeData([banner('character', '2020-01-01', '2020-02-12', ['lim5'])]);
    const slots = [{ characterId: 'lim5', constellation: 1, refinement: 1 }];
    const rarity = computePrices(data, makeConfig(), makeSettings({ weaponShare: 0 }));
    const wishes = computePrices(data, makeConfig(), makeSettings({ weaponShare: 0, priceModel: 'wishes' }));
    expect(squadCost(wishes, slots).bits).toBeCloseTo(priceOf(rarity, 'lim5', 2), 9);
    expect(squadCost(wishes, slots).total).toBeCloseTo(priceOf(wishes, 'lim5', 2), 9);
  });

  it('ignores empty slots', () => {
    const table = computePrices(makeData([]), noIncome(), makeSettings());
    expect(squadCost(table, [{ constellation: 0, refinement: 1 }]).total).toBe(0);
  });
});
