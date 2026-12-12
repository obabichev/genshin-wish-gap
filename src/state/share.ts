import type { SquadSlot } from '../model/pricing';
import { isVersion, parseSettings } from './backup';
import type { SettingsState } from './store';

export interface SharedSquad {
  name: string;
  slots: SquadSlot[];
}

/** What a view-only link carries: the squad and everything needed to show the same price. */
export interface SharedLink extends SharedSquad {
  /** Game version the price was computed for; '' for old links (shown at the latest version). */
  version: string;
  /** Model settings that differ from the defaults. */
  settings: Partial<SettingsState>;
}

type Packed = { n: string; s: [string, number, string, number][]; v?: string; o?: Record<string, unknown> };

const clamp = (v: unknown, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(Number(v) || 0)));

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(code: string): string {
  const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function encodeShareLink(link: SharedLink): string {
  const packed: Packed = {
    n: link.name,
    s: link.slots.map((s) => [s.characterId ?? '', s.constellation, s.weaponId ?? '', s.refinement]),
    ...(link.version ? { v: link.version } : {}),
    ...(Object.keys(link.settings).length ? { o: link.settings } : {}),
  };
  return toBase64Url(JSON.stringify(packed));
}

/** Decodes the `#s=` part of a link; anything invalid is dropped or clamped, garbage gives null. */
export function decodeShareLink(code: string): SharedLink | null {
  try {
    const packed = JSON.parse(fromBase64Url(code)) as Packed;
    if (typeof packed?.n !== 'string' || !Array.isArray(packed.s)) return null;
    const { version: _ignored, ...settings } = parseSettings(packed.o);
    return {
      name: packed.n.slice(0, 80),
      slots: packed.s.slice(0, 8).map(([c, con, w, r]) => ({
        ...(c ? { characterId: String(c) } : {}),
        constellation: clamp(con, 0, 6),
        ...(w ? { weaponId: String(w) } : {}),
        refinement: clamp(r, 1, 5),
      })),
      version: isVersion(packed.v) ? packed.v : '',
      settings,
    };
  } catch {
    return null;
  }
}

/** Settings that differ from `defaults`, without the version (a link carries it separately). */
export function changedSettings<T extends { version: string }>(settings: T, defaults: T): Partial<T> {
  const out: Partial<T> = {};
  for (const key of Object.keys(settings) as (keyof T)[]) {
    if (key !== 'version' && settings[key] !== defaults[key]) out[key] = settings[key];
  }
  return out;
}
