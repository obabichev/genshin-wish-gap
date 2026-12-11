import { describe, expect, it } from 'vitest';
import { featuredShareWithGuarantee, weaponPathShares } from './shares';

describe('featuredShareWithGuarantee', () => {
  it('is 2/3 for a 50/50 with guarantee', () => {
    expect(featuredShareWithGuarantee(0.5)).toBeCloseTo(2 / 3, 9);
  });

  it('is 1 when the featured item always wins', () => {
    expect(featuredShareWithGuarantee(1)).toBe(1);
  });

  it('is 0.8 for the 75/25 split of the weapon banner', () => {
    expect(featuredShareWithGuarantee(0.75)).toBeCloseTo(0.8, 9);
  });
});

describe('weaponPathShares', () => {
  it('splits featured evenly without Epitomized Path', () => {
    const s = weaponPathShares({ featuredChance: 0.75, fatePoints: 0 });
    expect(s.target).toBeCloseTo(0.4, 6);
    expect(s.other).toBeCloseTo(0.4, 6);
    expect(s.standard).toBeCloseTo(0.2, 6);
  });

  it('matches the hand-solved chain with 1 fate point', () => {
    const s = weaponPathShares({ featuredChance: 0.75, fatePoints: 1 });
    expect(s.target).toBeCloseTo(1 / 1.625, 6);
    expect(s.other).toBeCloseTo(0.375 / 1.625, 6);
    expect(s.standard).toBeCloseTo(0.25 / 1.625, 6);
  });

  it('gives the target more with 2 fate points than without path, less than with 1', () => {
    const none = weaponPathShares({ featuredChance: 0.75, fatePoints: 0 }).target;
    const two = weaponPathShares({ featuredChance: 0.75, fatePoints: 2 }).target;
    const one = weaponPathShares({ featuredChance: 0.75, fatePoints: 1 }).target;
    expect(two).toBeGreaterThan(none);
    expect(two).toBeLessThan(one);
  });

  it('always sums to 1', () => {
    const s = weaponPathShares({ featuredChance: 0.75, fatePoints: 2 });
    expect(s.target + s.other + s.standard).toBeCloseTo(1, 9);
  });
});
