import { CloseButton, Group, SegmentedControl, Stack, Text, Tooltip } from '@mantine/core';
import { useMemo } from 'react';
import type { PriceTable, SquadSlot } from '../model/pricing';
import { useStore } from '../state/store';
import { characterById, characters, displayName, ELEMENTS, WEAPON_TYPES, weaponById, weapons } from './catalog';
import { formatPrice } from './format';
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
  const updateSlot = useStore((s) => s.updateSlot);
  const clearSlot = useStore((s) => s.clearSlot);
  const character = slot.characterId ? characterById.get(slot.characterId) : undefined;
  const weapon = slot.weaponId ? weaponById.get(slot.weaponId) : undefined;
  const element = character?.element ? ELEMENTS[character.element] : undefined;

  const weaponOptions = useMemo(
    () => (character?.weapon ? weapons.filter((w) => w.type === character.weapon) : weapons),
    [character?.weapon],
  );

  const setCharacter = (id: string | undefined) => {
    const next = id ? characterById.get(id) : undefined;
    const keepWeapon = weapon && next?.weapon && weapon.type === next.weapon;
    updateSlot(squadId, index, { characterId: id, constellation: 0, ...(keepWeapon ? {} : { weaponId: undefined, refinement: 1 }) });
  };

  return (
    <div className="gi-card slot-card">
      <div className={`slot-card__hero rarity-bg-${character?.rarity ?? 0}`}>
        <ItemIcon id={slot.characterId} size={76} badge={character ? `C${slot.constellation}` : undefined} />
        <div className="slot-card__title">
          <Text fw={800} size="lg" lh={1.15} c="#fff" className="text-shadow">
            {character ? displayName(character) : `Слот ${index + 1}`}
          </Text>
          {character ? (
            <Group gap={6} mt={4}>
              {element && (
                <span className="element-chip" style={{ '--el': element.color } as React.CSSProperties}>
                  {element.label}
                </span>
              )}
              {character.weapon && <span className="muted-chip">{WEAPON_TYPES[character.weapon]}</span>}
            </Group>
          ) : (
            <Text size="sm" c="rgba(255,255,255,0.7)">
              Выберите персонажа
            </Text>
          )}
        </div>
        {(slot.characterId || slot.weaponId) && (
          <CloseButton className="slot-card__clear" aria-label="Очистить слот" onClick={() => clearSlot(squadId, index)} />
        )}
      </div>

      <Stack gap="xs" p="sm">
        <ItemPicker
          label="Персонаж"
          placeholder="Поиск по имени"
          items={characters}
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
              label="Оружие"
              placeholder={character?.weapon ? WEAPON_TYPES[character.weapon] : 'Поиск по названию'}
              items={weaponOptions}
              value={slot.weaponId}
              onChange={(id) => updateSlot(squadId, index, { weaponId: id, refinement: 1 })}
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

        <div className="slot-card__cost">
          <CostPart label="Персонаж" value={cost.character} id={slot.characterId} copies={slot.constellation + 1} copiesLabel={`C${slot.constellation}`} table={table} />
          <CostPart label="Оружие" value={cost.weapon} id={slot.weaponId} copies={slot.refinement} copiesLabel={`R${slot.refinement}`} table={table} />
          <div className="slot-card__total">
            <Text size="xs" c="dimmed">
              Слот
            </Text>
            <Text fw={800} c="gold.4">
              {formatPrice(cost.total)}
            </Text>
          </div>
        </div>
      </Stack>
    </div>
  );
}

function CostPart(props: { label: string; value: number; id?: string; copies: number; copiesLabel: string; table: PriceTable }) {
  const body = (
    <div className="slot-card__part">
      <Text size="xs" c="dimmed">
        {props.label}
      </Text>
      <Text fw={700}>{props.id ? formatPrice(props.value) : '—'}</Text>
    </div>
  );
  if (!props.id) return body;
  return (
    <Tooltip label={<ItemFacts table={props.table} id={props.id} copies={props.copies} copiesLabel={props.copiesLabel} />}>
      {body}
    </Tooltip>
  );
}
