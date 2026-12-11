import { Group, Select, Text, type ComboboxItem, type OptionsFilter } from '@mantine/core';
import { useMemo } from 'react';
import { useL } from '../i18n';
import { priceOf, type PriceTable } from '../model/pricing';
import type { Character, Weapon } from '../model/types';
import { ItemIcon } from './ItemIcon';
import { Stars } from './Stars';

interface Props {
  label: string;
  placeholder: string;
  items: (Character | Weapon)[];
  value?: string;
  onChange: (id: string | undefined) => void;
  table: PriceTable;
}

type Option = ComboboxItem & { search: string; rarity: number };

const filter: OptionsFilter = ({ options, search }) => {
  const q = search.trim().toLowerCase();
  if (!q) return options;
  return options.filter((o) => 'value' in o && (o as Option).search.includes(q));
};

export function ItemPicker({ label, placeholder, items, value, onChange, table }: Props) {
  const { t, fmt, name } = useL();
  const data = useMemo<Option[]>(
    () =>
      items.map((it) => ({
        value: it.id,
        label: name(it),
        rarity: it.rarity,
        // Search works with both English and Russian names.
        search: `${it.name} ${it.nameRu ?? ''}`.toLowerCase(),
      })),
    [items, name],
  );

  return (
    <Select
      label={label}
      placeholder={placeholder}
      data={data}
      value={value ?? null}
      onChange={(v) => onChange(v ?? undefined)}
      searchable
      clearable
      filter={filter}
      nothingFoundMessage={t.slot.nothingFound}
      maxDropdownHeight={340}
      comboboxProps={{ transitionProps: { transition: 'pop', duration: 120 } }}
      renderOption={({ option }) => {
        const o = option as Option;
        return (
          <Group gap="sm" wrap="nowrap" w="100%">
            <ItemIcon id={o.value} size={34} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <Text size="sm" truncate>
                {o.label}
              </Text>
              <Stars count={o.rarity} />
            </div>
            <Text size="xs" c="dimmed" ff="monospace">
              {fmt.cost(priceOf(table, o.value, 1), table.settings.priceModel).value}
            </Text>
          </Group>
        );
      }}
    />
  );
}
