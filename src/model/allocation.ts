import { toDay } from './dates';
import type { GameConfig, GameData, ModelSettings } from './types';

export type SlotKind = 'char' | 'weapon' | 'chronicled' | 'standard';

/** Pulls a player spent on one banner (or on one featured character of a dual banner). */
export interface Slot {
  kind: SlotKind;
  /** Index in GameData.banners; -1 for the standard banner. */
  bannerIndex: number;
  /** Featured 5★ character for 'char' slots. */
  featured?: string;
  /** Reference day for pools and rules (banner start, or version start for standard). */
  day: number;
  pulls: number;
}

interface IncomeDay {
  event: number;
  standard: number;
  /** Index of the version in start-date order. */
  version: number;
  /** Length of that version in days. */
  len: number;
}

/** Per-day F2P income from the launch to `endDay` (exclusive). */
export function dailyIncome(config: GameConfig, endDay: number): IncomeDay[] {
  const launch = toDay(config.launchDate);
  const versions = [...config.versions].sort((a, b) => a.start.localeCompare(b.start));
  const out: IncomeDay[] = [];
  for (let v = 0; v < versions.length; v++) {
    const start = toDay(versions[v].start);
    const nextStart = v + 1 < versions.length ? toDay(versions[v + 1].start) : start + config.versionDays;
    const len = Math.max(1, nextStart - start);
    const last = v === versions.length - 1;
    for (let d = start; d < (last ? Math.max(nextStart, endDay) : nextStart) && d < endDay; d++) {
      if (d < launch) continue;
      out[d - launch] = {
        event: versions[v].eventFates / len,
        standard: versions[v].standardFates / len,
        version: v,
        len,
      };
    }
  }
  return out;
}

/**
 * Spreads a player's free pulls over the banners that ran while they played.
 * Event pulls are split between the character side (incl. chronicled) and the
 * weapon side by `weaponShare`, then evenly between banners running that day.
 * Pulls earned on a day without an open banner carry over to the next one.
 */
export function allocatePulls(data: GameData, config: GameConfig, settings: ModelSettings, cohortStartDay: number): Slot[] {
  const launch = toDay(config.launchDate);
  const endDay = toDay(settings.asOf);
  const startDay = Math.max(launch, cohortStartDay);
  if (startDay >= endDay) return [];

  const income = dailyIncome(config, endDay);
  const extraPerDay = (d: number) => {
    const inc = income[d - launch];
    return inc ? settings.extraPullsPerVersion / inc.len : 0;
  };

  // Build slots and the days on which each is open.
  const slots: Slot[] = [];
  const charByDay = new Map<number, number[]>();
  const weaponByDay = new Map<number, number[]>();
  const open = (map: Map<number, number[]>, slot: number, from: number, to: number) => {
    for (let d = Math.max(from, startDay); d < Math.min(to, endDay); d++) {
      let list = map.get(d);
      if (!list) map.set(d, (list = []));
      list.push(slot);
    }
  };

  data.banners.forEach((b, bannerIndex) => {
    const from = toDay(b.start);
    const to = Math.max(toDay(b.end), from + 1);
    if (from >= endDay || to <= startDay) return;
    if (b.type === 'character') {
      for (const featured of b.featured5) {
        slots.push({ kind: 'char', bannerIndex, featured, day: from, pulls: 0 });
        open(charByDay, slots.length - 1, from, to);
      }
    } else if (b.type === 'chronicled') {
      slots.push({ kind: 'chronicled', bannerIndex, day: from, pulls: 0 });
      open(charByDay, slots.length - 1, from, to);
    } else {
      slots.push({ kind: 'weapon', bannerIndex, day: from, pulls: 0 });
      open(weaponByDay, slots.length - 1, from, to);
    }
  });

  // One-time content released before the player started is collected during catch-up.
  let backlog = 0;
  for (let d = launch; d < startDay; d++) backlog += income[d - launch]?.event ?? 0;
  backlog *= settings.oneTimeShare;
  const catchUp = Math.max(1, settings.catchUpDays);

  const standardSlots = new Map<number, Slot>();
  let charWallet = 0;
  let weaponWallet = 0;

  for (let d = startDay; d < endDay; d++) {
    const inc = income[d - launch];
    let event = (inc?.event ?? 0) + extraPerDay(d);
    if (d < startDay + catchUp) event += backlog / catchUp;

    charWallet += event * (1 - settings.weaponShare);
    weaponWallet += event * settings.weaponShare;

    const chars = charByDay.get(d);
    if (chars?.length) {
      for (const i of chars) slots[i].pulls += charWallet / chars.length;
      charWallet = 0;
    }
    const weapons = weaponByDay.get(d);
    if (weapons?.length) {
      for (const i of weapons) slots[i].pulls += weaponWallet / weapons.length;
      weaponWallet = 0;
    }

    if (inc && inc.standard > 0) {
      let slot = standardSlots.get(inc.version);
      if (!slot) {
        slot = { kind: 'standard', bannerIndex: -1, day: d, pulls: 0 };
        standardSlots.set(inc.version, slot);
      }
      slot.pulls += inc.standard;
    }
  }

  return [...slots.filter((s) => s.pulls > 0), ...standardSlots.values()];
}
