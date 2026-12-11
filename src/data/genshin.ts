// Hand-maintained Genshin Impact facts that are not part of the paimon.moe data.
// Update `versions` (and, rarely, the other lists) after each patch.
import paimon from './generated/paimon.json';
import type { GameConfig, GameData, VersionIncome } from '../model/types';

export const gameData = paimon as GameData & { latestVersion: string; generatedAt: string; source: string };

/** Version start dates come from the banner data; income is set per version below. */
const versionStarts: Record<string, string> = {};
for (const b of gameData.banners) {
  if (b.version && (!versionStarts[b.version] || b.start < versionStarts[b.version])) versionStarts[b.version] = b.start;
}

/**
 * Free Intertwined / Acquaint Fates per version for a F2P player.
 * Values are rough community estimates (see `note`), refine as better data appears.
 */
const INCOME: Record<string, { event: number; standard: number; note?: string }> = {
  '1.0': { event: 70, standard: 15, note: 'launch: AR rewards, many one-time sources' },
};
const DEFAULT_INCOME = (version: string) => {
  const major = Number(version.split('.')[0]);
  if (major <= 1) return { event: 58, standard: 8 };
  if (major <= 3) return { event: 63, standard: 8 };
  if (major === 4) return { event: 68, standard: 8 };
  return { event: 75, standard: 8 };
};

export const versions: VersionIncome[] = Object.entries(versionStarts)
  .sort((a, b) => a[1].localeCompare(b[1]))
  .map(([version, start]) => {
    const inc = INCOME[version] ?? DEFAULT_INCOME(version);
    return { version, start, eventFates: inc.event, standardFates: inc.standard, note: inc.note };
  });

export const genshinConfig: GameConfig = {
  launchDate: '2020-09-28',
  versionDays: 42,
  versions,
  rules: [
    { from: '2020-09-28', charWin: 0.5, weaponFatePoints: 0, weaponFeaturedChance: 0.75 },
    // 2.0: Epitomized Path, 2 fate points
    { from: '2021-07-21', charWin: 0.5, weaponFatePoints: 2, weaponFeaturedChance: 0.75 },
    // 5.0: Capturing Radiance (~55% effective 50/50), Epitomized Path needs 1 fate point
    { from: '2024-08-28', charWin: 0.55, weaponFatePoints: 1, weaponFeaturedChance: 0.75 },
  ],
  standardChars5: [
    { id: 'diluc', from: '2020-09-28' },
    { id: 'jean', from: '2020-09-28' },
    { id: 'keqing', from: '2020-09-28' },
    { id: 'mona', from: '2020-09-28' },
    { id: 'qiqi', from: '2020-09-28' },
    { id: 'tighnari', from: '2022-09-28' },
    { id: 'dehya', from: '2023-04-12' },
    { id: 'yumemizuki_mizuki', from: '2025-03-26' },
  ],
  standardWeapons5: [
    'amos_bow',
    'skyward_harp',
    'lost_prayer_to_the_sacred_winds',
    'skyward_atlas',
    'primordial_jade_winged-spear',
    'skyward_spine',
    'wolfs_gravestone',
    'skyward_pride',
    'skyward_blade',
    'aquila_favonia',
  ],
  standardWeapons4: [
    'rust',
    'sacrificial_bow',
    'the_stringless',
    'favonius_warbow',
    'eye_of_perception',
    'sacrificial_fragments',
    'the_widsith',
    'favonius_codex',
    'favonius_lance',
    'dragons_bane',
    'rainslasher',
    'sacrificial_greatsword',
    'the_bell',
    'favonius_greatsword',
    'lions_roar',
    'sacrificial_sword',
    'the_flute',
    'favonius_sword',
  ],
  launchPool4: ['barbara', 'beidou', 'bennett', 'chongyun', 'fischl', 'ningguang', 'razor', 'sucrose', 'xiangling', 'xingqiu', 'noelle'],
  gifts: [
    { date: '2020-09-28', options: ['amber'], permanent: true, note: 'Пролог' },
    { date: '2020-09-28', options: ['kaeya'], permanent: true, note: 'Пролог' },
    { date: '2020-09-28', options: ['lisa'], permanent: true, note: 'Пролог' },
    { date: '2020-09-28', options: ['noelle'], permanent: true, note: 'Молитва новичка' },
    { date: '2020-09-28', options: ['barbara'], permanent: true, note: 'Бесплатно для всех' },
    { date: '2020-09-28', options: ['xiangling'], permanent: true, note: 'Витая бездна 1-3' },
    { date: '2021-09-01', options: ['aloy'], permanent: false, note: 'Подарок 2.1–2.2' },
  ],
  freeItems: [
    'traveler_anemo',
    'traveler_geo',
    'traveler_electro',
    'traveler_dendro',
    'traveler_hydro',
    'traveler_pyro',
  ],
};
