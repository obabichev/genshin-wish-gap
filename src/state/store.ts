import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SquadSlot } from '../model/pricing';
import type { ModelSettings } from '../model/types';
import { newSquadsFrom } from './backup';
import type { SharedSquad } from './share';

export const SLOTS_PER_SQUAD = 4;

export interface Squad {
  id: string;
  name: string;
  slots: SquadSlot[];
}

/** Model settings; an empty `asOf` means "today". */
export type SettingsState = ModelSettings;

export const DEFAULT_SETTINGS: SettingsState = {
  asOf: '',
  weaponShare: 0.5,
  extraPullsPerVersion: 0,
  cohortMode: 'all',
  cohortStart: '2023-01-01',
  oneTimeShare: 0.25,
  catchUpDays: 180,
  priceModel: 'logp',
};

const emptySlot = (): SquadSlot => ({ constellation: 0, refinement: 1 });
const newId = () => Math.random().toString(36).slice(2, 10);
export const newSquad = (name: string, slots?: SquadSlot[]): Squad => ({
  id: newId(),
  name,
  slots: Array.from({ length: SLOTS_PER_SQUAD }, (_, i) => slots?.[i] ?? emptySlot()),
});

interface State {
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

const first = newSquad('Мой отряд');

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      squads: [first],
      activeId: first.id,
      settings: DEFAULT_SETTINGS,
      setSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      resetSettings: () => set({ settings: DEFAULT_SETTINGS }),
      setActive: (activeId) => set({ activeId }),
      addSquad: (squad) => {
        const created = squad ?? newSquad(`Отряд ${get().squads.length + 1}`);
        set((s) => ({ squads: [...s.squads, created], activeId: created.id }));
      },
      duplicateSquad: (id) => {
        const src = get().squads.find((q) => q.id === id);
        if (!src) return;
        const copy = newSquad(`${src.name} (копия)`, structuredClone(src.slots));
        set((s) => ({ squads: [...s.squads, copy], activeId: copy.id }));
      },
      removeSquad: (id) =>
        set((s) => {
          let squads = s.squads.filter((q) => q.id !== id);
          if (!squads.length) squads = [newSquad('Мой отряд')];
          const activeId = squads.some((q) => q.id === s.activeId) ? s.activeId : squads[0].id;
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
        const added = newSquadsFrom(get().squads, incoming).map((q) => newSquad(q.name || 'Отряд', q.slots));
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
      version: 1,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State>;
        return { ...current, ...p, settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) } };
      },
    },
  ),
);
