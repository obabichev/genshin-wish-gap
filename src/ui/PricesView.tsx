import { Group, SegmentedControl, Select, Table, Text, TextInput } from '@mantine/core';
import { IconSearch } from '@tabler/icons-react';
import { useMemo, useState } from 'react';
import { useL } from '../i18n';
import { priceOf, type PriceTable } from '../model/pricing';
import { charactersFor, ELEMENT_COLORS, weaponsFor } from './catalog';
import { ItemIcon } from './ItemIcon';
import { Stars } from './Stars';

type Kind = 'character' | 'weapon';
type Sort = 'price-desc' | 'price-asc' | 'name' | 'banners';
const SORTS: Sort[] = ['price-desc', 'price-asc', 'banners', 'name'];

export function PricesView({ table }: { table: PriceTable }) {
  const { lang, t, fmt, name } = useL();
  const [kind, setKind] = useState<Kind>('character');
  const [rarity, setRarity] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('price-desc');
  const maxCopies = kind === 'character' ? 7 : 5;
  const maxLabel = kind === 'character' ? 'C6' : 'R5';
  const minLabel = kind === 'character' ? 'C0' : 'R1';

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const source = kind === 'character' ? charactersFor(lang) : weaponsFor(lang).filter((w) => w.rarity >= 4);
    const list = source
      .filter((it) => rarity === 'all' || String(it.rarity) === rarity)
      .filter((it) => !q || `${it.name} ${it.nameRu ?? ''}`.toLowerCase().includes(q))
      .map((it) => ({
        it,
        info: table.items.get(it.id)!,
        min: priceOf(table, it.id, 1),
        max: priceOf(table, it.id, maxCopies),
      }))
      .filter((r) => r.info);
    const byName = (a: (typeof list)[number], b: (typeof list)[number]) => name(a.it).localeCompare(name(b.it), lang);
    list.sort((a, b) => {
      if (sort === 'name') return byName(a, b);
      if (sort === 'banners') return b.info.featuredCount - a.info.featuredCount || byName(a, b);
      const d = sort === 'price-desc' ? b.min - a.min : a.min - b.min;
      return d || b.max - a.max || byName(a, b);
    });
    return list;
  }, [kind, rarity, query, sort, table, maxCopies, lang, name]);

  const model = table.settings.priceModel;
  const unit = t.units[model];

  return (
    <div className="gi-panel">
      <Group justify="space-between" mb="md" gap="sm">
        <Group gap="sm">
          <SegmentedControl
            value={kind}
            onChange={(v) => setKind(v as Kind)}
            data={[
              { value: 'character', label: t.prices.characters },
              { value: 'weapon', label: t.prices.weapons },
            ]}
          />
          <SegmentedControl
            value={rarity}
            onChange={setRarity}
            data={[
              { value: 'all', label: t.prices.all },
              { value: '5', label: t.prices.legendary },
              { value: '4', label: t.prices.epic },
            ]}
          />
        </Group>
        <Group gap="sm">
          <TextInput
            placeholder={t.prices.search}
            leftSection={<IconSearch size={16} />}
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
            w={200}
          />
          <Select
            w={200}
            value={sort}
            onChange={(v) => setSort((v as Sort) ?? 'price-desc')}
            allowDeselect={false}
            data={SORTS.map((s) => ({ value: s, label: t.prices.sort[s] }))}
          />
        </Group>
      </Group>

      <Table.ScrollContainer minWidth={760}>
        <Table highlightOnHover verticalSpacing={6} className="prices-table">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{kind === 'character' ? t.prices.colCharacter : t.prices.colWeapon}</Table.Th>
              <Table.Th>{kind === 'character' ? t.prices.colElement : t.prices.colType}</Table.Th>
              <Table.Th ta="right">{t.prices.colBanners}</Table.Th>
              <Table.Th>{t.prices.colLast}</Table.Th>
              <Table.Th ta="right">{t.prices.colCopies}</Table.Th>
              <Table.Th ta="right">{t.prices.colOwned}</Table.Th>
              <Table.Th ta="right">
                {minLabel}, {unit}
              </Table.Th>
              <Table.Th ta="right">
                {maxLabel}, {unit}
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map(({ it, info, min, max }) => {
              const element = 'element' in it ? it.element : null;
              const type = 'type' in it ? it.type : null;
              return (
                <Table.Tr key={it.id}>
                  <Table.Td>
                    <Group gap="sm" wrap="nowrap">
                      <ItemIcon id={it.id} size={36} />
                      <div>
                        <Text size="sm" fw={700}>
                          {name(it)}
                        </Text>
                        <Stars count={it.rarity} />
                      </div>
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    {element && ELEMENT_COLORS[element] ? (
                      <span className="element-chip" style={{ '--el': ELEMENT_COLORS[element] } as React.CSSProperties}>
                        {t.elements[element]}
                      </span>
                    ) : (
                      <Text size="sm" c="dimmed">
                        {type ? t.weaponTypes[type] : ''}
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td ta="right">{info.featuredCount || (info.standard ? t.prices.std : '—')}</Table.Td>
                  <Table.Td>
                    <Text size="sm" c="dimmed">
                      {info.lastFeatured?.version ?? (info.status === 'free' ? t.prices.free : '—')}
                    </Text>
                  </Table.Td>
                  <Table.Td ta="right">{fmt.copies(info.expected)}</Table.Td>
                  <Table.Td ta="right">{fmt.percent(info.atLeast[1])}</Table.Td>
                  <Table.Td ta="right" fw={800} c="gold.4">
                    {fmt.cost(min, model).value}
                  </Table.Td>
                  <Table.Td ta="right" c="dimmed">
                    {fmt.cost(max, model).value}
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
      {!rows.length && (
        <Text c="dimmed" ta="center" py="xl">
          {t.prices.nothingFound}
        </Text>
      )}
    </div>
  );
}
