import { ActionIcon, Button, CopyButton, Group, SimpleGrid, Stack, Text, TextInput, Tooltip } from '@mantine/core';
import { IconCheck, IconCopy, IconLink, IconPlus, IconTrash } from '@tabler/icons-react';
import { useMemo } from 'react';
import { squadCost, type PriceTable } from '../model/pricing';
import { encodeSquad } from '../state/share';
import { useStore, type Squad } from '../state/store';
import { BackupControls } from './BackupControls';
import { formatPrice, oneIn, unit } from './format';
import { ItemIcon } from './ItemIcon';
import { SlotCard } from './SlotCard';

export function SquadsView({ table }: { table: PriceTable }) {
  const squads = useStore((s) => s.squads);
  const activeId = useStore((s) => s.activeId);
  const active = squads.find((q) => q.id === activeId) ?? squads[0];
  const costs = useMemo(() => new Map(squads.map((q) => [q.id, squadCost(table, q.slots)])), [squads, table]);

  return (
    <div className="squads-layout">
      <SquadList squads={squads} activeId={active.id} costs={costs} table={table} />
      <SquadEditor squad={active} table={table} cost={costs.get(active.id)!} />
    </div>
  );
}

function SquadList({
  squads,
  activeId,
  costs,
  table,
}: {
  squads: Squad[];
  activeId: string;
  costs: Map<string, ReturnType<typeof squadCost>>;
  table: PriceTable;
}) {
  const setActive = useStore((s) => s.setActive);
  const addSquad = useStore((s) => s.addSquad);
  const max = Math.max(1e-9, ...[...costs.values()].map((c) => (Number.isFinite(c.total) ? c.total : 0)));
  const u = unit(table.settings.priceModel);

  return (
    <div className="gi-panel squad-list">
      <Group justify="space-between" mb="sm">
        <Text className="section-title">Отряды</Text>
        <Tooltip label="Новый отряд">
          <ActionIcon variant="light" radius="xl" onClick={() => addSquad()} aria-label="Новый отряд">
            <IconPlus size={18} />
          </ActionIcon>
        </Tooltip>
      </Group>
      <Stack gap={6}>
        {squads.map((q) => {
          const total = costs.get(q.id)?.total ?? 0;
          return (
            <button key={q.id} className={`squad-row ${q.id === activeId ? 'is-active' : ''}`} onClick={() => setActive(q.id)}>
              <Group justify="space-between" wrap="nowrap" gap="xs">
                <Text size="sm" fw={700} truncate>
                  {q.name || 'Без названия'}
                </Text>
                <Text size="sm" fw={800} c="gold.4" style={{ whiteSpace: 'nowrap' }}>
                  {formatPrice(total)} <span className="unit">{u}</span>
                </Text>
              </Group>
              <Group gap={4} mt={6} wrap="nowrap">
                {q.slots.map((s, i) => (
                  <ItemIcon key={i} id={s.characterId} size={26} />
                ))}
              </Group>
              <div className="squad-row__bar">
                <div style={{ width: `${Number.isFinite(total) ? (100 * total) / max : 100}%` }} />
              </div>
            </button>
          );
        })}
      </Stack>
      <BackupControls />
    </div>
  );
}

function SquadEditor({ squad, table, cost }: { squad: Squad; table: PriceTable; cost: ReturnType<typeof squadCost> }) {
  const renameSquad = useStore((s) => s.renameSquad);
  const duplicateSquad = useStore((s) => s.duplicateSquad);
  const removeSquad = useStore((s) => s.removeSquad);
  const model = table.settings.priceModel;
  const shareUrl = `${location.href.split('#')[0]}#s=${encodeSquad(squad)}`;

  return (
    <Stack gap="md" style={{ minWidth: 0 }}>
      <div className="gi-panel squad-header">
        <div className="squad-header__main">
          <TextInput
            variant="unstyled"
            classNames={{ input: 'squad-name-input' }}
            value={squad.name}
            placeholder="Название отряда"
            onChange={(e) => renameSquad(squad.id, e.currentTarget.value)}
          />
          <Group gap="xs" mt={4}>
            <CopyButton value={shareUrl}>
              {({ copied, copy }) => (
                <Button
                  size="compact-sm"
                  variant="light"
                  leftSection={copied ? <IconCheck size={14} /> : <IconLink size={14} />}
                  onClick={copy}
                >
                  {copied ? 'Ссылка скопирована' : 'Поделиться'}
                </Button>
              )}
            </CopyButton>
            <Button size="compact-sm" variant="subtle" leftSection={<IconCopy size={14} />} onClick={() => duplicateSquad(squad.id)}>
              Дублировать
            </Button>
            <Button size="compact-sm" variant="subtle" color="red" leftSection={<IconTrash size={14} />} onClick={() => removeSquad(squad.id)}>
              Удалить
            </Button>
          </Group>
        </div>
        <div className="squad-total">
          <Text className="squad-total__value">
            {formatPrice(cost.total)}
            <span className="unit"> {unit(model)}</span>
          </Text>
          <Text size="sm" c="dimmed">
            {model === 'logp' ? `такой отряд ≈ ${oneIn(cost.total)} игроков` : 'сумма k / E по слотам'}
          </Text>
        </div>
      </div>

      <SimpleGrid cols={{ base: 1, sm: 2, xl: 4 }} spacing="md">
        {squad.slots.map((slot, i) => (
          <SlotCard key={i} squadId={squad.id} index={i} slot={slot} table={table} cost={cost.slots[i]} />
        ))}
      </SimpleGrid>
    </Stack>
  );
}
