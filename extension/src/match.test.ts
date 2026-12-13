import { describe, expect, it } from 'vitest';
import { gameData, genshinConfig } from '../../src/data/genshin';
import { buildPriceExport } from '../../src/model/export';
import { DEFAULT_SETTINGS } from '../../src/state/defaults';
import { createMatcher, readSlot } from './match';
import { STYGIAN_CHARACTERS, STYGIAN_WEAPON_FILES } from './stygianNames.fixture';

const exported = buildPriceExport(gameData, genshinConfig, DEFAULT_SETTINGS, '2026-12-13');
const match = createMatcher(exported);

describe('matching stygian.moe names to calculator items', () => {
  it('finds every character stygian.moe shows, except Aloy who is not in the calculator', () => {
    const missing = STYGIAN_CHARACTERS.filter((name) => !match.character(name));
    expect(missing).toEqual(['Aloy']);
  });

  it('understands short names, nicknames and travelers', () => {
    expect(match.character('Kazuha')).toBe('kaedehara_kazuha');
    expect(match.character('Childe')).toBe('tartaglia');
    expect(match.character('Neuvilette')).toBe('neuvillette');
    expect(match.character('Raiden')).toBe('raiden_shogun');
    expect(match.character('Cryo MC')).toBe('traveler_cryo');
    expect(match.character('Hu Tao')).toBe('hu_tao');
  });

  it('finds every weapon by its image file', () => {
    expect(STYGIAN_WEAPON_FILES.filter((file) => !match.weapon(file))).toEqual([]);
    expect(match.weapon('Winter_s_Heavy_Heart.png')).toBe('winters_heavy_heart');
    expect(match.weapon('wolf_fang.webp')).toBe('wolf-fang');
    expect(match.weapon('tamayuratei_no_ohanashi.webp')).toBe('tamayuratei_no_ohanashi');
  });

  it('does not guess when a name fits several items', () => {
    expect(match.character('Ka')).toBeUndefined();
    expect(match.weapon('sacrificial.webp')).toBeUndefined();
  });
});

describe('reading a team slot', () => {
  it('takes the constellation and refinement from the slot texts', () => {
    const read = readSlot({ character: 'Mitya', texts: ['C2', 'Mitya', 'R5 Winter'], weaponFile: 'Winter_s_Heavy_Heart.png' }, match);
    expect(read.slot).toEqual({ characterId: 'mitya', constellation: 2, weaponId: 'winters_heavy_heart', refinement: 5 });
    expect(read.unknown).toEqual([]);
  });

  it('assumes C0 and R1 when the texts do not say', () => {
    expect(readSlot({ character: 'Bennett', texts: ['Bennett'] }, match).slot).toEqual({
      characterId: 'bennett',
      constellation: 0,
      refinement: 1,
    });
  });

  it('reports items it does not know', () => {
    const read = readSlot({ character: 'Aloy', texts: ['C0', 'Aloy', 'R1 Mystery'], weaponFile: 'mystery_bow.webp' }, match);
    expect(read.slot).toEqual({ constellation: 0, refinement: 1 });
    expect(read.unknown).toEqual(['Aloy', 'mystery bow']);
  });
});
