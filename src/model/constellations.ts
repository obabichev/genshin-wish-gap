import { toDay } from './dates';
import type { ConstellationSeason } from './types';

/**
 * Free constellation seasons ("To Temper Thyself and Journey Far"): each season a player picks one
 * 5★ from the pool that they own and have not picked before, and gets one more copy of it.
 *
 * Returns, for every pool character, the chance that a player who owns it got its free copy.
 * The player is assumed to finish every season that started after they did and ended by `asOf`,
 * and to pick evenly among the eligible characters they own; `ownProb` gives the chance to own each.
 */
export function freeConstellationChances(
  seasons: ConstellationSeason[],
  ownProb: (id: string) => number,
  cohortDay: number,
  asOf: number,
): Map<string, number> {
  const played = seasons.filter((s) => toDay(s.start) >= cohortDay && toDay(s.end) <= asOf).sort((a, b) => a.start.localeCompare(b.start));
  const missed = new Map<string, number>(); // chance the character was not picked yet
  played.forEach((season, picksBefore) => {
    const owned = season.pool.reduce((sum, id) => sum + ownProb(id), 0);
    for (const id of season.pool) {
      // Owned pool characters besides this one, minus the ones already taken in earlier seasons.
      const choices = Math.max(1, 1 + owned - ownProb(id) - picksBefore);
      missed.set(id, (missed.get(id) ?? 1) * (1 - 1 / choices));
    }
  });
  return new Map([...missed].map(([id, m]) => [id, 1 - m]));
}
