import { describe, expect, it } from 'vitest';
import { EXAMPLE_SQUADS } from '../data/examples';
import { gameData, genshinConfig } from '../data/genshin';
import { DEFAULT_SETTINGS } from '../state/defaults';
import { buildPriceExport, exportedSquadCost } from './export';
import { computePrices, squadCost } from './pricing';
import { modelSettings } from './versions';

const settings = modelSettings(DEFAULT_SETTINGS, genshinConfig, gameData);
const exported = buildPriceExport(gameData, genshinConfig, DEFAULT_SETTINGS, '2026-12-13');

describe('price export for the browser extension', () => {
  it('is made for the latest game version', () => {
    expect(exported.version).toBe(gameData.latestVersion);
    expect(exported.generatedAt).toBe('2026-12-13');
  });

  it('lists every character and weapon with a price per number of copies', () => {
    expect(Object.keys(exported.items)).toHaveLength(gameData.characters.length + gameData.weapons.length);
    expect(exported.items.bennett).toMatchObject({ name: 'Bennett', kind: 'character', rarity: 4 });
    expect(exported.items.bennett.prices).toHaveLength(7);
    expect(exported.items.favonius_sword.prices).toHaveLength(5);
  });

  it('gives the same squad prices as the calculator', () => {
    const table = computePrices(gameData, genshinConfig, settings);
    for (const squad of EXAMPLE_SQUADS) {
      expect(exportedSquadCost(exported, squad.slots)).toBeCloseTo(squadCost(table, squad.slots).total, 0);
    }
  });
});
