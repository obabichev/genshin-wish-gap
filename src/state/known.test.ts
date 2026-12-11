import { describe, expect, it } from 'vitest';
import { forgetUnknownItems } from './known';

const known = (id: string) => id === 'furina' || id === 'splendor_of_tranquil_waters';

describe('forgetUnknownItems', () => {
  it('clears a character or weapon the app no longer has, with its copies', () => {
    expect(forgetUnknownItems({ characterId: 'aloy', constellation: 2, weaponId: 'splendor_of_tranquil_waters', refinement: 3 }, known)).toEqual({
      constellation: 0,
      weaponId: 'splendor_of_tranquil_waters',
      refinement: 3,
    });
    expect(forgetUnknownItems({ characterId: 'furina', constellation: 1, weaponId: 'gone', refinement: 5 }, known)).toEqual({
      characterId: 'furina',
      constellation: 1,
      refinement: 1,
    });
  });

  it('keeps known and empty slots as they are', () => {
    const slot = { characterId: 'furina', constellation: 6, refinement: 1 };
    expect(forgetUnknownItems(slot, known)).toBe(slot);
    const empty = { constellation: 0, refinement: 1 };
    expect(forgetUnknownItems(empty, known)).toBe(empty);
  });
});
