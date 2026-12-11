import { toDay } from './dates';
import { freeConstellationChances } from './constellations';
import { expectedCopies, prepareWorld, pullsPerCopy, rulesAt } from './engine';
import { poissonTail } from './poisson';
import type { GameConfig, GameData, ModelSettings } from './types';

export const MAX_COPIES = 7;
/** Probabilities below this are clamped, so the logp price is at most 40 bits. */
const P_FLOOR = 2 ** -40;
const COHORT_STEP_DAYS = 30;
/** Versions averaged for the "versions of free pulls" yardstick: roughly the last year. */
const INCOME_VERSIONS = 8;

export type ItemStatus = 'priced' | 'free' | 'unavailable';

export interface ItemPrice {
  id: string;
  kind: 'character' | 'weapon';
  status: ItemStatus;
  /** Expected copies, averaged over player cohorts. */
  expected: number;
  /** atLeast[k] = P(player has >= k copies), k = 0..MAX_COPIES, averaged over cohorts. */
  atLeast: number[];
  /** Times featured on a character or weapon event banner (5★ or 4★ rate-up), up to the as-of date. */
  featuredCount: number;
  lastFeatured?: { date: string; version: string | null };
  standard: boolean;
  /** Pulls one copy costs on a rate-up banner (the wishes price of a missing copy). */
  pullsPerCopy: number;
  /** In the pool of a free constellation season that ended by the as-of date. */
  freeConstellations: boolean;
}

export interface PriceTable {
  settings: ModelSettings;
  cohorts: number;
  items: Map<string, ItemPrice>;
  /** Average free event pulls per version over the last versions before the as-of date. */
  freePullsPerVersion: number;
}

export function cohortStartDays(config: GameConfig, settings: ModelSettings): number[] {
  const launch = toDay(config.launchDate);
  const asOf = toDay(settings.asOf);
  if (settings.cohortMode === 'veteran') return [launch];
  if (settings.cohortMode === 'since') return [Math.max(launch, Math.min(toDay(settings.cohortStart), asOf - 1))];
  const days: number[] = [];
  for (let d = launch; d < asOf; d += COHORT_STEP_DAYS) days.push(d);
  return days.length ? days : [launch];
}

export function computePrices(data: GameData, config: GameConfig, settings: ModelSettings): PriceTable {
  const world = prepareWorld(data, config);
  const asOf = toDay(settings.asOf);
  const cohorts = cohortStartDays(config, settings);

  const sums = new Map<string, { expected: number; atLeast: number[] }>();
  const sumFor = (id: string) => {
    let s = sums.get(id);
    if (!s) sums.set(id, (s = { expected: 0, atLeast: new Array(MAX_COPIES + 1).fill(0) }));
    return s;
  };
  for (const day of cohorts) {
    const copies = expectedCopies(data, config, settings, day, world);
    const own = (id: string) => {
      const c = copies.get(id);
      return c ? poissonTail(c.lambda, 1 - c.fixed) : 0;
    };
    const bonus = freeConstellationChances(config.constellationSeasons, own, day, asOf);
    for (const [id, c] of copies) {
      const s = sumFor(id);
      const free = bonus.get(id) ?? 0; // chance an owner got one free copy
      const tail = (k: number) => poissonTail(c.lambda, k - c.fixed);
      s.expected += (c.fixed + c.lambda + free * tail(1)) / cohorts.length;
      for (let k = 0; k <= MAX_COPIES; k++) {
        // The free copy lifts owners with exactly k − 1 ≥ 1 copies to k.
        const lifted = k >= 2 ? free * (tail(k - 1) - tail(k)) : 0;
        s.atLeast[k] += (tail(k) + lifted) / cohorts.length;
      }
    }
  }
  const constellationPool = new Set(config.constellationSeasons.filter((s) => toDay(s.end) <= asOf).flatMap((s) => s.pool));

  // Facts used to explain a price.
  const featured = new Map<string, { count: number; date: string; version: string | null }>();
  for (const b of data.banners) {
    if (b.type === 'chronicled' || toDay(b.start) >= asOf) continue;
    for (const id of [...b.featured5, ...b.featured4]) {
      const f = featured.get(id) ?? { count: 0, date: b.start, version: b.version };
      f.count += 1;
      if (b.start >= f.date) {
        f.date = b.start;
        f.version = b.version;
      }
      featured.set(id, f);
    }
  }
  const standardIds = new Set([
    ...config.standardChars5.filter((s) => toDay(s.from) < asOf).map((s) => s.id),
    ...config.standardWeapons5,
    ...config.standardWeapons4,
    ...config.launchPool4,
  ]);
  const giftIds = new Set(config.gifts.flatMap((g) => g.options));
  const rules = rulesAt(world, asOf - 1);
  const freeIds = new Set(config.freeItems);

  const items = new Map<string, ItemPrice>();
  const add = (id: string, kind: ItemPrice['kind'], rarity: number) => {
    const s = sums.get(id) ?? { expected: 0, atLeast: [1, ...new Array(MAX_COPIES).fill(0)] };
    const f = featured.get(id);
    const obtainable = Boolean(f) || standardIds.has(id) || giftIds.has(id);
    let status: ItemStatus = 'priced';
    if (freeIds.has(id) || (kind === 'weapon' && (rarity <= 3 || !obtainable))) status = 'free';
    else if (!obtainable) status = 'unavailable';
    items.set(id, {
      id,
      kind,
      status,
      expected: s.expected,
      atLeast: s.atLeast,
      featuredCount: f?.count ?? 0,
      lastFeatured: f ? { date: f.date, version: f.version } : undefined,
      standard: standardIds.has(id),
      pullsPerCopy: pullsPerCopy(kind, rarity, rules),
      freeConstellations: constellationPool.has(id),
    });
  };
  for (const c of data.characters) add(c.id, 'character', c.rarity);
  for (const w of data.weapons) add(w.id, 'weapon', w.rarity);

  const recent = [...config.versions]
    .filter((v) => toDay(v.start) < asOf)
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(-INCOME_VERSIONS);
  const freePullsPerVersion = recent.length ? recent.reduce((sum, v) => sum + v.eventFates, 0) / recent.length : 0;

  return { settings, cohorts: cohorts.length, items, freePullsPerVersion };
}

