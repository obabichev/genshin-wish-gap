import { Stack, Text } from '@mantine/core';
import { useL } from '../i18n';
import type { PriceTable } from '../model/pricing';

/** Explains where an item's price comes from. */
export function ItemFacts({ table, id, copies, copiesLabel }: { table: PriceTable; id: string; copies: number; copiesLabel: string }) {
  const { t, fmt } = useL();
  const item = table.items.get(id);
  if (!item) return null;
  if (item.status === 'free') return <Text size="xs">{t.facts.free}</Text>;
  if (item.status === 'unavailable') return <Text size="xs">{t.facts.unavailable}</Text>;
  const k = Math.min(copies, item.atLeast.length - 1);
  const perCopy = table.settings.priceModel === 'wishes' ? fmt.cost(item.pullsPerCopy, 'wishes') : null;
  const last = item.lastFeatured && `${item.lastFeatured.version} (${fmt.date(item.lastFeatured.date)})`;
  return (
    <Stack gap={2}>
      <Text size="xs">{item.featuredCount > 0 ? t.facts.banners(item.featuredCount, last) : t.facts.neverFeatured}</Text>
      {item.standard && <Text size="xs">{t.facts.standard}</Text>}
      {item.freeConstellations && <Text size="xs">{t.facts.freeConstellations}</Text>}
      <Text size="xs">{t.facts.expected(fmt.copies(item.expected))}</Text>
      <Text size="xs">{t.facts.atLeastOne(fmt.percent(item.atLeast[1]))}</Text>
      {perCopy && <Text size="xs">{t.facts.perCopy(`${perCopy.value} ${perCopy.unit}`)}</Text>}
      {k > 1 && <Text size="xs">{t.facts.atLeastK(copiesLabel, k, fmt.percent(item.atLeast[k]))}</Text>}
    </Stack>
  );
}
