import { describe, expect, it } from 'vitest';
import { gameData, genshinConfig } from '../../src/data/genshin';
import { buildPriceExport, exportedSquadCost } from '../../src/model/export';
import { DEFAULT_SETTINGS } from '../../src/state/defaults';
import { decodeShareLink } from '../../src/state/share';
import { createMatcher, readSlot } from './match';
import { describeTeam, SITE_URL } from './team';

const exported = buildPriceExport(gameData, genshinConfig, DEFAULT_SETTINGS, '2026-12-13');
const match = createMatcher(exported);
const team = [
  readSlot({ character: 'Mitya', texts: ['C0', 'Mitya', 'R5 Winter'], weaponFile: 'Winter_s_Heavy_Heart.png' }, match),
  readSlot({ character: 'Valeriy', texts: ['C6', 'Valeriy', 'R5 Fav Sword'], weaponFile: 'favonius_sword.webp' }, match),
];

describe('describing a stygian.moe team', () => {
  it('prices the team like the calculator', () => {
    const d = describeTeam(exported, team, 'en');
    expect(d.total).toBeCloseTo(
      exportedSquadCost(
        exported,
        team.map((r) => r.slot),
      ),
      5,
    );
    expect(d.label).toBe(`WG ${Math.round(d.total)}`);
  });

  it("explains the number in the first tooltip line, in the reader's language", () => {
    const total = Math.round(describeTeam(exported, team, 'en').total);
    expect(describeTeam(exported, team, 'en').details[0]).toBe(
      `Wish Gap · 7.2: ${total} wishes an average F2P player is short of this team`,
    );
    expect(describeTeam(exported, team, 'ru').details[0]).toMatch(new RegExp(`^Wish Gap · 7\\.2: ${total} (крутка|крутки|круток)`));
  });

  it('breaks the price down by item', () => {
    const lines = describeTeam(exported, team, 'en').details;
    expect(lines).toContainEqual(expect.stringMatching(/^C6 Valeriy: \d+$/));
    expect(lines).toContainEqual(expect.stringMatching(/^R5 Winter's Heavy Heart: \d+$/));
  });

  it('links to the same squad in the calculator, priced at the latest version', () => {
    const url = describeTeam(exported, team, 'en').url;
    expect(url.startsWith(`${SITE_URL}#s=`)).toBe(true);
    const link = decodeShareLink(url.split('#s=')[1]);
    expect(link?.slots).toEqual(team.map((r) => r.slot));
    expect(link?.version).toBe('');
  });

  it('warns about items it could not price', () => {
    const withUnknown = [...team, readSlot({ character: 'Aloy', texts: ['C0'] }, match)];
    const d = describeTeam(exported, withUnknown, 'en');
    expect(d.unknown).toEqual(['Aloy']);
    expect(d.details.at(-1)).toMatch(/Aloy/);
  });
});
