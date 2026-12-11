import { describe, expect, it } from 'vitest';
import { meanPullsPerDrop, PITY } from './pity';

describe('meanPullsPerDrop', () => {
  it('is 1/p for a flat rate with very far hard pity', () => {
    expect(meanPullsPerDrop({ base: 0.5, softStart: 1000, softStep: 0, hard: 1000 })).toBeCloseTo(2, 6);
  });

  it('equals hard pity when the base rate is zero', () => {
    expect(meanPullsPerDrop({ base: 0, softStart: 1000, softStep: 0, hard: 10 })).toBeCloseTo(10, 9);
  });

  it('matches the community consolidated value for the character banner 5★ (~62.3 pulls)', () => {
    expect(meanPullsPerDrop(PITY.char5)).toBeCloseTo(62.3, 1);
  });

  it('matches the community consolidated value for the weapon banner 5★ (~53-54 pulls)', () => {
    const mean = meanPullsPerDrop(PITY.weapon5);
    expect(mean).toBeGreaterThan(52.5);
    expect(mean).toBeLessThan(54.5);
  });

  it('gives a 4★ every ~7.5-7.8 pulls on the character banner (consolidated ~13%)', () => {
    const mean = meanPullsPerDrop(PITY.char4);
    expect(mean).toBeGreaterThan(7.4);
    expect(mean).toBeLessThan(7.9);
  });
});
