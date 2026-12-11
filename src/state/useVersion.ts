import { useMemo } from 'react';
import { gameData, genshinConfig } from '../data/genshin';
import { resolveVersion, versionRange } from '../model/versions';
import { useStore } from './store';

/** Game versions, newest first. */
export const VERSIONS_NEWEST_FIRST = [...genshinConfig.versions].sort((a, b) => b.start.localeCompare(a.start)).map((v) => v.version);

/** The version prices are computed for, whether it is the latest one, and when it runs. */
export function useVersion(): { version: string; latest: boolean; range: { start: string; end: string } } {
  const chosen = useStore((s) => s.settings.version);
  return useMemo(() => {
    const resolved = resolveVersion(genshinConfig, chosen);
    return { ...resolved, range: versionRange(genshinConfig, gameData, resolved.version) };
  }, [chosen]);
}
