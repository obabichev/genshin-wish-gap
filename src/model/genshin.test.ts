// Sanity checks of the model on the real Genshin data: the qualitative rules
// from the original idea must hold.
import { describe, expect, it } from 'vitest';
import { gameData, genshinConfig } from '../data/genshin';
import { computePrices, priceOf } from './pricing';
import type { ModelSettings } from './types';

const settings: ModelSettings = {
  asOf: '2026-12-11',
  weaponShare: 0.5,
  extraPullsPerVersion: 0,
  cohortMode: 'all',
  cohortStart: '2020-09-28',
  oneTimeShare: 0.25,
  catchUpDays: 180,
  priceModel: 'logp',
};

const started = performance.now();
const table = computePrices(gameData, genshinConfig, settings);
const elapsed = performance.now() - started;

const featured5 = (id: string) => gameData.banners.filter((b) => b.type === 'character' && b.featured5.includes(id));
const latestNew4 = (() => {
  const debut = new Map<string, string>();
  for (const b of gameData.banners)
    if (b.type === 'character') for (const id of b.featured4) if (!debut.has(id)) debut.set(id, b.start);
  return [...debut.entries()].filter(([, d]) => d < settings.asOf).sort((a, b) => b[1].localeCompare(a[1]))[0][0];
})();

describe('model on real Genshin data', () => {
  it('computes fast enough for the browser', () => {
    expect(elapsed).toBeLessThan(3000);
  });

  it('old 4★ are cheaper than the newest 4★', () => {
    expect(priceOf(table, 'bennett', 1)).toBeLessThan(priceOf(table, latestNew4, 1));
  });

  it('standard 5★ are cheaper than a limited 5★ that ran once', () => {
    const once = gameData.characters.filter((c) => c.rarity === 5 && featured5(c.id).length === 1 && !genshinConfig.standardChars5.some((s) => s.id === c.id));
    expect(once.length).toBeGreaterThan(0);
    for (const c of once) expect(priceOf(table, 'diluc', 1)).toBeLessThan(priceOf(table, c.id, 1));
  });

  it('a limited 5★ with many reruns is cheaper than one with a single banner', () => {
    expect(featured5('venti').length).toBeGreaterThan(2);
    const once = gameData.characters.find((c) => c.rarity === 5 && featured5(c.id).length === 1 && featured5(c.id)[0].start > '2025-01-01')!;
    expect(priceOf(table, 'venti', 1)).toBeLessThan(priceOf(table, once.id, 1));
  });

  it('higher constellations cost more', () => {
    for (let c = 1; c < 7; c++) expect(priceOf(table, 'raiden_shogun', c + 1)).toBeGreaterThan(priceOf(table, 'raiden_shogun', c));
  });

  it('every featured id is known', () => {
    for (const b of gameData.banners) for (const id of [...b.featured5, ...b.featured4]) expect(table.items.has(id)).toBe(true);
  });
});
