import { gameData, genshinConfig } from '../data/genshin';
import type { Lang } from '../i18n/format';
import { characterReleaseDates } from '../model/release';
import type { Character, Weapon } from '../model/types';

export const characterById = new Map(gameData.characters.map((c) => [c.id, c]));
export const weaponById = new Map(gameData.weapons.map((w) => [w.id, w]));

export function displayName(item: Pick<Character | Weapon, 'name' | 'nameRu'>, lang: Lang): string {
  return lang === 'ru' ? (item.nameRu ?? item.name) : item.name;
}

export function itemName(id: string | undefined, lang: Lang): string {
  if (!id) return '';
  const item = characterById.get(id) ?? weaponById.get(id);
  return item ? displayName(item, lang) : id;
}

export function itemRarity(id: string | undefined): number {
  if (!id) return 0;
  return (characterById.get(id) ?? weaponById.get(id))?.rarity ?? 0;
}

const sortItems = <T extends Character | Weapon>(items: T[], lang: Lang) =>
  [...items].sort((a, b) => b.rarity - a.rarity || displayName(a, lang).localeCompare(displayName(b, lang), lang));

const sorted = {
  characters: new Map<Lang, Character[]>(),
  weapons: new Map<Lang, Weapon[]>(),
};

/** Characters sorted by rarity, then by name in the given language. */
export function charactersFor(lang: Lang): Character[] {
  let list = sorted.characters.get(lang);
  if (!list) sorted.characters.set(lang, (list = sortItems(gameData.characters, lang)));
  return list;
}

const releaseDates = characterReleaseDates(gameData, genshinConfig);
const byRelease = new Map<Lang, Character[]>();

/** Characters, newest release first; same-day releases by rarity, then by name. */
export function charactersByRelease(lang: Lang): Character[] {
  let list = byRelease.get(lang);
  if (!list) {
    const date = (c: Character) => releaseDates.get(c.id) ?? '9999';
    list = [...gameData.characters].sort(
      (a, b) => date(b).localeCompare(date(a)) || b.rarity - a.rarity || displayName(a, lang).localeCompare(displayName(b, lang), lang),
    );
    byRelease.set(lang, list);
  }
  return list;
}

/** Weapons of 3★ and above, sorted by rarity, then by name in the given language. */
export function weaponsFor(lang: Lang): Weapon[] {
  let list = sorted.weapons.get(lang);
  if (!list) sorted.weapons.set(lang, (list = sortItems(gameData.weapons.filter((w) => w.rarity >= 3), lang)));
  return list;
}

export const ELEMENT_COLORS: Record<string, string> = {
  anemo: '#74c2a8',
  cryo: '#9fd6e3',
  dendro: '#a5c83b',
  electro: '#b08fe6',
  geo: '#fab72e',
  hydro: '#4cc2f1',
  pyro: '#ef7938',
};

/** In-game order of the elements. */
export const ELEMENTS = ['pyro', 'hydro', 'anemo', 'electro', 'dendro', 'cryo', 'geo'];

const IMAGE_BASE = 'https://paimon.moe/images';

export function elementIconUrl(element: string): string {
  return `${IMAGE_BASE}/elements/${element}.png`;
}

/** Items paimon.moe has no picture for yet, mapped to a picture it has. */
const IMAGE_ALIASES: Record<string, string> = { traveler_cryo: 'traveler' };

export function imageUrl(id: string): string {
  const folder = characterById.has(id) ? 'characters' : 'weapons';
  return `${IMAGE_BASE}/${folder}/${IMAGE_ALIASES[id] ?? id}.png`;
}
