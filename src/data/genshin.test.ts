import { describe, expect, it } from 'vitest';
import { gameData, genshinConfig, INCOME } from './genshin';

const known = new Set([...gameData.characters.map((c) => c.id), ...gameData.weapons.map((w) => w.id)]);

describe('genshin config', () => {
  it('has an explicit income estimate for every version in the banner data (update INCOME after a patch)', () => {
    const missing = genshinConfig.versions.map((v) => v.version).filter((v) => !INCOME[v]);
    expect(missing).toEqual([]);
  });

  it('only references known item ids', () => {
    const ids = [
      ...genshinConfig.standardChars5.map((s) => s.id),
      ...genshinConfig.standardWeapons5,
      ...genshinConfig.standardWeapons4,
      ...genshinConfig.launchPool4,
      ...genshinConfig.gifts.flatMap((g) => g.options),
      ...genshinConfig.freeItems,
      ...Object.keys(genshinConfig.characterReleases),
      ...genshinConfig.constellationSeasons.flatMap((s) => s.pool),
    ];
    expect(ids.filter((id) => !known.has(id))).toEqual([]);
  });

  it('dates character releases by versions that exist', () => {
    const versions = new Set(genshinConfig.versions.map((v) => v.version));
    expect(Object.values(genshinConfig.characterReleases).filter((v) => !versions.has(v))).toEqual([]);
  });

  it('runs free constellation seasons back to back, 12 weeks each', () => {
    const seasons = genshinConfig.constellationSeasons;
    expect(seasons.length).toBeGreaterThan(4);
    for (const [i, s] of seasons.entries()) {
      expect(s.number).toBe(i + 1);
      expect((Date.parse(s.end) - Date.parse(s.start)) / 86_400_000).toBe(84);
      if (i > 0) expect(s.start).toBe(seasons[i - 1].end);
    }
    expect(seasons[4].start).toBe('2026-08-10');
    expect(seasons[4].pool).toHaveLength(34);
  });

  it('leaves out characters removed from the app', () => {
    expect(gameData.characters.some((c) => c.id === 'aloy')).toBe(false);
    expect(gameData.weapons.some((w) => w.id === 'predator')).toBe(false);
  });

  it('has every Traveler element, free and with a Russian name', () => {
    const travelers = gameData.characters.filter((c) => c.id.startsWith('traveler_'));
    expect(travelers.map((c) => c.element).sort()).toEqual(['anemo', 'cryo', 'dendro', 'electro', 'geo', 'hydro', 'pyro']);
    for (const c of travelers) {
      expect(genshinConfig.freeItems).toContain(c.id);
      expect(c.nameRu).toMatch(/^Путешественник \(.+\)$/);
    }
  });

  it('only offers standard 5★ characters in standard selectors that are in the pool by then', () => {
    for (const gift of genshinConfig.gifts.filter((g) => g.note.en.includes('standard 5★'))) {
      const pool = genshinConfig.standardChars5.filter((s) => s.from <= gift.date).map((s) => s.id);
      expect(gift.options.sort()).toEqual(pool.sort());
    }
  });
});
