import { Button, Group, SimpleGrid, Stack, Text } from '@mantine/core';
import { IconArrowRight, IconCalendar, IconCopy, IconGift, IconRepeat, IconStar, IconStars, IconUsers } from '@tabler/icons-react';
import { useMemo } from 'react';
import { track } from '../analytics';
import { genshinConfig } from '../data/genshin';
import { EXAMPLE_SQUADS, type ExampleSquad } from '../data/examples';
import { useL } from '../i18n';
import { squadCost, type PriceTable, type SquadCost } from '../model/pricing';
import { newSquad, useStore } from '../state/store';
import { useVersion } from '../state/useVersion';
import { itemRarity } from './catalog';
import { ItemIcon } from './ItemIcon';

const FACTOR_ICONS = [IconUsers, IconRepeat, IconStars, IconStar, IconGift, IconCalendar];

/** Landing page: what the price means, what changes it, and example squads for scale. */
export function HomeView({ table, onOpenSquads }: { table: PriceTable; onOpenSquads: () => void }) {
  const { t, fmt } = useL();
  const version = useVersion();
  const model = table.settings.priceModel;
  const examples = useMemo(
    () => EXAMPLE_SQUADS.map((squad) => ({ squad, cost: squadCost(table, squad.slots) })).sort((a, b) => a.cost.total - b.cost.total),
    [table],
  );
  const wishes = (n: number) => {
    const c = fmt.cost(n, 'wishes');
    return `${c.value} ${c.unit}`;
  };
  // What one copy of a 5★ character costs on its banner (the same for all of them).
  const perCopy = useMemo(
    () => [...table.items.values()].find((i) => i.kind === 'character' && itemRarity(i.id) === 5)?.pullsPerCopy ?? 90,
    [table],
  );

  return (
    <Stack gap="md">
      <div className="gi-panel home-hero">
        <h2 className="home-hero__title">{t.home.title}</h2>
        <Text className="home-hero__text">{t.home.intro}</Text>
        <Text className="home-hero__text" c="dimmed">
          {t.home.scale(wishes(table.freePullsPerVersion), wishes(perCopy))}
        </Text>
        <MySquadsButton onOpenSquads={onOpenSquads} />
      </div>

      <div className="gi-panel">
        <Text className="section-title" mb="md">
          {t.home.factorsTitle}
        </Text>
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
          {t.home.factors.map((f, i) => {
            const Icon = FACTOR_ICONS[i];
            return (
              <div key={f.title} className="home-factor">
                <div className="home-factor__icon">
                  <Icon size={20} />
                </div>
                <div>
                  <Text fw={800} mb={2}>
                    {f.title}
                  </Text>
                  <Text size="sm" c="dimmed">
                    {f.text}
                  </Text>
                </div>
              </div>
            );
          })}
        </SimpleGrid>
        <Text size="sm" c="dimmed" mt="md">
          {t.home.sameForAll}
        </Text>
      </div>

      <div className="gi-panel">
        <Text className="section-title">{t.home.examplesTitle}</Text>
        <Text size="sm" c="dimmed" mt={4} mb="md">
          {t.home.examplesHint(version.version)}
        </Text>
        <Stack gap="sm">
          {examples.map(({ squad, cost }) => (
            <ExampleRow key={squad.id} squad={squad} cost={cost} table={table} onOpenSquads={onOpenSquads} model={model} />
          ))}
        </Stack>
      </div>

      <Group justify="center" mb="md">
        <MySquadsButton onOpenSquads={onOpenSquads} />
      </Group>
    </Stack>
  );
}

function ExampleRow(props: {
  squad: ExampleSquad;
  cost: SquadCost;
  table: PriceTable;
  model: PriceTable['settings']['priceModel'];
  onOpenSquads: () => void;
}) {
  const { squad, cost, table, model, onOpenSquads } = props;
  const { lang, t, fmt } = useL();
  const addSquad = useStore((s) => s.addSquad);
  const price = fmt.cost(cost.total, model);
  const versions = table.freePullsPerVersion > 0 ? cost.total / table.freePullsPerVersion : 0;

  const copy = () => {
    addSquad(newSquad(squad.name[lang], structuredClone(squad.slots)));
    track('example-copy', { example: squad.id });
    onOpenSquads();
  };

  return (
    <div className="example-row">
      <div className="example-row__info">
        <Text fw={800}>{squad.name[lang]}</Text>
        <Text size="sm" c="dimmed">
          {squad.note[lang]}
        </Text>
        <Button size="compact-sm" variant="subtle" leftSection={<IconCopy size={14} />} onClick={copy} mt={4} px={0}>
          {t.home.copyExample}
        </Button>
      </div>
      <div className="example-row__slots">
        {squad.slots.map((slot, i) => (
          <div key={i} className="example-slot">
            <ItemIcon id={slot.characterId} size={52} badge={`C${slot.constellation}`} />
            <ItemIcon id={slot.weaponId} size={40} badge={`R${slot.refinement}`} />
          </div>
        ))}
      </div>
      <div className="example-row__price">
        <Text className="example-row__value">
          {price.value} <span className="unit">{price.unit}</span>
        </Text>
        {model === 'wishes' && versions >= 0.1 && (
          <Text size="xs" c="gold.2">
            {t.squads.incomeEquivalent(fmt.versions(versions), fmt.duration(versions * genshinConfig.versionDays))}
          </Text>
        )}
        <Text size="xs" c="dimmed">
          {t.squads.ownedBy(fmt.oneIn(cost.bits))}
        </Text>
      </div>
    </div>
  );
}

/** Opens the squads page; with no squads yet it creates one first, so the editor opens right away. */
export function MySquadsButton({ onOpenSquads }: { onOpenSquads: () => void }) {
  const { t } = useL();
  const count = useStore((s) => s.squads.length);
  const addSquad = useStore((s) => s.addSquad);
  return (
    <Button
      size="md"
      radius="xl"
      color="gold"
      c="dark.9"
      rightSection={<IconArrowRight size={18} />}
      onClick={() => {
        if (!count) {
          addSquad();
          track('squad-create', { from: 'home' });
        }
        onOpenSquads();
      }}
    >
      {count ? t.home.mySquads(count) : t.home.buildSquad}
    </Button>
  );
}
