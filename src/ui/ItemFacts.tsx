import { Stack, Text } from '@mantine/core';
import type { PriceTable } from '../model/pricing';
import { formatCopies, formatDate, formatPercent, plural } from './format';

/** Explains where an item's price comes from. */
export function ItemFacts({ table, id, copies, copiesLabel }: { table: PriceTable; id: string; copies: number; copiesLabel: string }) {
  const item = table.items.get(id);
  if (!item) return null;
  if (item.status === 'free') return <Text size="xs">Бесплатно для всех — цена 0.</Text>;
  if (item.status === 'unavailable') return <Text size="xs">Нет данных о том, как его получить — цена 0.</Text>;
  const k = Math.min(copies, item.atLeast.length - 1);
  return (
    <Stack gap={2}>
      {item.featuredCount > 0 ? (
        <Text size="xs">
          В баннерах: {item.featuredCount} {plural(item.featuredCount, 'раз', 'раза', 'раз')}
          {item.lastFeatured && `, последний — ${item.lastFeatured.version} (${formatDate(item.lastFeatured.date)})`}
        </Text>
      ) : (
        <Text size="xs">Ни разу не был на баннере с повышенным шансом</Text>
      )}
      {item.standard && <Text size="xs">Есть в стандартном пуле</Text>}
      <Text size="xs">Ожидаемо копий у игрока: {formatCopies(item.expected)}</Text>
      <Text size="xs">Есть хотя бы одна копия: {formatPercent(item.atLeast[1])}</Text>
      {k > 1 && (
        <Text size="xs">
          {copiesLabel} ({k} {plural(k, 'копия', 'копии', 'копий')}): {formatPercent(item.atLeast[k])}
        </Text>
      )}
    </Stack>
  );
}
