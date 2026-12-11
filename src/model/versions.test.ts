import { describe, expect, it } from 'vitest';
import { banner, makeConfig, makeData } from './testWorld';
import type { UserSettings } from './types';
import { modelSettings, resolveVersion, versionRange } from './versions';

const config = makeConfig({
  versions: [
    { version: '1.1', start: '2020-02-12', eventFates: 0, standardFates: 0 },
    { version: '1.0', start: '2020-01-01', eventFates: 0, standardFates: 0 },
  ],
});
const data = makeData([
  { ...banner('character', '2020-02-12', '2020-03-03', ['lim5']), version: '1.1' },
  { ...banner('weapon', '2020-03-03', '2020-03-24', ['limw5a']), version: '1.1' },
]);
const user: UserSettings = {
  version: '',
  weaponShare: 0.5,
  extraPullsPerVersion: 0,
  cohortMode: 'since',
  cohortVersion: '1.1',
  oneTimeShare: 0,
  catchUpDays: 1,
  priceModel: 'wishes',
};

describe('versions', () => {
  it('treats an empty or unknown version as the latest one', () => {
    expect(resolveVersion(config, '')).toEqual({ version: '1.1', latest: true });
    expect(resolveVersion(config, '9.9')).toEqual({ version: '1.1', latest: true });
    expect(resolveVersion(config, '1.1')).toEqual({ version: '1.1', latest: true });
    expect(resolveVersion(config, '1.0')).toEqual({ version: '1.0', latest: false });
  });

  it('ends a version when the next one starts, or when its last banner ends', () => {
    expect(versionRange(config, data, '1.0')).toEqual({ start: '2020-01-01', end: '2020-02-12' });
    expect(versionRange(config, data, '1.1')).toEqual({ start: '2020-02-12', end: '2020-03-24' });
    expect(versionRange(config, makeData([]), '1.1')).toEqual({ start: '2020-02-12', end: '2020-03-25' });
  });

  it('prices a version after all of its banners and starts "since" players at its beginning', () => {
    const s = modelSettings({ ...user, version: '1.0' }, config, data);
    expect(s.asOf).toBe('2020-02-12');
    expect(s.cohortStart).toBe('2020-02-12');
    expect(modelSettings(user, config, data).asOf).toBe('2020-03-24');
    expect(modelSettings({ ...user, cohortVersion: '0.1' }, config, data).cohortStart).toBe(config.launchDate);
    expect(s).not.toHaveProperty('version');
    expect(s).not.toHaveProperty('cohortVersion');
  });
});
