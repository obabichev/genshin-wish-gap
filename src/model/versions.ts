import { fromDay, toDay } from './dates';
import type { GameConfig, GameData, ModelSettings, UserSettings } from './types';

const byStart = (config: GameConfig) => [...config.versions].sort((a, b) => a.start.localeCompare(b.start));

/** The chosen version; an empty or unknown one means the latest version in the data. */
export function resolveVersion(config: GameConfig, version: string): { version: string; latest: boolean } {
  const versions = byStart(config);
  const latest = versions[versions.length - 1].version;
  const chosen = versions.some((v) => v.version === version) ? version : latest;
  return { version: chosen, latest: chosen === latest };
}

/** Dates a version runs: until the next version starts, or until its last banner ends. */
export function versionRange(config: GameConfig, data: GameData, version: string): { start: string; end: string } {
  const versions = byStart(config);
  const i = versions.findIndex((v) => v.version === version);
  const start = versions[i].start;
  if (i + 1 < versions.length) return { start, end: versions[i + 1].start };
  const lastBanner = data.banners.filter((b) => b.version === version).reduce((end, b) => (b.end > end ? b.end : end), '');
  return { start, end: lastBanner || fromDay(toDay(start) + config.versionDays) };
}

/** Turns the player's version choices into the dates the model works with. */
export function modelSettings(settings: UserSettings, config: GameConfig, data: GameData): ModelSettings {
  const { version, cohortVersion, ...rest } = settings;
  const cohort = config.versions.find((v) => v.version === cohortVersion);
  return {
    ...rest,
    asOf: versionRange(config, data, resolveVersion(config, version).version).end,
    cohortStart: cohort?.start ?? config.launchDate,
  };
}
