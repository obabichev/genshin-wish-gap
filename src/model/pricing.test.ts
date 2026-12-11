import { describe, expect, it } from 'vitest';
import { computePrices, priceOf, squadCost } from './pricing';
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

  it('ignores empty slots', () => {
    const table = computePrices(makeData([]), noIncome(), makeSettings());
    expect(squadCost(table, [{ constellation: 0, refinement: 1 }]).total).toBe(0);
  });
});
