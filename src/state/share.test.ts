import { describe, expect, it } from 'vitest';
import { changedSettings, decodeShareLink, encodeShareLink, type SharedLink } from './share';

const squad = {
  name: 'Нация: огонь',
  slots: [
    { characterId: 'mavuika', constellation: 2, weaponId: 'a_thousand_blazing_suns', refinement: 1 },
    { constellation: 0, refinement: 1 },
    { characterId: 'bennett', constellation: 6, weaponId: 'sapwood_blade', refinement: 5 },
    { constellation: 0, refinement: 1 },
  ],
};

const toBase64Url = (text: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

describe('share links', () => {
  const link: SharedLink = { ...squad, version: '7.2', settings: { priceModel: 'logp', extraPullsPerVersion: 24 } };

  it('round-trips the squad, the game version and the model settings', () => {
    expect(decodeShareLink(encodeShareLink(link))).toEqual(link);
  });

  it('produces a URL-safe string', () => {
    expect(encodeShareLink(link)).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('opens links made before versions were shared', () => {
    const old = toBase64Url(JSON.stringify({ n: 'old', s: [['bennett', 6, 'sapwood_blade', 5]] }));
    expect(decodeShareLink(old)).toEqual({
      name: 'old',
      slots: [{ characterId: 'bennett', constellation: 6, weaponId: 'sapwood_blade', refinement: 5 }],
      version: '',
      settings: {},
    });
  });

  it('returns null for garbage', () => {
    expect(decodeShareLink('%%%not-base64')).toBeNull();
    expect(decodeShareLink(toBase64Url('{"x":1}'))).toBeNull();
  });

  it('clamps constellations and refinements and drops bad versions and settings', () => {
    const code = toBase64Url(
      JSON.stringify({
        n: 'x',
        s: [['a', 9, 'b', 0]],
        v: '../7.2',
        o: { priceModel: 'gold', weaponShare: 5, version: '1.0', unknown: 1 },
      }),
    );
    expect(decodeShareLink(code)).toEqual({
      name: 'x',
      slots: [{ characterId: 'a', constellation: 6, weaponId: 'b', refinement: 1 }],
      version: '',
      settings: { weaponShare: 1 },
    });
  });
});

describe('changedSettings', () => {
  it('keeps only settings that differ from the defaults, never the version', () => {
    const defaults = { version: '', priceModel: 'wishes', extraPullsPerVersion: 0, weaponShare: 0.5 };
    const settings = { version: '7.0', priceModel: 'wishes', extraPullsPerVersion: 24, weaponShare: 0.5 };
    expect(changedSettings(settings, defaults)).toEqual({ extraPullsPerVersion: 24 });
  });
});
