import { Group, SegmentedControl, Select, Table, Text, TextInput } from '@mantine/core';
import { IconSearch } from '@tabler/icons-react';
import { useMemo, useState } from 'react';
import { priceOf, type PriceTable } from '../model/pricing';
import { characters, displayName, ELEMENTS, WEAPON_TYPES, weapons } from './catalog';
import { formatCopies, formatPercent, formatPrice, unit } from './format';
import { ItemIcon } from './ItemIcon';
import { Stars } from './Stars';

type Kind = 'character' | 'weapon';
type Sort = 'price-desc' | 'price-asc' | 'name' | 'banners';

export function PricesView({ table }: { table: PriceTable }) {
  const [kind, setKind] = useState<Kind>('character');
  const [rarity, setRarity] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('price-desc');
  const maxCopies = kind === 'character' ? 7 : 5;
  const maxLabel = kind === 'character' ? 'C6' : 'R5';
  const minLabel = kind === 'character' ? 'C0' : 'R1';

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const source = kind === 'character' ? characters : weapons.filter((w) => w.rarity >= 4);
    const list = source
      .filter((it) => rarity === 'all' || String(it.rarity) === rarity)
      .filter((it) => !q || `${displayName(it)} ${it.name}`.toLowerCase().includes(q))
      .map((it) => ({
        it,
        info: table.items.get(it.id)!,
        min: priceOf(table, it.id, 1),
        max: priceOf(table, it.id, maxCopies),
      }))
      .filter((r) => r.info);
    const byName = (a: (typeof list)[number], b: (typeof list)[number]) => displayName(a.it).localeCompare(displayName(b.it), 'ru');
    list.sort((a, b) => {
      if (sort === 'name') return byName(a, b);
      if (sort === 'banners') return b.info.featuredCount - a.info.featuredCount || byName(a, b);
      const d = sort === 'price-desc' ? b.min - a.min : a.min - b.min;
      return d || b.max - a.max || byName(a, b);
    });
    return list;
  }, [kind, rarity, query, sort, table, maxCopies]);

  const u = unit(table.settings.priceModel);

  return (
    <div className="gi-panel">
      <Group justify="space-between" mb="md" gap="sm">
        <Group gap="sm">
          <SegmentedControl
            value={kind}
            onChange={(v) => setKind(v as Kind)}
            data={[
              { value: 'character', label: 'Персонажи' },
              { value: 'weapon', label: 'Оружие' },
            ]}
          />
          <SegmentedControl
            value={rarity}
            onChange={setRarity}
            data={[
              { value: 'all', label: 'Все' },
              { value: '5', label: '5★' },
              { value: '4', label: '4★' },
            ]}
          />
        </Group>
        <Group gap="sm">
          <TextInput
            placeholder="Поиск"
            leftSection={<IconSearch size={16} />}
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
            w={200}
          />
          <Select
            w={190}
            value={sort}
            onChange={(v) => setSort((v as Sort) ?? 'price-desc')}
            allowDeselect={false}
            data={[
              { value: 'price-desc', label: 'Сначала дорогие' },
              { value: 'price-asc', label: 'Сначала дешёвые' },
              { value: 'banners', label: 'Больше баннеров' },
              { value: 'name', label: 'По имени' },
            ]}
          />
        </Group>
      </Group>

      <Table.ScrollContainer minWidth={760}>
        <Table highlightOnHover verticalSpacing={6} className="prices-table">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{kind === 'character' ? 'Персонаж' : 'Оружие'}</Table.Th>
              <Table.Th>{kind === 'character' ? 'Элемент' : 'Тип'}</Table.Th>
              <Table.Th ta="right">Баннеров</Table.Th>
              <Table.Th>Последний</Table.Th>
              <Table.Th ta="right">Копий в среднем</Table.Th>
              <Table.Th ta="right">Есть у игроков</Table.Th>
              <Table.Th ta="right">
                {minLabel}, {u}
              </Table.Th>
              <Table.Th ta="right">
                {maxLabel}, {u}
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map(({ it, info, min, max }) => {
              const element = 'element' in it && it.element ? ELEMENTS[it.element] : undefined;
              const type = 'type' in it && it.type ? WEAPON_TYPES[it.type] : undefined;
              return (
                <Table.Tr key={it.id}>
                  <Table.Td>
                    <Group gap="sm" wrap="nowrap">
                      <ItemIcon id={it.id} size={36} />
                      <div>
                        <Text size="sm" fw={700}>
                          {displayName(it)}
                        </Text>
                        <Stars count={it.rarity} />
                      </div>
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    {element ? (
                      <span className="element-chip" style={{ '--el': element.color } as React.CSSProperties}>
                        {element.label}
                      </span>
                    ) : (
                      <Text size="sm" c="dimmed">
                        {type}
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td ta="right">{info.featuredCount || (info.standard ? 'станд.' : '—')}</Table.Td>
                  <Table.Td>
                    <Text size="sm" c="dimmed">
                      {info.lastFeatured?.version ?? (info.status === 'free' ? 'бесплатно' : '—')}
                    </Text>
                  </Table.Td>
                  <Table.Td ta="right">{formatCopies(info.expected)}</Table.Td>
                  <Table.Td ta="right">{formatPercent(info.atLeast[1])}</Table.Td>
                  <Table.Td ta="right" fw={800} c="gold.4">
                    {formatPrice(min)}
                  </Table.Td>
                  <Table.Td ta="right" c="dimmed">
                    {formatPrice(max)}
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
      {!rows.length && (
        <Text c="dimmed" ta="center" py="xl">
          Ничего не найдено
        </Text>
      )}
    </div>
  );
}
