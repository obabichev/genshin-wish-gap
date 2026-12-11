import { allocatePulls, type Slot } from './allocation';
import { toDay } from './dates';
import { meanPullsPerDrop, PITY } from './pity';
import { featuredShareWithGuarantee, weaponPathShares } from './shares';
import type { GameConfig, GameData, ModelSettings, RuleSet } from './types';

/** Copies of an item a player gets: `fixed` guaranteed copies + Poisson(`lambda`) random ones. */
export interface Copies {
  lambda: number;
  fixed: number;
}

const RATE = {
  char5: 1 / meanPullsPerDrop(PITY.char5),
  weapon5: 1 / meanPullsPerDrop(PITY.weapon5),
  char4: 1 / meanPullsPerDrop(PITY.char4),
  weapon4: 1 / meanPullsPerDrop(PITY.weapon4),
};

/** The 4★ guarantee: a non-featured 4★ makes the next one featured. */
const CHAR4_FEATURED = featuredShareWithGuarantee(0.5);
const WEAPON4_FEATURED = featuredShareWithGuarantee(0.75);

/**
 * Pulls one copy of an item costs when a player pulls for it on a rate-up banner:
 * a 5★ character with the 50/50, a 5★ weapon with Epitomized Path, a rate-up 4★ (3 per character
 * banner, 5 per weapon banner). Standard items get the same value: they cannot be targeted, so a
 * missing copy is worth what a copy of the player's choice would cost.
 */
export function pullsPerCopy(kind: 'character' | 'weapon', rarity: number, rules: RuleSet): number {
  if (kind === 'character') {
    return rarity >= 5 ? 1 / (RATE.char5 * featuredShareWithGuarantee(rules.charWin)) : 1 / (RATE.char4 * (CHAR4_FEATURED / 3));
  }
  if (rarity >= 5) {
    const target = weaponPathShares({ featuredChance: rules.weaponFeaturedChance, fatePoints: rules.weaponFatePoints }).target;
    return 1 / (RATE.weapon5 * target);
  }
  return 1 / (RATE.weapon4 * (WEAPON4_FEATURED / 5));
}

/** Things derived from the data once and reused for every player cohort. */
export interface World {
  data: GameData;
  config: GameConfig;
  characterIds: Set<string>;
  /** Day a 4★ character joins the off-banner pool. */
  pool4From: Map<string, number>;
  rules: { from: number; rule: RuleSet }[];
  std5: { id: string; from: number }[];
}

export function prepareWorld(data: GameData, config: GameConfig): World {
  const characterIds = new Set(data.characters.map((c) => c.id));
  const pool4From = new Map<string, number>();
  for (const id of config.launchPool4) pool4From.set(id, -Infinity);
  const banners = [...data.banners].sort((a, b) => a.start.localeCompare(b.start));
  for (const b of banners) {
    if (b.type !== 'character') continue;
    for (const id of b.featured4) {
      if (characterIds.has(id) && !pool4From.has(id)) pool4From.set(id, Math.max(toDay(b.end), toDay(b.start) + 1));
    }
  }
  return {
    data,
    config,
    characterIds,
    pool4From,
    rules: [...config.rules].sort((a, b) => a.from.localeCompare(b.from)).map((rule) => ({ from: toDay(rule.from), rule })),
    std5: config.standardChars5.map((s) => ({ id: s.id, from: toDay(s.from) })),
  };
}

export function rulesAt(world: World, day: number): RuleSet {
  let current = world.rules[0].rule;
  for (const r of world.rules) if (r.from <= day) current = r.rule;
  return current;
}

function pool4At(world: World, day: number, exclude: string[]): string[] {
  const out: string[] = [];
  for (const [id, from] of world.pool4From) if (from <= day && !exclude.includes(id)) out.push(id);
  return out;
}

function std5At(world: World, day: number, exclude: string[] = []): string[] {
  return world.std5.filter((s) => s.from <= day && !exclude.includes(s.id)).map((s) => s.id);
}

