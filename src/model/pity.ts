/**
 * Pity curve: probability of a drop on the i-th pull since the last drop.
 * p(i) = base                                   for i < softStart
 *      = base + softStep * (i - softStart + 1)  for softStart <= i < hard
 *      = 1                                      for i >= hard
 */
export interface PityCurve {
  base: number;
  softStart: number;
  softStep: number;
  hard: number;
}

/** Community-derived pity curves for Genshin Impact. */
export const PITY = {
  char5: { base: 0.006, softStart: 74, softStep: 0.06, hard: 90 },
  weapon5: { base: 0.007, softStart: 63, softStep: 0.07, hard: 80 },
  char4: { base: 0.051, softStart: 9, softStep: 0.51, hard: 10 },
  weapon4: { base: 0.06, softStart: 9, softStep: 0.6, hard: 10 },
} satisfies Record<string, PityCurve>;

export function dropChanceAt(curve: PityCurve, pull: number): number {
  if (pull >= curve.hard) return 1;
  if (pull < curve.softStart) return curve.base;
  return Math.min(1, curve.base + curve.softStep * (pull - curve.softStart + 1));
}

/** Expected number of pulls between drops (the inverse of the consolidated rate). */
export function meanPullsPerDrop(curve: PityCurve): number {
  let survive = 1;
  let mean = 0;
  for (let i = 1; i <= curve.hard; i++) {
    const p = dropChanceAt(curve, i);
    mean += i * survive * p;
    survive *= 1 - p;
    if (survive <= 0) break;
  }
  return mean;
}
