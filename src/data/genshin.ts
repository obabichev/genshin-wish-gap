// Hand-maintained Genshin Impact facts that are not part of the paimon.moe data.
// Update `versions` (and, rarely, the other lists) after each patch.
import paimon from './generated/paimon.json';
import type { Character, GameConfig, GameData, Localized, VersionIncome } from '../model/types';

/** Characters the game has but paimon.moe does not list yet; the paimon.moe entry wins once it appears. */
const EXTRA_CHARACTERS: Character[] = [
  { id: 'traveler_cryo', name: 'Traveler (Cryo)', nameRu: 'Путешественник (Крио)', rarity: 5, element: 'cryo', weapon: 'sword' },
];

/** Characters left out of the app on purpose: Aloy is a crossover character nobody plays. */
const REMOVED_CHARACTERS = new Set(['aloy']);

const generated = paimon as GameData & { latestVersion: string; generatedAt: string; source: string };
export const gameData: typeof generated = {
  ...generated,
  characters: [...generated.characters, ...EXTRA_CHARACTERS.filter((x) => !generated.characters.some((c) => c.id === x.id))].filter(
    (c) => !REMOVED_CHARACTERS.has(c.id),
  ),
};

/** Version start dates come from the banner data; income is set per version below. */
const versionStarts: Record<string, string> = {};
for (const b of gameData.banners) {
  if (b.version && (!versionStarts[b.version] || b.start < versionStarts[b.version])) versionStarts[b.version] = b.start;
}

export interface Income {
  /** Intertwined Fate equivalents: primogems / 160 + Intertwined Fates. */
  event: number;
  /** Acquaint Fates. */
  standard: number;
  note?: Localized;
}

/** Acquaint Fates per version where no per-version tally is available. */
const STANDARD_DEFAULT = 12;

/**
 * Free F2P income per version, including exploration, quests, events, endgame,
 * codes, compensation and Paimon's Bargains; excluding Welkin and the paid BP.
 * Source: "Genshin Bookkeeping" by sectoidfodder as charted by AstraVoy
 * (https://astravoy.net/genshin/pull-income), retrieved 2026-12-11.
 * Acquaint Fates are tallied only for 6.5+; older versions use STANDARD_DEFAULT.
 * Add a line for every new version (a test fails otherwise).
 */
