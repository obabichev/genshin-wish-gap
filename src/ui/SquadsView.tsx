import { ActionIcon, Button, CopyButton, Group, SimpleGrid, Stack, Text, TextInput, Tooltip } from '@mantine/core';
import { IconCheck, IconCopy, IconLink, IconPlus, IconTrash } from '@tabler/icons-react';
import { useMemo } from 'react';
import { track } from '../analytics';
import { genshinConfig } from '../data/genshin';
import { useL } from '../i18n';
import { squadCost, type PriceTable } from '../model/pricing';
import { changedSettings, encodeShareLink } from '../state/share';
import { DEFAULT_SETTINGS, useStore, type Squad } from '../state/store';
import { useVersion } from '../state/useVersion';
import { BackupControls } from './BackupControls';
import { ItemIcon } from './ItemIcon';
import { SlotCard } from './SlotCard';

export function SquadsView({ table }: { table: PriceTable }) {
  const squads = useStore((s) => s.squads);
  const activeId = useStore((s) => s.activeId);
  const active = squads.find((q) => q.id === activeId) ?? squads[0];
  const costs = useMemo(() => new Map(squads.map((q) => [q.id, squadCost(table, q.slots)])), [squads, table]);
  if (!active) return <NoSquads />;

  return (
    <div className="squads-layout">
      <SquadList squads={squads} activeId={active.id} costs={costs} table={table} />
      <SquadEditor squad={active} table={table} cost={costs.get(active.id)!} />
    </div>
  );
}

function NoSquads() {
  const { t } = useL();
  const addSquad = useStore((s) => s.addSquad);
  return (
    <div className="gi-panel no-squads">
      <Text c="dimmed" mb="md">
        {t.squads.empty}
      </Text>
      <Group justify="center" gap="sm">
        <Button
          radius="xl"
          leftSection={<IconPlus size={16} />}
          onClick={() => {
            addSquad();
            track('squad-create', { from: 'empty' });
          }}
        >
          {t.squads.create}
        </Button>
      </Group>
      <div className="no-squads__backup">
        <BackupControls />
      </div>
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
  const { t, fmt } = useL();
  const setActive = useStore((s) => s.setActive);
  const addSquad = useStore((s) => s.addSquad);
  const max = Math.max(1e-9, ...[...costs.values()].map((c) => (Number.isFinite(c.total) ? c.total : 0)));
  const model = table.settings.priceModel;

  return (
    <div className="gi-panel squad-list">
      <Group justify="space-between" mb="sm">
        <Text className="section-title">{t.squads.title}</Text>
        <Tooltip label={t.squads.newSquad}>
          <ActionIcon
            variant="light"
            radius="xl"
            onClick={() => {
              addSquad();
              track('squad-create', { from: 'squads' });
            }}
            aria-label={t.squads.newSquad}
          >
            <IconPlus size={18} />
          </ActionIcon>
        </Tooltip>
      </Group>
      <Stack gap={6}>
        {squads.map((q) => {
          const total = costs.get(q.id)?.total ?? 0;
          const price = fmt.cost(total, model);
          return (
            <button key={q.id} className={`squad-row ${q.id === activeId ? 'is-active' : ''}`} onClick={() => setActive(q.id)}>
              <Group justify="space-between" wrap="nowrap" gap="xs">
                <Text size="sm" fw={700} truncate>
                  {q.name || t.squads.untitled}
                </Text>
                <Text size="sm" fw={800} c="gold.4" style={{ whiteSpace: 'nowrap' }}>
                  {price.value} <span className="unit">{price.unit}</span>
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
  const { t, fmt } = useL();
  const renameSquad = useStore((s) => s.renameSquad);
  const duplicateSquad = useStore((s) => s.duplicateSquad);
  const removeSquad = useStore((s) => s.removeSquad);
  const model = table.settings.priceModel;
  const price = fmt.cost(cost.total, model);
  const asOf = useVersion();
  const versions = table.freePullsPerVersion > 0 ? cost.total / table.freePullsPerVersion : 0;
  const settings = useStore((s) => s.settings);
  const shareUrl = `${location.href.split('#')[0]}#s=${encodeShareLink({
    name: squad.name,
    slots: squad.slots,
    version: asOf.version,
    settings: changedSettings(settings, DEFAULT_SETTINGS),
  })}`;

  return (
    <Stack gap="md" style={{ minWidth: 0 }}>
      <div className="gi-panel squad-header">
        <div className="squad-header__main">
          <TextInput
            variant="unstyled"
            classNames={{ input: 'squad-name-input' }}
            value={squad.name}
            placeholder={t.squads.namePlaceholder}
            onChange={(e) => renameSquad(squad.id, e.currentTarget.value)}
          />
          <Group gap="xs" mt={4}>
            <CopyButton value={shareUrl}>
              {({ copied, copy }) => (
                <Tooltip label={t.squads.shareHint} multiline w={280} openDelay={300}>
                  <Button
                    size="compact-sm"
                    variant="light"
                    leftSection={copied ? <IconCheck size={14} /> : <IconLink size={14} />}
                    onClick={() => {
                      copy();
                      track('share-link');
                    }}
                  >
                    {copied ? t.squads.linkCopied : t.squads.share}
                  </Button>
                </Tooltip>
              )}
            </CopyButton>
            <Button
              size="compact-sm"
              variant="subtle"
              leftSection={<IconCopy size={14} />}
              onClick={() => {
                duplicateSquad(squad.id);
                track('squad-duplicate');
              }}
            >
              {t.squads.duplicate}
            </Button>
            <Button
              size="compact-sm"
              variant="subtle"
              color="red"
              leftSection={<IconTrash size={14} />}
              onClick={() => removeSquad(squad.id)}
            >
              {t.squads.remove}
            </Button>
          </Group>
        </div>
        <div className="squad-total">
          <Text size="xs" c="dimmed" tt="uppercase" fw={700} lts={0.5}>
            {t.squads.asOfVersion(asOf.version, asOf.latest)}
          </Text>
          <Text className="squad-total__value">
            {price.value}
            <span className="unit"> {price.unit}</span>
          </Text>
          {model === 'wishes' && versions >= 0.1 && (
            <Text size="sm" c="gold.2">
              {t.squads.incomeEquivalent(fmt.versions(versions), fmt.duration(versions * genshinConfig.versionDays))}
            </Text>
          )}
          <Text size="sm" c="dimmed">
            {model === 'inverse' ? t.squads.inverseTotal : t.squads.ownedBy(fmt.oneIn(cost.bits))}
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
