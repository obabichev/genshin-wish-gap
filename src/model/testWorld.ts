// Small synthetic game used by unit tests.
import type { Banner, GameConfig, GameData, ModelSettings } from './types';

export function banner(type: Banner['type'], start: string, end: string, featured5: string[], featured4: string[] = []): Banner {
  return { type, name: `${type}-${start}`, start, end, version: '1.0', featured5, featured4 };
}

export function makeConfig(overrides: Partial<GameConfig> = {}): GameConfig {
  return {
    launchDate: '2020-01-01',
    versionDays: 42,
    versions: [{ version: '1.0', start: '2020-01-01', eventFates: 42, standardFates: 0 }],
    rules: [{ from: '2020-01-01', charWin: 0.5, weaponFatePoints: 0, weaponFeaturedChance: 0.75 }],
    standardChars5: [{ id: 'std5', from: '2020-01-01' }],
    standardWeapons5: ['stdw5'],
    standardWeapons4: ['stdw4'],
    launchPool4: ['pool4'],
    gifts: [],
    freeItems: [],
    characterReleases: {},
    constellationSeasons: [],
    ...overrides,
  };
}

export function makeData(banners: Banner[]): GameData {
  return {
    characters: [
      { id: 'std5', name: 'Std5', rarity: 5, element: 'pyro', weapon: 'sword' },
      { id: 'lim5', name: 'Lim5', rarity: 5, element: 'hydro', weapon: 'bow' },
      { id: 'lim5b', name: 'Lim5b', rarity: 5, element: 'geo', weapon: 'bow' },
      { id: 'pool4', name: 'Pool4', rarity: 4, element: 'pyro', weapon: 'sword' },
      { id: 'new4', name: 'New4', rarity: 4, element: 'cryo', weapon: 'sword' },
      { id: 'traveler', name: 'Traveler', rarity: 5, element: 'anemo', weapon: 'sword' },
    ],
    weapons: [
      { id: 'stdw5', name: 'StdW5', rarity: 5, type: 'sword', source: 'wish' },
      { id: 'limw5a', name: 'LimW5a', rarity: 5, type: 'sword', source: 'wish' },
      { id: 'limw5b', name: 'LimW5b', rarity: 5, type: 'bow', source: 'wish' },
      { id: 'stdw4', name: 'StdW4', rarity: 4, type: 'sword', source: 'wish' },
      { id: 'limw4', name: 'LimW4', rarity: 4, type: 'sword', source: 'wish' },
      { id: 'craft4', name: 'Craft4', rarity: 4, type: 'sword', source: 'forging' },
    ],
    banners,
  };
}

export function makeSettings(overrides: Partial<ModelSettings> = {}): ModelSettings {
  return {
    asOf: '2020-02-12', // exactly 42 days after launch
    weaponShare: 0.5,
    extraPullsPerVersion: 0,
    cohortMode: 'veteran',
    cohortStart: '2020-01-01',
    oneTimeShare: 0,
    catchUpDays: 1,
    priceModel: 'logp',
    ...overrides,
  };
}
