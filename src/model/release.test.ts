import { describe, expect, it } from 'vitest';
import { characterReleaseDates } from './release';
import { banner, makeConfig, makeData } from './testWorld';

describe('characterReleaseDates', () => {
  it('dates a character by the first banner it appeared on', () => {
    const data = makeData([
      banner('character', '2020-03-01', '2020-03-20', ['lim5'], ['new4']),
      banner('character', '2020-02-01', '2020-02-20', ['lim5']),
    ]);
    const dates = characterReleaseDates(data, makeConfig());
    expect(dates.get('lim5')).toBe('2020-02-01');
    expect(dates.get('new4')).toBe('2020-03-01');
  });

  it('dates the launch roster, standard 5★ and free characters by when players could get them', () => {
    const config = makeConfig({
      standardChars5: [{ id: 'std5', from: '2020-01-01' }, { id: 'lim5b', from: '2020-05-01' }],
      gifts: [{ date: '2020-04-01', options: ['lim5'], permanent: false, note: { en: '', ru: '' } }],
      freeItems: ['traveler'],
    });
    const dates = characterReleaseDates(makeData([]), config);
    expect(dates.get('std5')).toBe('2020-01-01');
    expect(dates.get('pool4')).toBe('2020-01-01');
    expect(dates.get('traveler')).toBe('2020-01-01');
    expect(dates.get('lim5')).toBe('2020-04-01');
    expect(dates.get('lim5b')).toBe('2020-05-01');
    expect(dates.has('new4')).toBe(false);
  });

  it('takes the earliest source', () => {
    const data = makeData([banner('character', '2020-03-01', '2020-03-20', ['lim5b'])]);
    const config = makeConfig({ standardChars5: [{ id: 'lim5b', from: '2020-05-01' }] });
    expect(characterReleaseDates(data, config).get('lim5b')).toBe('2020-03-01');
  });

  it('uses an explicit release version over every other source', () => {
    const config = makeConfig({
      versions: [
        { version: '1.0', start: '2020-01-01', eventFates: 0, standardFates: 0 },
        { version: '1.1', start: '2020-02-12', eventFates: 0, standardFates: 0 },
      ],
      freeItems: ['traveler'],
      characterReleases: { traveler: '1.1' },
    });
    expect(characterReleaseDates(makeData([]), config).get('traveler')).toBe('2020-02-12');
  });

  it('ignores weapon banners', () => {
    const data = makeData([banner('weapon', '2020-03-01', '2020-03-20', ['limw5a'])]);
    expect(characterReleaseDates(data, makeConfig()).has('limw5a')).toBe(false);
  });
});
