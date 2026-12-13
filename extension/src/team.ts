/** The price shown next to a stygian.moe team: total, per-item breakdown and a link to the calculator. */

import { makeFormatters, type Lang } from '../../src/i18n/format';
import { exportedPrice, type PriceExport } from '../../src/model/export';
import { encodeShareLink } from '../../src/state/share';
import type { ReadSlot } from './match';

export const SITE_URL = 'https://obabichev.github.io/genshin-wish-gap/';

const TEXT = {
  en: {
    title: (version: string, wishes: string) => `Wish Gap · ${version}: ${wishes} an average F2P player is short of this team`,
    unknown: (names: string) => `Not counted (unknown to the calculator): ${names}`,
    squadName: 'Team from stygian.moe',
  },
  ru: {
    title: (version: string, wishes: string) => `Wish Gap · ${version}: ${wishes} в среднем не хватает F2P-игроку на этот отряд`,
    unknown: (names: string) => `Не учтены (калькулятор их не знает): ${names}`,
    squadName: 'Отряд со stygian.moe',
  },
};

export interface TeamDescription {
  total: number;
  /** "WG 885" */
  label: string;
  /** Tooltip lines: what the number means, then one line per priced item. */
  details: string[];
  unknown: string[];
  /** The team in the calculator, at the latest version. */
  url: string;
}

export function describeTeam(exported: PriceExport, team: ReadSlot[], lang: Lang): TeamDescription {
  const text = TEXT[lang];
  const nameOf = (id: string) => (lang === 'ru' && exported.items[id].nameRu) || exported.items[id].name;
  const details: string[] = [];
  let total = 0;
  const add = (label: string, price: number) => {
    total += price;
    details.push(`${label}: ${Math.round(price)}`);
  };
  for (const { slot } of team) {
    if (slot.characterId)
      add(`C${slot.constellation} ${nameOf(slot.characterId)}`, exportedPrice(exported, slot.characterId, slot.constellation + 1));
    if (slot.weaponId) add(`R${slot.refinement} ${nameOf(slot.weaponId)}`, exportedPrice(exported, slot.weaponId, slot.refinement));
  }
  const unknown = team.flatMap((r) => r.unknown);
  if (unknown.length) details.push(text.unknown(unknown.join(', ')));
  const cost = makeFormatters(lang).cost(total, 'wishes');
  details.unshift(text.title(exported.version, `${cost.value} ${cost.unit}`));
  const code = encodeShareLink({ name: text.squadName, slots: team.map((r) => r.slot), version: '', settings: {} });
  return { total, label: `WG ${cost.value}`, details, unknown, url: `${SITE_URL}#s=${code}` };
}
