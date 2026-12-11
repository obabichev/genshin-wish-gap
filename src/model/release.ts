import type { GameConfig, GameData } from './types';

/**
 * When each character became obtainable: the earliest of its first character banner, a free gift,
 * joining the standard pool, or the game launch for the starting roster; an explicit release version wins.
 */
export function characterReleaseDates(data: GameData, config: GameConfig): Map<string, string> {
  const characterIds = new Set(data.characters.map((c) => c.id));
  const dates = new Map<string, string>();
  const seen = (id: string, date: string) => {
    if (!characterIds.has(id)) return;
    const current = dates.get(id);
    if (!current || date < current) dates.set(id, date);
  };
  for (const b of data.banners) {
    if (b.type === 'weapon') continue;
    for (const id of [...b.featured5, ...b.featured4]) seen(id, b.start);
  }
  for (const s of config.standardChars5) seen(s.id, s.from);
  for (const id of [...config.launchPool4, ...config.freeItems]) seen(id, config.launchDate);
  for (const g of config.gifts) for (const id of g.options) seen(id, g.date);
  for (const [id, version] of Object.entries(config.characterReleases)) {
    const start = config.versions.find((v) => v.version === version)?.start;
    if (start && characterIds.has(id)) dates.set(id, start);
  }
  return dates;
}
