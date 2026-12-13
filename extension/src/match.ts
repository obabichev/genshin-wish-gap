/** Turns what stygian.moe shows (portrait alt text, weapon image files, "C2"/"R5" labels) into calculator items. */

import type { PriceExport } from '../../src/model/export';
import type { SquadSlot } from '../../src/model/pricing';

/** stygian.moe names that neither equal nor contain the calculator's name. */
const ALIASES: Record<string, string> = { childe: 'tartaglia', neuvilette: 'neuvillette' };
/** "Cryo MC", "Geo Traveler", "Traveler (Dendro)". */
const TRAVELER = /^(?:(\w+)\s*(?:mc|traveler)|traveler\s*\((\w+)\))$/i;
/** Shorter names are too vague to match by prefix or suffix. */
const MIN_PARTIAL = 3;

export const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const fileStem = (file: string) => decodeURIComponent(file.split('/').pop() ?? '').replace(/\.[a-z0-9]+$/i, '');

export interface Matcher {
  character(name: string): string | undefined;
  weapon(imageFile: string): string | undefined;
}

/** Looks an item up by id or name; failing that, by a unique id or name that starts or ends with the query. */
function finder(exported: PriceExport, kind: 'character' | 'weapon') {
  const keys: [string, string][] = [];
  for (const [id, item] of Object.entries(exported.items)) {
    if (item.kind === kind) keys.push([normalize(id), id], [normalize(item.name), id]);
  }
  const exact = new Map(keys);
  return (query: string): string | undefined => {
    const q = normalize(query);
    if (exact.has(q)) return exact.get(q);
    if (q.length < MIN_PARTIAL) return undefined;
    const ids = new Set(keys.filter(([k]) => k.startsWith(q) || k.endsWith(q)).map(([, id]) => id));
    return ids.size === 1 ? [...ids][0] : undefined;
  };
}

export function createMatcher(exported: PriceExport): Matcher {
  const findCharacter = finder(exported, 'character');
  const findWeapon = finder(exported, 'weapon');
  const known = (id: string) => (exported.items[id] ? id : undefined);
  return {
    character(name) {
      const traveler = name.trim().match(TRAVELER);
      if (traveler) return known(`traveler_${(traveler[1] ?? traveler[2]).toLowerCase()}`);
      const alias = ALIASES[normalize(name)];
      return alias ? known(alias) : findCharacter(name);
    },
    weapon: (imageFile) => findWeapon(fileStem(imageFile)),
  };
}

/** One team slot as found on the page. */
export interface RawSlot {
  /** Portrait alt text, e.g. "Mitya". */
  character: string;
  /** Texts around the portrait: "C2", "Mitya", "R5 Winter". */
  texts: string[];
  weaponFile?: string;
}

export interface ReadSlot {
  slot: SquadSlot;
  /** Names the calculator does not know; they count as free. */
  unknown: string[];
}

const firstMatch = (texts: string[], re: RegExp) => texts.map((t) => t.trim().match(re)).find(Boolean);

export function readSlot(raw: RawSlot, match: Matcher): ReadSlot {
  const unknown: string[] = [];
  const characterId = match.character(raw.character);
  if (!characterId) unknown.push(raw.character);
  const weaponId = raw.weaponFile ? match.weapon(raw.weaponFile) : undefined;
  if (raw.weaponFile && !weaponId) unknown.push(fileStem(raw.weaponFile).replace(/_/g, ' '));
  const constellation = firstMatch(raw.texts, /^C([0-6])$/i);
  const refinement = firstMatch(raw.texts, /^R([1-5])\b/i);
  return {
    slot: {
      ...(characterId ? { characterId } : {}),
      constellation: constellation ? Number(constellation[1]) : 0,
      ...(weaponId ? { weaponId } : {}),
      refinement: weaponId && refinement ? Number(refinement[1]) : 1,
    },
    unknown,
  };
}
