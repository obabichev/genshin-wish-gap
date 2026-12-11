import { describe, expect, it } from 'vitest';
import { makeBackup, newSquadsFrom, parseBackup } from './backup';
import { DEFAULT_SETTINGS } from './store';

const squads = [
  {
    id: 'a1',
    name: 'Моно-гидро',
    slots: [
      { characterId: 'furina', constellation: 1, weaponId: 'splendor_of_tranquil_waters', refinement: 1 },
      { constellation: 0, refinement: 1 },
    ],
  },
];
const settings = { ...DEFAULT_SETTINGS, weaponShare: 0.3, priceModel: 'logp' as const };

describe('backup file', () => {
  it('round-trips squads and settings', () => {
    const parsed = parseBackup(makeBackup(squads, settings));
    expect(parsed).not.toBeNull();
    expect(parsed!.squads).toEqual([{ name: 'Моно-гидро', slots: squads[0].slots }]);
    expect(parsed!.settings).toEqual(settings);
  });

  it('accepts every price model', () => {
    for (const priceModel of ['wishes', 'logp', 'inverse'] as const) {
      expect(parseBackup(makeBackup(squads, { ...settings, priceModel }))!.settings.priceModel).toBe(priceModel);
    }
  });

  it('keeps game versions', () => {
    expect(parseBackup(makeBackup(squads, { ...settings, version: '6.0', cohortVersion: '3.2' }))!.settings).toMatchObject({ version: '6.0', cohortVersion: '3.2' });
    expect(parseBackup(makeBackup(squads, { ...settings, version: '' }))!.settings.version).toBe('');
  });

  it('rejects files that are not our backups', () => {
    expect(parseBackup('not json')).toBeNull();
    expect(parseBackup('{"squads": []}')).toBeNull();
    expect(parseBackup('[]')).toBeNull();
  });

  it('normalizes broken slots and drops unknown or invalid settings', () => {
    const text = JSON.stringify({
      app: 'genshin-squad-cost',
      version: 1,
      squads: [{ name: 42, slots: [{ characterId: 'x', constellation: 99, refinement: -3 }, 'junk'] }],
      settings: { weaponShare: 7, priceModel: 'magic', hacker: true, catchUpDays: 90, version: 'latest', cohortVersion: '4.0', asOf: '2024-01-01' },
    });
    const parsed = parseBackup(text)!;
    expect(parsed.squads[0].name).toBe('42');
    expect(parsed.squads[0].slots).toEqual([
      { characterId: 'x', constellation: 6, refinement: 1 },
      { constellation: 0, refinement: 1 },
    ]);
    expect(parsed.settings).toEqual({ weaponShare: 1, catchUpDays: 90, cohortVersion: '4.0' });
  });
});

describe('newSquadsFrom', () => {
  it('skips squads that already exist with the same name and slots', () => {
    const incoming = [
      { name: 'Моно-гидро', slots: squads[0].slots },
      { name: 'Другой', slots: [{ characterId: 'bennett', constellation: 6, refinement: 1 }] },
    ];
    expect(newSquadsFrom(squads, incoming).map((s) => s.name)).toEqual(['Другой']);
  });
});