export const INCOME: Record<string, Income> = {
  '1.0': { event: 92, standard: STANDARD_DEFAULT },
  '1.1': { event: 69, standard: STANDARD_DEFAULT },
  '1.2': { event: 69, standard: STANDARD_DEFAULT },
  '1.3': { event: 66, standard: STANDARD_DEFAULT },
  '1.4': { event: 60, standard: STANDARD_DEFAULT },
  '1.5': { event: 61, standard: STANDARD_DEFAULT },
  '1.6': { event: 69, standard: STANDARD_DEFAULT },
  '2.0': { event: 86, standard: STANDARD_DEFAULT },
  '2.1': { event: 95, standard: STANDARD_DEFAULT },
  '2.2': { event: 68, standard: STANDARD_DEFAULT },
  '2.3': { event: 74, standard: STANDARD_DEFAULT },
  '2.4': { event: 83, standard: STANDARD_DEFAULT },
  '2.5': { event: 56, standard: STANDARD_DEFAULT },
  '2.6': { event: 101, standard: STANDARD_DEFAULT },
  '2.7': { event: 57, standard: STANDARD_DEFAULT },
  '2.8': { event: 68, standard: STANDARD_DEFAULT },
  '3.0': { event: 88, standard: STANDARD_DEFAULT },
  '3.1': { event: 93, standard: STANDARD_DEFAULT },
  '3.2': { event: 61, standard: STANDARD_DEFAULT },
  '3.3': { event: 69, standard: STANDARD_DEFAULT },
  '3.4': { event: 87, standard: STANDARD_DEFAULT },
  '3.5': { event: 78, standard: STANDARD_DEFAULT },
  '3.6': { event: 76, standard: STANDARD_DEFAULT },
  '3.7': { event: 55, standard: STANDARD_DEFAULT },
  '3.8': { event: 61, standard: STANDARD_DEFAULT },
  '4.0': { event: 88, standard: STANDARD_DEFAULT },
  '4.1': { event: 100, standard: STANDARD_DEFAULT },
  '4.2': { event: 85, standard: STANDARD_DEFAULT },
  '4.3': { event: 63, standard: STANDARD_DEFAULT },
  '4.4': { event: 89, standard: STANDARD_DEFAULT },
  '4.5': { event: 56, standard: STANDARD_DEFAULT },
  '4.6': { event: 69, standard: STANDARD_DEFAULT },
  '4.7': { event: 67, standard: STANDARD_DEFAULT },
  '4.8': { event: 74, standard: STANDARD_DEFAULT },
  '5.0': { event: 131, standard: STANDARD_DEFAULT },
  '5.1': { event: 70, standard: STANDARD_DEFAULT },
  '5.2': { event: 92, standard: STANDARD_DEFAULT },
  '5.3': { event: 87, standard: STANDARD_DEFAULT },
  '5.4': { event: 59, standard: STANDARD_DEFAULT },
  '5.5': { event: 84, standard: STANDARD_DEFAULT },
  '5.6': { event: 61, standard: STANDARD_DEFAULT },
  '5.7': { event: 62, standard: STANDARD_DEFAULT },
  '5.8': { event: 78, standard: STANDARD_DEFAULT },
  '6.0': { event: 125, standard: STANDARD_DEFAULT },
  '6.1': { event: 67, standard: STANDARD_DEFAULT },
  '6.2': { event: 72, standard: STANDARD_DEFAULT },
  '6.3': { event: 111, standard: STANDARD_DEFAULT },
  '6.4': { event: 64, standard: STANDARD_DEFAULT },
  '6.5': { event: 79, standard: 16 },
  '6.6': { event: 68, standard: 12 },
  '6.7': { event: 83, standard: 16 },
  '7.0': { event: 102, standard: 20 },
  '7.1': { event: 89, standard: 12, note: { en: 'estimate', ru: 'оценка' } },
  '7.2': { event: 90, standard: 16, note: { en: 'estimate', ru: 'оценка' } },
};

/** Fallback for a version without an INCOME line: average of the last 4 known versions. */
function fallbackIncome(): Income {
  const last = Object.values(INCOME).slice(-4);
  const avg = (f: (i: Income) => number) => Math.round(last.reduce((a, i) => a + f(i), 0) / last.length);
  return { event: avg((i) => i.event), standard: avg((i) => i.standard), note: { en: 'no data, average of recent versions', ru: 'нет данных, среднее последних версий' } };
}

