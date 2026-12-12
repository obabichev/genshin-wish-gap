import { Badge, Button, Group, SimpleGrid, Stack, Text } from '@mantine/core';
import { IconArrowRight, IconCopy, IconEye } from '@tabler/icons-react';
import { useEffect, useMemo, useState } from 'react';
import { track } from '../analytics';
import { gameData, genshinConfig } from '../data/genshin';
import { useL } from '../i18n';
import { computePrices, squadCost, type PriceTable, type SquadSlot } from '../model/pricing';
import type { UserSettings } from '../model/types';
import { modelSettings, resolveVersion } from '../model/versions';
import type { SharedLink } from '../state/share';
import { DEFAULT_SETTINGS, newSquad, useStore } from '../state/store';
import { weaponById } from './catalog';
import { ItemIcon } from './ItemIcon';
import { SlotCost, SlotHero } from './SlotCard';

const pricesFor = (settings: UserSettings) => computePrices(gameData, genshinConfig, modelSettings(settings, genshinConfig, gameData));

/** Settings shown as their own badges; any other change shows as "custom settings". */
const BADGED: (keyof UserSettings)[] = ['priceModel', 'extraPullsPerVersion'];

/** A squad opened from a share link: priced with the link's version and settings, nothing is editable. */
export function SharedSquadView({ link, onCopied, onClose }: { link: SharedLink; onCopied: () => void; onClose: () => void }) {
  const { t, fmt } = useL();
  const addSquad = useStore((s) => s.addSquad);
  const settings = useMemo<UserSettings>(() => ({ ...DEFAULT_SETTINGS, ...link.settings, version: link.version }), [link]);
  const version = resolveVersion(genshinConfig, link.version);
  const latestVersion = resolveVersion(genshinConfig, '').version;
  const table = useMemo(() => pricesFor(settings), [settings]);
  const slots = useMemo(() => newSquad('', link.slots).slots, [link]); // drops items this data no longer has
  const cost = useMemo(() => squadCost(table, slots), [table, slots]);
  const model = table.settings.priceModel;
  const price = fmt.cost(cost.total, model);
  const versions = table.freePullsPerVersion > 0 ? cost.total / table.freePullsPerVersion : 0;
  const extra = table.settings.extraPullsPerVersion;
  const customSettings = Object.keys(link.settings).some((k) => !BADGED.includes(k as keyof UserSettings));

  // The price at the latest version, for links made before the last data update. Computed after the first paint.
  const [latestTotal, setLatestTotal] = useState<number | null>(null);
  useEffect(() => {
    setLatestTotal(null);
    if (version.latest) return;
    const timer = setTimeout(() => setLatestTotal(squadCost(pricesFor({ ...settings, version: '' }), slots).total), 50);
    return () => clearTimeout(timer);
  }, [settings, slots, version.latest]);
  const latestPrice = latestTotal === null ? null : fmt.cost(latestTotal, model);

  const copy = () => {
    addSquad(newSquad(link.name || t.squads.fromLink, slots));
    track('shared-copy');
    onCopied();
  };

  return (
    <Stack gap="md">
      <div className="gi-panel squad-header">
        <div className="squad-header__main">
          <Group gap={6} c="dimmed">
            <IconEye size={14} />
            <Text size="xs" tt="uppercase" fw={700} lts={0.5}>
              {t.shared.label}
            </Text>
          </Group>
          <h2 className="shared-name">{link.name || t.squads.fromLink}</h2>
          <Group gap={6}>
            <Badge variant="outline" color={version.latest ? 'gray' : 'gold'}>
              {t.app.version(version.version, version.latest)}
            </Badge>
            {model !== DEFAULT_SETTINGS.priceModel && (
              <Badge variant="outline" color="gold">
                {t.app.badgeModel[model]}
              </Badge>
            )}
            {extra > 0 && (
              <Badge variant="outline" color="gold">
                {t.app.budget[extra] ?? t.app.extraPulls(extra)}
              </Badge>
            )}
            {customSettings && (
              <Badge variant="outline" color="gold">
                {t.shared.customSettings}
              </Badge>
            )}
          </Group>
          <Text size="sm" c="dimmed" mt="sm" maw={560}>
            {t.shared.explain}
          </Text>
          <Group gap="xs" mt="md">
            <Button radius="xl" color="gold" c="dark.9" leftSection={<IconCopy size={16} />} onClick={copy}>
              {t.home.copyExample}
            </Button>
            <Button radius="xl" variant="subtle" rightSection={<IconArrowRight size={16} />} onClick={onClose}>
              {t.shared.open}
            </Button>
          </Group>
        </div>
        <div className="squad-total">
          <Text size="xs" c="dimmed" tt="uppercase" fw={700} lts={0.5}>
            {t.squads.asOfVersion(version.version, version.latest)}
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
          {latestPrice && (
            <Text size="sm" c="dimmed">
              {t.shared.latestPrice(latestVersion, `${latestPrice.value} ${latestPrice.unit}`)}
            </Text>
          )}
        </div>
      </div>

      <SimpleGrid cols={{ base: 1, sm: 2, xl: 4 }} spacing="md">
        {slots.map((slot, i) => (
          <SlotView key={i} slot={slot} table={table} cost={cost.slots[i]} />
        ))}
      </SimpleGrid>
    </Stack>
  );
}

function SlotView({
  slot,
  table,
  cost,
}: {
  slot: SquadSlot;
  table: PriceTable;
  cost: { character: number; weapon: number; total: number };
}) {
  const { t, name } = useL();
  const weapon = slot.weaponId ? weaponById.get(slot.weaponId) : undefined;
  return (
    <div className="gi-card slot-card">
      <SlotHero slot={slot} emptyTitle={t.shared.emptySlot} />
      <Stack gap="xs" p="sm">
        <Group gap="sm" wrap="nowrap">
          <ItemIcon id={slot.weaponId} size={44} badge={weapon ? `R${slot.refinement}` : undefined} />
          <Text fw={700} size="sm" style={{ minWidth: 0 }}>
            {weapon ? name(weapon) : '—'}
          </Text>
        </Group>
        <SlotCost slot={slot} cost={cost} table={table} />
      </Stack>
    </div>
  );
}