/** −log2 P(owning `copies` copies): how rare the item is among players, in bits. */
function rarityBits(item: ItemPrice, k: number): number {
  const bits = -Math.log2(Math.max(item.atLeast[k], P_FLOOR));
  return bits > 0 ? bits : 0; // avoid -0 and float noise just below 0
}

/** Price of owning `copies` copies of an item. */
export function priceOf(table: PriceTable, id: string, copies: number): number {
  const item = table.items.get(id);
  if (!item || item.status !== 'priced' || copies <= 0) return 0;
  const k = Math.min(copies, MAX_COPIES);
  switch (table.settings.priceModel) {
    case 'inverse':
      return item.expected > 0 ? k / item.expected : Infinity;
    case 'logp':
      return rarityBits(item, k);
    case 'wishes': {
      // Expected missing copies: E[(k − X)+] = Σ_{j=1..k} P(X < j).
      let missing = 0;
      for (let j = 1; j <= k; j++) missing += 1 - item.atLeast[j];
      return missing > 0 ? missing * item.pullsPerCopy : 0;
    }
  }
}

/** How rare owning `copies` copies is, in bits, regardless of the selected price model. */
export function bitsOf(table: PriceTable, id: string, copies: number): number {
  const item = table.items.get(id);
  if (!item || item.status !== 'priced' || copies <= 0) return 0;
  return rarityBits(item, Math.min(copies, MAX_COPIES));
}

export interface SquadSlot {
  characterId?: string;
  /** 0..6 */
  constellation: number;
  weaponId?: string;
  /** 1..5 */
  refinement: number;
}

export interface SquadCost {
  total: number;
  /** −log2 of the chance to own the whole squad (items treated as independent). */
  bits: number;
  slots: { character: number; weapon: number; total: number }[];
}

export function squadCost(table: PriceTable, slots: SquadSlot[]): SquadCost {
  const out = slots.map((s) => {
    const character = s.characterId ? priceOf(table, s.characterId, s.constellation + 1) : 0;
    const weapon = s.weaponId ? priceOf(table, s.weaponId, s.refinement) : 0;
    return { character, weapon, total: character + weapon };
  });
  const bits = slots.reduce(
    (sum, s) =>
      sum + (s.characterId ? bitsOf(table, s.characterId, s.constellation + 1) : 0) + (s.weaponId ? bitsOf(table, s.weaponId, s.refinement) : 0),
    0,
  );
  return { total: out.reduce((a, s) => a + s.total, 0), bits, slots: out };
}
