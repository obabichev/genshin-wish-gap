/**
 * Long-run share of featured drops for a banner where losing the featured
 * roll guarantees the featured item next time (Genshin's 50/50, 75/25).
 * Markov chain: no-guarantee state wins with `win`; losing moves to the
 * guaranteed state. Stationary featured share = 1 / (2 - win).
 */
export function featuredShareWithGuarantee(win: number): number {
  return 1 / (2 - win);
}

export interface WeaponPathOptions {
  /** Chance that a non-guaranteed 5★ is one of the featured weapons (0.75). */
  featuredChance: number;
  /** Fate points needed for Epitomized Path to guarantee the target. 0 = no path. */
  fatePoints: number;
}

export interface WeaponPathShares {
  /** Share of 5★ drops that are the charted weapon. */
  target: number;
  /** Share of 5★ drops that are the other featured weapon. */
  other: number;
  /** Share of 5★ drops that are standard weapons. */
  standard: number;
}

/**
 * Long-run shares of a weapon banner 5★ when always charting the same weapon.
 * State: (guaranteed featured?, fate points). A fate point is gained for every
 * 5★ that is not the target; reaching `fatePoints` guarantees the target.
 */
export function weaponPathShares({ featuredChance, fatePoints }: WeaponPathOptions): WeaponPathShares {
  const F = Math.max(0, fatePoints);
  const maxF = Math.max(F, 1);
  const idx = (g: number, f: number) => g * (maxF + 1) + f;
  const n = 2 * (maxF + 1);
  let pi = new Array<number>(n).fill(0);
  pi[idx(0, 0)] = 1;
  let share = { target: 0, other: 0, standard: 0 };

  for (let iter = 0; iter < 500; iter++) {
    const next = new Array<number>(n).fill(0);
    const acc = { target: 0, other: 0, standard: 0 };
    for (let g = 0; g <= 1; g++) {
      for (let f = 0; f <= maxF; f++) {
        const p = pi[idx(g, f)];
        if (!p) continue;
        const bump = Math.min(f + 1, maxF);
        if (F > 0 && f >= F) {
          acc.target += p;
          next[idx(0, 0)] += p;
        } else if (g === 1) {
          acc.target += p / 2;
          next[idx(0, 0)] += p / 2;
          acc.other += p / 2;
          next[idx(0, F > 0 ? bump : 0)] += p / 2;
        } else {
          const half = featuredChance / 2;
          acc.target += p * half;
          next[idx(0, 0)] += p * half;
          acc.other += p * half;
          next[idx(0, F > 0 ? bump : 0)] += p * half;
          acc.standard += p * (1 - featuredChance);
          next[idx(1, F > 0 ? bump : 0)] += p * (1 - featuredChance);
        }
      }
    }
    pi = next;
    share = acc;
  }
  return share;
}
