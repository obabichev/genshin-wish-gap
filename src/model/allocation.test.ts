import { describe, expect, it } from 'vitest';
import { allocatePulls } from './allocation';
import { toDay } from './dates';
import { banner, makeConfig, makeData, makeSettings } from './testWorld';

const LAUNCH = toDay('2020-01-01');
const pullsOf = (slots: ReturnType<typeof allocatePulls>, kind: string, featured?: string) =>
  slots.filter((s) => s.kind === kind && (featured === undefined || s.featured === featured)).reduce((a, s) => a + s.pulls, 0);

describe('allocatePulls', () => {
  it('splits event pulls between character and weapon banners by weaponShare', () => {
    const data = makeData([
      banner('character', '2020-01-01', '2020-02-12', ['lim5']),
      banner('weapon', '2020-01-01', '2020-02-12', ['limw5a', 'limw5b']),
    ]);
    const slots = allocatePulls(data, makeConfig(), makeSettings({ weaponShare: 0.5 }), LAUNCH);
    expect(pullsOf(slots, 'char')).toBeCloseTo(21, 9);
    expect(pullsOf(slots, 'weapon')).toBeCloseTo(21, 9);
  });

  it('gives each featured character of a dual banner an equal share', () => {
    const data = makeData([banner('character', '2020-01-01', '2020-02-12', ['lim5', 'lim5b'])]);
    const slots = allocatePulls(data, makeConfig(), makeSettings({ weaponShare: 0 }), LAUNCH);
    expect(pullsOf(slots, 'char', 'lim5')).toBeCloseTo(21, 9);
    expect(pullsOf(slots, 'char', 'lim5b')).toBeCloseTo(21, 9);
  });

  it('carries pulls over days without a banner to the next banner', () => {
    const data = makeData([
      banner('character', '2020-01-01', '2020-01-11', ['lim5']),
      banner('character', '2020-01-13', '2020-02-12', ['lim5b']),
    ]);
    const slots = allocatePulls(data, makeConfig(), makeSettings({ weaponShare: 0 }), LAUNCH);
    expect(pullsOf(slots, 'char', 'lim5')).toBeCloseTo(10, 9);
    expect(pullsOf(slots, 'char', 'lim5b')).toBeCloseTo(32, 9);
  });

  it('gives a late starter only later income plus the one-time backlog', () => {
    const data = makeData([banner('character', '2020-01-01', '2020-02-12', ['lim5'])]);
    const settings = makeSettings({ weaponShare: 0, oneTimeShare: 0.5, catchUpDays: 1 });
    const slots = allocatePulls(data, makeConfig(), settings, toDay('2020-01-22'));
    // 21 days of income (21) + half of the 21 pulls earned before the start (10.5)
    expect(pullsOf(slots, 'char')).toBeCloseTo(31.5, 9);
  });

  it('sends standard fates to the standard banner', () => {
    const config = makeConfig({ versions: [{ version: '1.0', start: '2020-01-01', eventFates: 0, standardFates: 10 }] });
    const slots = allocatePulls(makeData([]), config, makeSettings(), LAUNCH);
    expect(pullsOf(slots, 'standard')).toBeCloseTo(10, 9);
  });

  it('adds paid extra pulls to event income', () => {
    const data = makeData([banner('character', '2020-01-01', '2020-02-12', ['lim5'])]);
    const slots = allocatePulls(data, makeConfig(), makeSettings({ weaponShare: 0, extraPullsPerVersion: 21 }), LAUNCH);
    expect(pullsOf(slots, 'char')).toBeCloseTo(63, 9);
  });

  it('spreads paid extra pulls over each version correctly even if versions are listed out of order', () => {
    const config = makeConfig({
      versions: [
        { version: '2.0', start: '2020-02-12', eventFates: 0, standardFates: 0 },
        { version: '1.0', start: '2020-01-01', eventFates: 0, standardFates: 0 },
      ],
    });
    const data = makeData([banner('character', '2020-01-01', '2020-03-25', ['lim5'])]);
    const settings = makeSettings({ weaponShare: 0, extraPullsPerVersion: 42, asOf: '2020-03-25' });
    const slots = allocatePulls(data, config, settings, LAUNCH);
    expect(pullsOf(slots, 'char')).toBeCloseTo(84, 9);
  });

  it('gives character pulls only to character event banners, never to a concurrent chronicled banner', () => {
    const data = makeData([
      banner('character', '2020-01-01', '2020-02-12', ['lim5']),
      banner('chronicled', '2020-01-01', '2020-02-12', ['lim5b']),
    ]);
    const slots = allocatePulls(data, makeConfig(), makeSettings({ weaponShare: 0 }), LAUNCH);
    expect(pullsOf(slots, 'char', 'lim5')).toBeCloseTo(42, 9);
    expect(slots.every((s) => data.banners[s.bannerIndex]?.type !== 'chronicled')).toBe(true);
  });

  it('ignores banners after the as-of date', () => {
    const data = makeData([banner('character', '2020-03-01', '2020-03-20', ['lim5'])]);
    const slots = allocatePulls(data, makeConfig(), makeSettings({ weaponShare: 0 }), LAUNCH);
    expect(pullsOf(slots, 'char')).toBe(0);
  });
});
