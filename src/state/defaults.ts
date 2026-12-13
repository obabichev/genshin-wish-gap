import type { UserSettings } from '../model/types';

/** Model settings as the player picks them; an empty `version` means the latest one. */
export type SettingsState = UserSettings;

export const DEFAULT_SETTINGS: SettingsState = {
  version: '',
  weaponShare: 0.5,
  extraPullsPerVersion: 0,
  cohortMode: 'all',
  cohortVersion: '4.0',
  oneTimeShare: 0.25,
  catchUpDays: 180,
  priceModel: 'wishes',
};
