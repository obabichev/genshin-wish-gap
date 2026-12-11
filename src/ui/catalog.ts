import { gameData } from '../data/genshin';
import type { Character, Weapon } from '../model/types';

export const characters = [...gameData.characters].sort(
  (a, b) => b.rarity - a.rarity || displayName(a).localeCompare(displayName(b), 'ru'),
);
export const weapons = [...gameData.weapons]
  .filter((w) => w.rarity >= 3)
  .sort((a, b) => b.rarity - a.rarity || displayName(a).localeCompare(displayName(b), 'ru'));

export const characterById = new Map(gameData.characters.map((c) => [c.id, c]));
export const weaponById = new Map(gameData.weapons.map((w) => [w.id, w]));

export function displayName(item: Pick<Character | Weapon, 'name' | 'nameRu'>): string {
  return item.nameRu ?? item.name;
}

export function itemName(id: string | undefined): string {
  if (!id) return '';
  const item = characterById.get(id) ?? weaponById.get(id);
  return item ? displayName(item) : id;
}

export function itemRarity(id: string | undefined): number {
  if (!id) return 0;
  return (characterById.get(id) ?? weaponById.get(id))?.rarity ?? 0;
}

export const ELEMENTS: Record<string, { label: string; color: string }> = {
  anemo: { label: 'Анемо', color: '#74c2a8' },
  cryo: { label: 'Крио', color: '#9fd6e3' },
  dendro: { label: 'Дендро', color: '#a5c83b' },
  electro: { label: 'Электро', color: '#b08fe6' },
  geo: { label: 'Гео', color: '#fab72e' },
  hydro: { label: 'Гидро', color: '#4cc2f1' },
  pyro: { label: 'Пиро', color: '#ef7938' },
};

export const WEAPON_TYPES: Record<string, string> = {
  sword: 'Одноручный меч',
  claymore: 'Двуручный меч',
  polearm: 'Древковое оружие',
  bow: 'Лук',
  catalyst: 'Катализатор',
};

const IMAGE_BASE = 'https://paimon.moe/images';

export function imageUrl(id: string): string {
  const folder = characterById.has(id) ? 'characters' : 'weapons';
  return `${IMAGE_BASE}/${folder}/${id}.png`;
}
