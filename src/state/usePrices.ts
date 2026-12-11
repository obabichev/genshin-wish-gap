import { useDeferredValue, useMemo } from 'react';
import { gameData, genshinConfig } from '../data/genshin';
import { computePrices, type PriceTable } from '../model/pricing';
import { modelSettings } from '../model/versions';
import { useStore } from './store';

/** Price table for the current settings. Recomputed (≈0.3 s) only when settings change. */
export function usePrices(): { table: PriceTable; stale: boolean } {
  const settings = useStore((s) => s.settings);
  const deferred = useDeferredValue(settings);
  const table = useMemo(
    () => computePrices(gameData, genshinConfig, modelSettings(deferred, genshinConfig, gameData)),
    [deferred],
  );
  return { table, stale: deferred !== settings };
}
