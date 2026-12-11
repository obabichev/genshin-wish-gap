import type { SquadSlot } from '../model/pricing';

export interface SharedSquad {
  name: string;
  slots: SquadSlot[];
}

type Packed = { n: string; s: [string, number, string, number][] };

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

export function encodeSquad(squad: SharedSquad): string {
  const packed: Packed = {
    n: squad.name,
    s: squad.slots.map((s) => [s.characterId ?? '', s.constellation, s.weaponId ?? '', s.refinement]),
  };
  return toBase64Url(JSON.stringify(packed));
}

export function decodeSquad(code: string): SharedSquad | null {
  try {
    const packed = JSON.parse(fromBase64Url(code)) as Packed;
    if (typeof packed?.n !== 'string' || !Array.isArray(packed.s)) return null;
    return {
      name: packed.n.slice(0, 80),
      slots: packed.s.slice(0, 8).map(([c, con, w, r]) => ({
        ...(c ? { characterId: String(c) } : {}),
        constellation: clamp(con, 0, 6),
        ...(w ? { weaponId: String(w) } : {}),
        refinement: clamp(r, 1, 5),
      })),
    };
  } catch {
    return null;
  }
}
