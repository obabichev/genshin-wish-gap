// Example squads on the home page: a ladder from free to very expensive, so a price makes sense at a glance.
// The page sorts them by their current price.
import type { SquadSlot } from '../model/pricing';
import type { Localized } from '../model/types';

export interface ExampleSquad {
  id: string;
  name: Localized;
  note: Localized;
  slots: SquadSlot[];
}

const slot = (characterId: string, constellation: number, weaponId: string, refinement: number): SquadSlot => ({
  characterId,
  constellation,
  weaponId,
  refinement,
});

export const EXAMPLE_SQUADS: ExampleSquad[] = [
  {
    id: 'free',
    name: { en: 'Free starter', ru: 'Бесплатный старт' },
    note: { en: 'Characters every player gets for free, with crafted weapons.', ru: 'Персонажи, которых получает каждый игрок, и крафтовое оружие.' },
    slots: [
      slot('traveler_anemo', 0, 'prototype_rancour', 1),
      slot('xiangling', 0, 'prototype_starglitter', 1),
      slot('barbara', 0, 'prototype_amber', 1),
      slot('noelle', 0, 'whiteblind', 1),
    ],
  },
  {
    id: 'one-limited',
    name: { en: 'One limited 5★', ru: 'Одна лимитная легендарка' },
    note: { en: 'A limited 5★ at C0 with 4★ friends at C0.', ru: 'Лимитная легендарка на C0 и эпики на C0.' },
    slots: [
      slot('furina', 0, 'favonius_sword', 1),
      slot('xingqiu', 0, 'sacrificial_sword', 1),
      slot('bennett', 0, 'prototype_rancour', 1),
      slot('xiangling', 0, 'the_catch', 1),
    ],
  },
  {
    id: 'national',
    name: { en: 'National team', ru: 'Национальная команда' },
    note: { en: 'Popular 4★ characters at C6 with 4★ weapons (R5 only for the free The Catch).', ru: 'Популярные эпики на C6 с эпическим оружием (R5 только у бесплатного «Улова»).' },
    slots: [
      slot('xiangling', 6, 'the_catch', 5),
      slot('bennett', 6, 'favonius_sword', 1),
      slot('xingqiu', 6, 'sacrificial_sword', 1),
      slot('sucrose', 6, 'sacrificial_fragments', 1),
    ],
  },
  {
    id: 'limited-c0',
    name: { en: 'Four limited 5★ at C0', ru: 'Четыре лимитные легендарки C0' },
    note: {
      en: 'A typical F2P account after a few years: limited 5★ without constellations, 4★ weapons.',
      ru: 'Типичный F2P-аккаунт за пару лет: лимитные легендарки без созвездий, эпическое оружие.',
    },
    slots: [
      slot('neuvillette', 0, 'the_widsith', 1),
      slot('furina', 0, 'favonius_sword', 1),
      slot('kaedehara_kazuha', 0, 'iron_sting', 1),
      slot('zhongli', 0, 'favonius_lance', 1),
    ],
  },
  {
    id: 'signatures',
    name: { en: 'Constellations and signatures', ru: 'Созвездия и сигнатурки' },
    note: { en: 'The same characters at C1–C2 with their signature weapons.', ru: 'Те же персонажи на C1–C2 и с сигнатурным оружием.' },
    slots: [
      slot('neuvillette', 1, 'tome_of_the_eternal_flow', 1),
      slot('furina', 2, 'splendor_of_tranquil_waters', 1),
      slot('kaedehara_kazuha', 2, 'freedom-sworn', 1),
      slot('zhongli', 0, 'staff_of_homa', 1),
    ],
  },
  {
    id: 'whale',
    name: { en: 'Whale: C6 R5', ru: 'Кит: C6 R5' },
    note: { en: 'New limited 5★ at C6 with R5 signature weapons.', ru: 'Свежие лимитные легендарки на C6 с сигнатурками R5.' },
    slots: [
      slot('mavuika', 6, 'a_thousand_blazing_suns', 5),
      slot('citlali', 6, 'starcallers_watch', 5),
      slot('xilonen', 6, 'peak_patrol_song', 5),
      slot('bennett', 6, 'aquila_favonia', 5),
    ],
  },
];