export const versions: VersionIncome[] = Object.entries(versionStarts)
  .sort((a, b) => a[1].localeCompare(b[1]))
  .map(([version, start]) => {
    const inc = INCOME[version] ?? fallbackIncome();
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
    { date: '2020-09-28', options: ['amber'], permanent: true, note: { en: 'Prologue', ru: 'Пролог' } },
    { date: '2020-09-28', options: ['kaeya'], permanent: true, note: { en: 'Prologue', ru: 'Пролог' } },
    { date: '2020-09-28', options: ['lisa'], permanent: true, note: { en: 'Prologue', ru: 'Пролог' } },
    { date: '2020-09-28', options: ['noelle'], permanent: true, note: { en: 'Beginners’ Wish', ru: 'Молитва новичка' } },
    { date: '2020-09-28', options: ['barbara'], permanent: true, note: { en: 'Free for everyone', ru: 'Бесплатно для всех' } },
    { date: '2020-09-28', options: ['xiangling'], permanent: true, note: { en: 'Spiral Abyss 1-3', ru: 'Витая бездна 1-3' } },
    { date: '2020-11-27', options: ['fischl'], permanent: false, note: { en: 'Unreconciled Stars event (1.1)', ru: 'Ивент «Невоссоединённые звёзды» (1.1)' } },
    // Lantern Rite "choose a Liyue 4★". Only the 5.3 list is confirmed; the others are approximate.
    {
      date: '2022-01-21',
      options: ['xiangling', 'xingqiu', 'beidou', 'ningguang', 'chongyun', 'xinyan', 'yanfei', 'yun_jin'],
      permanent: false,
      note: { en: 'Lantern Rite 2.4 (approximate list)', ru: 'Праздник морских фонарей 2.4 (состав примерный)' },
    },
    {
      date: '2023-01-18',
      options: ['xiangling', 'xingqiu', 'beidou', 'ningguang', 'chongyun', 'xinyan', 'yanfei', 'yun_jin'],
      permanent: false,
      note: { en: 'Lantern Rite 3.4 (approximate list)', ru: 'Праздник морских фонарей 3.4 (состав примерный)' },
    },
    {
      date: '2024-02-02',
      options: ['xiangling', 'xingqiu', 'beidou', 'ningguang', 'chongyun', 'xinyan', 'yanfei', 'yun_jin', 'yaoyao'],
      permanent: false,
      note: { en: 'Lantern Rite 4.4 (approximate list)', ru: 'Праздник морских фонарей 4.4 (состав примерный)' },
    },
    {
      date: '2025-01-24',
      options: ['xingqiu', 'gaming', 'beidou', 'chongyun', 'lan_yan', 'ningguang'],
      permanent: false,
      note: { en: 'Lantern Rite 5.3', ru: 'Праздник морских фонарей 5.3' },
    },
    {
      date: '2026-01-30',
      options: ['xingqiu', 'beidou', 'ningguang', 'chongyun', 'xinyan', 'yanfei', 'yun_jin', 'yaoyao', 'gaming', 'lan_yan'],
      permanent: false,
      note: { en: 'Lantern Rite 6.3 (approximate list)', ru: 'Праздник морских фонарей 6.3 (состав примерный)' },
    },
    { date: '2024-08-28', options: ['kachina'], permanent: false, note: { en: '5.0 event', ru: 'Ивент 5.0' } },
    // Anniversary selectors: one standard 5★ of choice (from the 4th anniversary on).
    {
      date: '2024-08-28',
      options: ['diluc', 'jean', 'keqing', 'mona', 'qiqi', 'tighnari', 'dehya'],
      permanent: false,
      note: { en: 'Anniversary 5.0: standard 5★ of choice', ru: 'Годовщина 5.0: стандартный 5★ на выбор' },
    },
    {
      date: '2025-09-10',
      options: ['diluc', 'jean', 'keqing', 'mona', 'qiqi', 'tighnari', 'dehya', 'yumemizuki_mizuki'],
      permanent: false,
      note: { en: 'Anniversary 6.0: standard 5★ of choice', ru: 'Годовщина 6.0: стандартный 5★ на выбор' },
    },
    {
      date: '2026-09-23',
      options: ['diluc', 'jean', 'keqing', 'mona', 'qiqi', 'tighnari', 'dehya', 'yumemizuki_mizuki'],
      permanent: false,
      note: { en: 'Anniversary 7.1: standard 5★ of choice', ru: 'Годовщина 7.1: стандартный 5★ на выбор' },
    },
    {
      date: '2026-09-23',
      options: ['baizhu', 'tartaglia', 'nilou', 'varesa', 'chiori', 'clorinde'],
      permanent: false,
      note: { en: 'Anniversary 7.1: limited 5★ of choice (Archon Quest reward)', ru: 'Годовщина 7.1: лимитный 5★ на выбор (за сюжетное задание)' },
    },
  ],
  freeItems: [
    'traveler_anemo',
    'traveler_geo',
    'traveler_electro',
    'traveler_dendro',
    'traveler_hydro',
    'traveler_pyro',
    'traveler_cryo',
  ],
  // The Traveler gets an element with each new nation's version.
  characterReleases: {
    traveler_electro: '2.0',
    traveler_dendro: '3.0',
    traveler_hydro: '4.0',
    traveler_pyro: '5.0',
    traveler_cryo: '7.0',
  },
};
