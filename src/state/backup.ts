import type { SquadSlot } from '../model/pricing';
import type { SharedSquad } from './share';
import type { SettingsState, Squad } from './store';

const APP = 'genshin-squad-cost';
const VERSION = 1;

interface BackupFile {
  app: typeof APP;
  version: number;
  exportedAt: string;
  squads: SharedSquad[];
  settings: SettingsState;
}

export function makeBackup(squads: Squad[], settings: SettingsState): string {
  const file: BackupFile = {
    app: APP,
    version: VERSION,
    exportedAt: new Date().toISOString(),
    squads: squads.map((q) => ({ name: q.name, slots: q.slots })),
    settings,
  };
  return JSON.stringify(file, null, 2);
}

export function backupFileName(date = new Date()): string {
  return `genshin-squads-${date.toISOString().slice(0, 10)}.json`;
}

const clampInt = (v: unknown, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(Number(v) || 0)));
const clampNum = (v: unknown, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number(v) || 0));
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
export const isVersion = (v: unknown): v is string => typeof v === 'string' && /^\d+\.\d+$/.test(v);

function parseSlot(raw: unknown): SquadSlot {
  const s = isObject(raw) ? raw : {};
  return {
    ...(typeof s.characterId === 'string' && s.characterId ? { characterId: s.characterId } : {}),
    constellation: clampInt(s.constellation, 0, 6),
    ...(typeof s.weaponId === 'string' && s.weaponId ? { weaponId: s.weaponId } : {}),
    refinement: clampInt(s.refinement, 1, 5),
  };
}

/** Keeps only known settings with valid values; numbers are clamped to their ranges. */
export function parseSettings(raw: unknown): Partial<SettingsState> {
  if (!isObject(raw)) return {};
  const out: Partial<SettingsState> = {};
  if (raw.version === '' || isVersion(raw.version)) out.version = raw.version as string;
  if (typeof raw.weaponShare === 'number') out.weaponShare = clampNum(raw.weaponShare, 0, 1);
  if (typeof raw.extraPullsPerVersion === 'number') out.extraPullsPerVersion = clampNum(raw.extraPullsPerVersion, 0, 1000);
  if (raw.cohortMode === 'all' || raw.cohortMode === 'veteran' || raw.cohortMode === 'since') out.cohortMode = raw.cohortMode;
  if (isVersion(raw.cohortVersion)) out.cohortVersion = raw.cohortVersion as string;
  if (typeof raw.oneTimeShare === 'number') out.oneTimeShare = clampNum(raw.oneTimeShare, 0, 1);
  if (typeof raw.catchUpDays === 'number') out.catchUpDays = clampInt(raw.catchUpDays, 1, 1000);
  if (raw.priceModel === 'wishes' || raw.priceModel === 'logp' || raw.priceModel === 'inverse') out.priceModel = raw.priceModel;
  return out;
}

/** Parses a backup file; returns null if it is not a calculator backup. */
export function parseBackup(text: string): { squads: SharedSquad[]; settings: Partial<SettingsState> } | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(data) || data.app !== APP || !Array.isArray(data.squads)) return null;
  const squads = data.squads.filter(isObject).map((q) => ({
    name: String(q.name ?? '').slice(0, 80),
    slots: (Array.isArray(q.slots) ? q.slots : []).slice(0, 8).map(parseSlot),
  }));
  return { squads, settings: parseSettings(data.settings) };
}

const fingerprint = (q: SharedSquad) => JSON.stringify([q.name, q.slots.map(parseSlot)]);

/** Incoming squads that are not already present (same name and slots). */
export function newSquadsFrom(existing: SharedSquad[], incoming: SharedSquad[]): SharedSquad[] {
  const seen = new Set(existing.map(fingerprint));
  return incoming.filter((q) => {
    const key = fingerprint(q);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
