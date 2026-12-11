import { describe, expect, it } from 'vitest';
import { decodeSquad, encodeSquad } from './share';

describe('squad share links', () => {
  const squad = {
    name: 'Нация: огонь',
    slots: [
      { characterId: 'mavuika', constellation: 2, weaponId: 'a_thousand_blazing_suns', refinement: 1 },
      { constellation: 0, refinement: 1 },
      { characterId: 'bennett', constellation: 6, weaponId: 'sapwood_blade', refinement: 5 },
      { constellation: 0, refinement: 1 },
    ],
  };

  it('round-trips a squad with Cyrillic name and empty slots', () => {
    expect(decodeSquad(encodeSquad(squad))).toEqual(squad);
  });

  it('produces a URL-safe string', () => {
    expect(encodeSquad(squad)).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('returns null for garbage', () => {
    expect(decodeSquad('%%%not-base64')).toBeNull();
    expect(decodeSquad(btoa('{"x":1}'))).toBeNull();
  });

  it('clamps out-of-range constellations and refinements', () => {
    const code = encodeSquad({ name: 'x', slots: [{ characterId: 'a', constellation: 9, weaponId: 'b', refinement: 0 }] });
    expect(decodeSquad(code)!.slots[0]).toEqual({ characterId: 'a', constellation: 6, weaponId: 'b', refinement: 1 });
  });
});
