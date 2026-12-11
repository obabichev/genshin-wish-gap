import { useDeferredValue, useMemo } from 'react';
import { gameData, genshinConfig } from '../data/genshin';
import { todayIso } from '../model/dates';
import { computePrices, type PriceTable } from '../model/pricing';
import { useStore } from './store';

/** Price table for the current settings. Recomputed (≈0.3 s) only when settings change. */
export function usePrices(): { table: PriceTable; stale: boolean } {
  const settings = useStore((s) => s.settings);
  const deferred = useDeferredValue(settings);
  const table = useMemo(
    () => computePrices(gameData, genshinConfig, { ...deferred, asOf: deferred.asOf || todayIso() }),
    [deferred],
  );
  return { table, stale: deferred !== settings };
}
