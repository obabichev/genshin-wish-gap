export type Element = 'anemo' | 'cryo' | 'dendro' | 'electro' | 'geo' | 'hydro' | 'pyro' | string;
export type WeaponType = 'sword' | 'claymore' | 'polearm' | 'bow' | 'catalyst' | string;

export interface Character {
  id: string;
  name: string;
  nameRu?: string;
  rarity: number;
  element: Element | null;
  weapon: WeaponType | null;
}

export interface Weapon {
  id: string;
  name: string;
  nameRu?: string;
  rarity: number;
  type: WeaponType | null;
  source: string;
}

export type BannerType = 'character' | 'weapon' | 'chronicled';

export interface Banner {
  type: BannerType;
  name: string;
  /** YYYY-MM-DD, inclusive */
  start: string;
  /** YYYY-MM-DD, exclusive (the banner ends during this day) */
  end: string;
  version: string | null;
  featured5: string[];
  featured4: string[];
}

export interface GameData {
  characters: Character[];
  weapons: Weapon[];
  banners: Banner[];
}

/** A display string in every UI language. */
export interface Localized {
  en: string;
  ru: string;
}

/** Free pulls a F2P player gets during a game version. */
export interface VersionIncome {
  version: string;
  /** YYYY-MM-DD */
  start: string;
  /** Intertwined Fates (incl. primogems / 160). */
  eventFates: number;
  /** Acquaint Fates. */
  standardFates: number;
  note?: Localized;
}

/** Gacha rules that changed over time; each entry applies from `from` onwards. */
export interface RuleSet {
  from: string;
  /** Chance to win a non-guaranteed 50/50 on the character banner. */
  charWin: number;
  /** Fate points needed for Epitomized Path (0 = no path). */
  weaponFatePoints: number;
  /** Chance that a non-guaranteed weapon banner 5★ is featured. */
  weaponFeaturedChance: number;
}

export interface Gift {
  date: string;
  /** One id = fixed gift; several = "choose one of" selector. */
  options: string[];
  /** Permanent sources can be obtained by any player who starts later. */
  permanent: boolean;
  note: Localized;
}

export interface GameConfig {
  launchDate: string;
  /** Typical version length in days, used for the last known version. */
  versionDays: number;
  versions: VersionIncome[];
  rules: RuleSet[];
  /** 5★ characters in the standard pool and the date they joined. */
  standardChars5: { id: string; from: string }[];
  standardWeapons5: string[];
  standardWeapons4: string[];
  /** 4★ characters in the off-banner pool at launch. Others join after their debut banner. */
  launchPool4: string[];
  gifts: Gift[];
  /** Items that are free for everybody and never priced (e.g. the Traveler). */
  freeItems: string[];
  /** Release version of characters that never had a banner, e.g. each Traveler element. */
  characterReleases: Record<string, string>;
  /** Free constellation seasons for owned 5★ characters, oldest first. */
  constellationSeasons: ConstellationSeason[];
}

/** A season of "To Temper Thyself and Journey Far": one free constellation for an owned pool 5★. */
export interface ConstellationSeason {
  number: number;
  start: string;
  /** Exclusive; the reward counts from this date. */
  end: string;
  pool: string[];
}

export type CohortMode = 'all' | 'veteran' | 'since';
export type PriceModel = 'wishes' | 'logp' | 'inverse';

export interface ModelSettings {
  /** Date the prices are computed for, YYYY-MM-DD. */
  asOf: string;
  /** Share of event pulls going to the weapon banner (0..1). */
  weaponShare: number;
  /** Extra (paid) Intertwined Fates per version on top of F2P income. */
  extraPullsPerVersion: number;
  cohortMode: CohortMode;
  /** Player start date for cohortMode = 'since'. */
  cohortStart: string;
  /** Share of each version's income that is one-time content a newcomer can still collect. */
  oneTimeShare: number;
  /** Days a newcomer needs to collect the one-time backlog. */
  catchUpDays: number;
  priceModel: PriceModel;
}

/** Settings as the player picks them: game versions instead of dates. */
export interface UserSettings extends Omit<ModelSettings, 'asOf' | 'cohortStart'> {
  /** Prices after all banners of this version; '' means the latest version in the data. */
  version: string;
  /** Version a cohortMode = 'since' player started in. */
  cohortVersion: string;
}