class Tally {
  readonly map = new Map<string, Copies>();
  private get(id: string): Copies {
    let c = this.map.get(id);
    if (!c) this.map.set(id, (c = { lambda: 0, fixed: 0 }));
    return c;
  }
  add(id: string, lambda: number) {
    if (lambda > 0) this.get(id).lambda += lambda;
  }
  spread(ids: string[], amount: number) {
    if (!ids.length || amount <= 0) return false;
    for (const id of ids) this.add(id, amount / ids.length);
    return true;
  }
  /** Splits evenly between two groups; if one is empty, the other gets everything. */
  spreadHalf(a: string[], b: string[], amount: number) {
    if (!a.length) return this.spread(b, amount);
    if (!b.length) return this.spread(a, amount);
    this.spread(a, amount / 2);
    this.spread(b, amount / 2);
    return true;
  }
  addFixed(id: string, n: number) {
    this.get(id).fixed += n;
  }
}

function applySlot(world: World, tally: Tally, slot: Slot) {
  const { config } = world;
  const n = slot.pulls;
  const banner = slot.bannerIndex >= 0 ? world.data.banners[slot.bannerIndex] : null;
  const rules = rulesAt(world, slot.day);

  const offBanner4 = (amount: number, featured4: string[]) =>
    tally.spreadHalf(
      pool4At(world, slot.day, featured4),
      config.standardWeapons4.filter((id) => !featured4.includes(id)),
      amount,
    );

  switch (slot.kind) {
    case 'char': {
      const featured = slot.featured!;
      const drops5 = n * RATE.char5;
      const win = featuredShareWithGuarantee(rules.charWin);
      tally.add(featured, drops5 * win);
      if (!tally.spread(std5At(world, slot.day, [featured]), drops5 * (1 - win))) tally.add(featured, drops5 * (1 - win));

      const f4 = banner!.featured4;
      const drops4 = n * RATE.char4;
      const share = f4.length ? CHAR4_FEATURED : 0;
      tally.spread(f4, drops4 * share);
      offBanner4(drops4 * (1 - share), f4);
      break;
    }
    case 'weapon': {
      const f5 = banner!.featured5;
      const drops5 = n * RATE.weapon5;
      const shares = weaponPathShares({ featuredChance: rules.weaponFeaturedChance, fatePoints: rules.weaponFatePoints });
      // The user's rule: half of the pulls chart one featured weapon, half the other.
      tally.spread(f5, drops5 * (shares.target + shares.other));
      tally.spread(
        config.standardWeapons5.filter((id) => !f5.includes(id)),
        drops5 * shares.standard,
      );

      const f4 = banner!.featured4;
      const drops4 = n * RATE.weapon4;
      const share = f4.length ? WEAPON4_FEATURED : 0;
      tally.spread(f4, drops4 * share);
      offBanner4(drops4 * (1 - share), f4);
      break;
    }
    case 'standard': {
      tally.spreadHalf(std5At(world, slot.day), config.standardWeapons5, n * RATE.char5);
      tally.spreadHalf(pool4At(world, slot.day, []), config.standardWeapons4, n * RATE.char4);
      break;
    }
  }
}

/** Expected copies of every item for a player who started on `cohortStartDay`. */
export function expectedCopies(
  data: GameData,
  config: GameConfig,
  settings: ModelSettings,
  cohortStartDay: number,
  world: World = prepareWorld(data, config),
): Map<string, Copies> {
  const tally = new Tally();
  for (const slot of allocatePulls(data, config, settings, cohortStartDay)) applySlot(world, tally, slot);

  const asOf = toDay(settings.asOf);
  for (const gift of config.gifts) {
    const day = toDay(gift.date);
    if (day >= asOf) continue;
    if (!gift.permanent && day < cohortStartDay) continue;
    if (gift.options.length === 1) tally.addFixed(gift.options[0], 1);
    else tally.spread(gift.options, 1);
  }
  return tally.map;
}
