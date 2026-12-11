import { describe, expect, it } from 'vitest';
import { migrateState, STORE_VERSION } from './migrate';

describe('migrateState', () => {
  it('moves players from the old default rarity price to wishes', () => {
    const migrated = migrateState({ lang: 'ru', settings: { priceModel: 'logp', weaponShare: 0.3 } }, 1) as {
      lang: string;
      settings: { priceModel: string; weaponShare: number };
    };
    expect(migrated.settings).toEqual({ priceModel: 'wishes', weaponShare: 0.3 });
    expect(migrated.lang).toBe('ru');
  });

  it('keeps a model the player picked on purpose and current states', () => {
    expect(migrateState({ settings: { priceModel: 'inverse' } }, 1)).toEqual({ settings: { priceModel: 'inverse' } });
    expect(migrateState({ settings: { priceModel: 'logp' } }, STORE_VERSION)).toEqual({ settings: { priceModel: 'logp' } });
  });

  it('drops the old date settings, which became versions', () => {
    const migrated = migrateState({ settings: { asOf: '2024-01-01', cohortStart: '2023-01-01', weaponShare: 0.3 } }, 2);
    expect(migrated).toEqual({ settings: { weaponShare: 0.3 } });
  });

  it('survives junk', () => {
    expect(migrateState(null, 1)).toEqual({});
    expect(migrateState({ settings: 5 }, 1)).toEqual({ settings: 5 });
  });
});
