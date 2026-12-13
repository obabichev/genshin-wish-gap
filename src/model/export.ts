/**
 * Prices for every item, published next to the site as prices.json so other tools (the browser
 * extension for stygian.moe) show the same squad prices as the calculator without running the model.
 */

import { computePrices, priceOf, type SquadSlot } from './pricing';
import type { GameConfig, GameData, UserSettings } from './types';
import { modelSettings, resolveVersion } from './versions';

/** C0..C6 */
const CHARACTER_COPIES = 7;
/** R1..R5 */
const WEAPON_COPIES = 5;

export interface ExportedItem {
  name: string;
  nameRu?: string;
  kind: 'character' | 'weapon';
  rarity: number;
  /** prices[k - 1] = price of owning k copies. */
  prices: number[];
}

export interface PriceExport {
  /** Game version the prices are for. */
  version: string;
  generatedAt: string;
  items: Record<string, ExportedItem>;
}

const round1 = (x: number) => Math.round(x * 10) / 10;

export function buildPriceExport(data: GameData, config: GameConfig, settings: UserSettings, generatedAt: string): PriceExport {
  const table = computePrices(data, config, modelSettings(settings, config, data));
  const prices = (id: string, copies: number) => Array.from({ length: copies }, (_, i) => round1(priceOf(table, id, i + 1)));
  const items: Record<string, ExportedItem> = {};
  for (const c of data.characters) {
    items[c.id] = { name: c.name, nameRu: c.nameRu, kind: 'character', rarity: c.rarity, prices: prices(c.id, CHARACTER_COPIES) };
  }
  for (const w of data.weapons) {
    items[w.id] = { name: w.name, nameRu: w.nameRu, kind: 'weapon', rarity: w.rarity, prices: prices(w.id, WEAPON_COPIES) };
  }
  return { version: resolveVersion(config, settings.version).version, generatedAt, items };
}

/** Price of owning `copies` copies according to an export; unknown items are free. */
export function exportedPrice(exported: PriceExport, id: string | undefined, copies: number): number {
  const item = id ? exported.items[id] : undefined;
  if (!item || copies <= 0) return 0;
  return item.prices[Math.min(copies, item.prices.length) - 1] ?? 0;
}

/** The same sum as squadCost, from an export. */
export function exportedSquadCost(exported: PriceExport, slots: SquadSlot[]): number {
  return slots.reduce(
    (sum, s) => sum + exportedPrice(exported, s.characterId, s.constellation + 1) + exportedPrice(exported, s.weaponId, s.refinement),
    0,
  );
}
