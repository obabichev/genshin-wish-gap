import { describe, expect, it } from 'vitest';
import { computePrices, squadCost } from '../model/pricing';
import { modelSettings } from '../model/versions';
import { DEFAULT_SETTINGS } from '../state/store';
import { EXAMPLE_SQUADS } from './examples';
import { gameData, genshinConfig } from './genshin';

const known = new Set([...gameData.characters.map((c) => c.id), ...gameData.weapons.map((w) => w.id)]);
const table = computePrices(gameData, genshinConfig, modelSettings(DEFAULT_SETTINGS, genshinConfig, gameData));

describe('example squads', () => {
  it('only use items the app knows, weapons that fit the character', () => {
    for (const squad of EXAMPLE_SQUADS) {
      expect(squad.slots).toHaveLength(4);
      for (const slot of squad.slots) {
        expect(known.has(slot.characterId!)).toBe(true);
        expect(known.has(slot.weaponId!)).toBe(true);
        const character = gameData.characters.find((c) => c.id === slot.characterId)!;
        const weapon = gameData.weapons.find((w) => w.id === slot.weaponId)!;
        expect(weapon.type).toBe(character.weapon);
      }
    }
  });

  it('cover every level from free to a whale with the default settings', () => {
    const costs = EXAMPLE_SQUADS.map((s) => squadCost(table, s.slots).total);
    const has = (min: number, max: number) => costs.some((c) => c >= min && c < max);
    expect(has(0, 20)).toBe(true);
    expect(has(20, 150)).toBe(true);
    expect(has(150, 600)).toBe(true);
    expect(has(600, 2000)).toBe(true);
    expect(has(3000, Infinity)).toBe(true);
  });
});
