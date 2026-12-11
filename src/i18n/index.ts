import { useMemo } from 'react';
import type { Character, Weapon } from '../model/types';
import { useStore } from '../state/store';
import { displayName, itemName } from '../ui/catalog';
import { en, type Dict } from './en';
import { makeFormatters, type Formatters, type Lang } from './format';
import { ru } from './ru';

export type { Dict, Lang };

export const dictionaries: Record<Lang, Dict> = { en, ru };

export interface Localization {
  lang: Lang;
  t: Dict;
  fmt: Formatters;
  /** Name of a character or weapon in the current language. */
  name: (item: Pick<Character | Weapon, 'name' | 'nameRu'>) => string;
  nameOf: (id: string | undefined) => string;
}

export function useL(): Localization {
  const lang = useStore((s) => s.lang);
  return useMemo(
    () => ({
      lang,
      t: dictionaries[lang],
      fmt: makeFormatters(lang),
      name: (item) => displayName(item, lang),
      nameOf: (id) => itemName(id, lang),
    }),
    [lang],
  );
}
