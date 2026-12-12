import { CloseButton, Group, SegmentedControl, Stack, Text, Tooltip } from '@mantine/core';
import { useMemo, type ReactNode } from 'react';
import { track } from '../analytics';
import { useL } from '../i18n';
import type { PriceTable, SquadSlot } from '../model/pricing';
import { useStore } from '../state/store';
import { CharacterPicker } from './CharacterPicker';
import { characterById, ELEMENT_COLORS, weaponById, weaponsFor } from './catalog';
import { ItemFacts } from './ItemFacts';
import { ItemIcon } from './ItemIcon';
import { ItemPicker } from './ItemPicker';

const CONSTELLATIONS = Array.from({ length: 7 }, (_, i) => ({ value: String(i), label: `C${i}` }));
const REFINEMENTS = Array.from({ length: 5 }, (_, i) => ({ value: String(i + 1), label: `R${i + 1}` }));

interface Props {
  squadId: string;
  index: number;
  slot: SquadSlot;
  table: PriceTable;
  cost: { character: number; weapon: number; total: number };
}

export function SlotCard({ squadId, index, slot, table, cost }: Props) {
  const { lang, t } = useL();
  const updateSlot = useStore((s) => s.updateSlot);
  const clearSlot = useStore((s) => s.clearSlot);
  const character = slot.characterId ? characterById.get(slot.characterId) : undefined;
  const weapon = slot.weaponId ? weaponById.get(slot.weaponId) : undefined;

  const weaponOptions = useMemo(() => {
    const all = weaponsFor(lang);
    return character?.weapon ? all.filter((w) => w.type === character.weapon) : all;
  }, [character?.weapon, lang]);

  const setCharacter = (id: string | undefined) => {
    const next = id ? characterById.get(id) : undefined;
    const keepWeapon = weapon && next?.weapon && weapon.type === next.weapon;
    updateSlot(squadId, index, { characterId: id, constellation: 0, ...(keepWeapon ? {} : { weaponId: undefined, refinement: 1 }) });
    if (id) track('character-pick', { id });
  };

  return (
    <div className="gi-card slot-card">
      <SlotHero
        slot={slot}
        emptyTitle={t.slot.title(index + 1)}
        emptyHint={t.slot.pickCharacter}
        action={
          (slot.characterId || slot.weaponId) && (
            <CloseButton className="slot-card__clear" aria-label={t.slot.clear} onClick={() => clearSlot(squadId, index)} />
          )
        }
      />

      <Stack gap="xs" p="sm">
        <CharacterPicker
          label={t.slot.character}
          placeholder={t.slot.searchName}
          value={slot.characterId}
          onChange={setCharacter}
          table={table}
        />
        <SegmentedControl
          size="xs"
          fullWidth
          data={CONSTELLATIONS}
          value={String(slot.constellation)}
          disabled={!character}
          onChange={(v) => updateSlot(squadId, index, { constellation: Number(v) })}
        />

        <Group gap="sm" wrap="nowrap" align="flex-end">
          <ItemIcon id={slot.weaponId} size={44} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <ItemPicker
              label={t.slot.weapon}
              placeholder={character?.weapon ? t.weaponTypes[character.weapon] : t.slot.searchName}
              items={weaponOptions}
              value={slot.weaponId}
              onChange={(id) => {
                updateSlot(squadId, index, { weaponId: id, refinement: 1 });
                if (id) track('weapon-pick', { id });
              }}
              table={table}
            />
          </div>
        </Group>
        <SegmentedControl
          size="xs"
          fullWidth
          data={REFINEMENTS}
          value={String(slot.refinement)}
          disabled={!weapon}
          onChange={(v) => updateSlot(squadId, index, { refinement: Number(v) })}
        />

        <SlotCost slot={slot} cost={cost} table={table} />
      </Stack>
    </div>
  );
}

/** Character portrait, name and element of a slot; `action` sits in the corner (e.g. a clear button). */
export function SlotHero({
  slot,
  emptyTitle,
  emptyHint,
  action,
}: {
  slot: SquadSlot;
  emptyTitle: string;
  emptyHint?: string;
  action?: ReactNode;
}) {
  const { t, name } = useL();
  const character = slot.characterId ? characterById.get(slot.characterId) : undefined;
  const elementColor = character?.element ? ELEMENT_COLORS[character.element] : undefined;
  return (
    <div className={`slot-card__hero rarity-bg-${character?.rarity ?? 0}`}>
      <ItemIcon id={slot.characterId} size={76} badge={character ? `C${slot.constellation}` : undefined} />
      <div className="slot-card__title">
        <Text fw={800} size="lg" lh={1.15} c="#fff" className="text-shadow">
          {character ? name(character) : emptyTitle}
        </Text>
        {character ? (
          <Group gap={6} mt={4}>
            {character.element && elementColor && (
              <span className="element-chip" style={{ '--el': elementColor } as React.CSSProperties}>
                {t.elements[character.element]}
              </span>
            )}
            {character.weapon && <span className="muted-chip">{t.weaponTypes[character.weapon]}</span>}
          </Group>
        ) : (
          emptyHint && (
            <Text size="sm" c="rgba(255,255,255,0.7)">
              {emptyHint}
            </Text>
          )
        )}
      </div>
      {action}
    </div>
  );
}

/** Character, weapon and slot prices; hovering a part explains it. */
export function SlotCost({ slot, cost, table }: { slot: SquadSlot; cost: Props['cost']; table: PriceTable }) {
  const { t, fmt } = useL();
  return (
    <div className="slot-card__cost">
      <CostPart
        label={t.slot.character}
        value={cost.character}
        id={slot.characterId}
        copies={slot.constellation + 1}
        copiesLabel={`C${slot.constellation}`}
        table={table}
      />
      <CostPart
        label={t.slot.weapon}
        value={cost.weapon}
        id={slot.weaponId}
        copies={slot.refinement}
        copiesLabel={`R${slot.refinement}`}
        table={table}
      />
      <div className="slot-card__total">
        <Text size="xs" c="dimmed">
          {t.slot.slotTotal}
        </Text>
        <Text fw={800} c="gold.4">
          {fmt.cost(cost.total, table.settings.priceModel).value}
        </Text>
      </div>
    </div>
  );
}

function CostPart(props: { label: string; value: number; id?: string; copies: number; copiesLabel: string; table: PriceTable }) {
  const { fmt } = useL();
  const body = (
    <div className="slot-card__part">
      <Text size="xs" c="dimmed">
        {props.label}
      </Text>
      <Text fw={700}>{props.id ? fmt.cost(props.value, props.table.settings.priceModel).value : '—'}</Text>
    </div>
  );
  if (!props.id) return body;
  return (
    <Tooltip label={<ItemFacts table={props.table} id={props.id} copies={props.copies} copiesLabel={props.copiesLabel} />}>{body}</Tooltip>
  );
}
