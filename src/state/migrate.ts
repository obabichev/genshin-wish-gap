/** Version of the persisted state; bump it together with a step in `migrateState`. */
export const STORE_VERSION = 3;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Upgrades state saved by an older version of the app. */
export function migrateState(persisted: unknown, fromVersion: number): unknown {
  if (!isObject(persisted)) return {};
  let state = persisted;
  // v2: prices in wishes became the default instead of rarity in bits, which nobody had to pick before.
  if (fromVersion < 2 && isObject(state.settings) && state.settings.priceModel === 'logp') {
    state = { ...state, settings: { ...state.settings, priceModel: 'wishes' } };
  }
  // v3: the as-of date and the "since" date became game versions; fall back to the defaults.
  if (fromVersion < 3 && isObject(state.settings)) {
    const { asOf: _asOf, cohortStart: _cohortStart, ...settings } = state.settings;
    state = { ...state, settings };
  }
  return state;
}
