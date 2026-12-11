import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SquadSlot } from '../model/pricing';
import type { UserSettings } from '../model/types';
import { en } from '../i18n/en';
import type { Lang } from '../i18n/format';
import { ru } from '../i18n/ru';
import { translateDefaultName } from '../i18n/squadNames';
import { newSquadsFrom } from './backup';
import { gameData } from '../data/genshin';
import { forgetUnknownItems } from './known';
import { migrateState, STORE_VERSION } from './migrate';
import type { SharedSquad } from './share';

export const SLOTS_PER_SQUAD = 4;

export interface Squad {
  id: string;
  name: string;
  slots: SquadSlot[];
}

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

const emptySlot = (): SquadSlot => ({ constellation: 0, refinement: 1 });
const newId = () => Math.random().toString(36).slice(2, 10);
const knownIds = new Set([...gameData.characters.map((c) => c.id), ...gameData.weapons.map((w) => w.id)]);
const isKnown = (id: string) => knownIds.has(id);

export const newSquad = (name: string, slots?: SquadSlot[]): Squad => ({
  id: newId(),
  name,
  slots: Array.from({ length: SLOTS_PER_SQUAD }, (_, i) => (slots?.[i] ? forgetUnknownItems(slots[i], isKnown) : emptySlot())),
});

const dict = (lang: Lang) => (lang === 'ru' ? ru : en);

interface State {
  /** UI language; English by default. */
  lang: Lang;
  setLang: (lang: Lang) => void;
  squads: Squad[];
  activeId: string;
  settings: SettingsState;
  setSettings: (patch: Partial<SettingsState>) => void;
  resetSettings: () => void;
  setActive: (id: string) => void;
  addSquad: (squad?: Squad) => void;
  duplicateSquad: (id: string) => void;
  removeSquad: (id: string) => void;
  renameSquad: (id: string, name: string) => void;
  updateSlot: (id: string, index: number, patch: Partial<SquadSlot>) => void;
  clearSlot: (id: string, index: number) => void;
  /** Adds squads that are not present yet and applies settings; returns the number of squads added. */
  importBackup: (squads: SharedSquad[], settings: Partial<SettingsState>) => number;
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      lang: 'en',
      setLang: (lang) =>
        set((s) => ({
          lang,
          squads: s.squads.map((q) => {
            const name = translateDefaultName(q.name, dict(s.lang), dict(lang));
            return name === q.name ? q : { ...q, name };
          }),
        })),
      // New players start without squads; the home page offers to create one.
      squads: [],
      activeId: '',
      settings: DEFAULT_SETTINGS,
      setSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      resetSettings: () => set({ settings: DEFAULT_SETTINGS }),
      setActive: (activeId) => set({ activeId }),
      addSquad: (squad) => {
        const t = dict(get().lang).squads;
        const count = get().squads.length;
        const created = squad ?? newSquad(count ? t.numbered(count + 1) : t.defaultName);
        set((s) => ({ squads: [...s.squads, created], activeId: created.id }));
      },
      duplicateSquad: (id) => {
        const src = get().squads.find((q) => q.id === id);
        if (!src) return;
        const copy = newSquad(`${src.name}${dict(get().lang).squads.copySuffix}`, structuredClone(src.slots));
        set((s) => ({ squads: [...s.squads, copy], activeId: copy.id }));
      },
      removeSquad: (id) =>
        set((s) => {
          const squads = s.squads.filter((q) => q.id !== id);
          const activeId = squads.some((q) => q.id === s.activeId) ? s.activeId : (squads[0]?.id ?? '');
          return { squads, activeId };
        }),
      renameSquad: (id, name) => set((s) => ({ squads: s.squads.map((q) => (q.id === id ? { ...q, name } : q)) })),
      updateSlot: (id, index, patch) =>
        set((s) => ({
          squads: s.squads.map((q) =>
            q.id === id ? { ...q, slots: q.slots.map((slot, i) => (i === index ? { ...slot, ...patch } : slot)) } : q,
          ),
        })),
      importBackup: (incoming, settings) => {
        const fallback = dict(get().lang).squads.untitled;
        const added = newSquadsFrom(get().squads, incoming).map((q) => newSquad(q.name || fallback, q.slots));
        set((s) => ({
          squads: [...s.squads, ...added],
          activeId: added[0]?.id ?? s.activeId,
          settings: { ...s.settings, ...settings },
        }));
        return added.length;
      },
      clearSlot: (id, index) =>
        set((s) => ({
          squads: s.squads.map((q) => (q.id === id ? { ...q, slots: q.slots.map((slot, i) => (i === index ? emptySlot() : slot)) } : q)),
        })),
    }),
    {
      name: 'genshin-squad-cost:v1',
      version: STORE_VERSION,
      migrate: (persisted, version) => migrateState(persisted, version) as State,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State>;
        const squads = p.squads?.map((q) => ({ ...q, slots: q.slots.map((slot) => forgetUnknownItems(slot, isKnown)) }));
        return { ...current, ...p, ...(squads ? { squads } : {}), settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) } };
      },
    },
  ),
);
