import type { SquadSlot } from '../model/pricing';

/** Clears items the app no longer has (e.g. a removed character) from a saved or shared slot. */
export function forgetUnknownItems(slot: SquadSlot, known: (id: string) => boolean): SquadSlot {
  const characterGone = slot.characterId !== undefined && !known(slot.characterId);
  const weaponGone = slot.weaponId !== undefined && !known(slot.weaponId);
  if (!characterGone && !weaponGone) return slot;
  const { characterId, weaponId, ...rest } = slot;
  return {
    ...rest,
    ...(characterGone ? { constellation: 0 } : { characterId }),
    ...(weaponGone ? { refinement: 1 } : weaponId !== undefined ? { weaponId } : {}),
  };
}
