import { Accordion, Anchor, Button, Group, NumberInput, SegmentedControl, Select, SimpleGrid, Slider, Stack, Table, Text } from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import { useEffect, useState, type ReactNode } from 'react';
import { track, trackSetting } from '../analytics';
import { gameData, genshinConfig } from '../data/genshin';
import { useL } from '../i18n';
import type { PriceTable } from '../model/pricing';
import type { CohortMode, PriceModel } from '../model/types';
import { useStore } from '../state/store';
import { useVersion, VERSIONS_NEWEST_FIRST } from '../state/useVersion';

const BUDGETS = [0, 24, 32];
/** Select value for "follow the latest version" (stored as an empty version). */
const LATEST = 'latest';

export function ModelView({ table }: { table: PriceTable }) {
  return (
    <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="md">
      <SettingsPanel table={table} />
      <Stack gap="md">
        <MethodPanel />
        <DataPanel />
      </Stack>
    </SimpleGrid>
  );
}

function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <Text fw={700} size="sm" mb={4}>
        {label}
      </Text>
      {children}
      {hint && (
        <Text size="xs" c="dimmed" mt={4}>
          {hint}
        </Text>
      )}
    </div>
  );
}

/** Slider that only commits when released: a recalculation takes a few hundred ms. */
function CommitSlider(props: { value: number; onCommit: (v: number) => void; min: number; max: number; step: number; format: (v: number) => string }) {
  const [local, setLocal] = useState(props.value);
  useEffect(() => setLocal(props.value), [props.value]);
  return (
    <Slider
      value={local}
      onChange={setLocal}
      onChangeEnd={props.onCommit}
      min={props.min}
      max={props.max}
      step={props.step}
      label={props.format}
      marks={[
        { value: props.min, label: props.format(props.min) },
        { value: (props.min + props.max) / 2, label: props.format((props.min + props.max) / 2) },
        { value: props.max, label: props.format(props.max) },
      ]}
      mb="lg"
    />
  );
}

function SettingsPanel({ table }: { table: PriceTable }) {
  const { t, fmt } = useL();
  const version = useVersion();
  const range = `${fmt.date(version.range.start)} – ${fmt.date(version.range.end)}`;
  const settings = useStore((s) => s.settings);
  const storeSettings = useStore((s) => s.setSettings);
  const storeReset = useStore((s) => s.resetSettings);
  const setSettings = (patch: Partial<typeof settings>) => {
    storeSettings(patch);
    for (const [name, value] of Object.entries(patch)) trackSetting(name, value);
  };
  const resetSettings = () => {
    storeReset();
    track('settings-reset');
  };
  const budgetPreset = BUDGETS.includes(settings.extraPullsPerVersion) ? String(settings.extraPullsPerVersion) : 'custom';

  return (
    <div className="gi-panel">
      <Group justify="space-between" mb="md">
        <Text className="section-title">{t.model.settings}</Text>
        <Button size="compact-sm" variant="subtle" leftSection={<IconRefresh size={14} />} onClick={resetSettings}>
          {t.model.defaults}
        </Button>
      </Group>
      <Stack gap="lg">
        <Field
          label={t.model.asOf}
          hint={
            settings.version
              ? t.model.asOfHint(range)
              : t.model.latestHint(version.version, range)
          }
        >
          <Select
            value={settings.version || LATEST}
            onChange={(v) => setSettings({ version: !v || v === LATEST ? '' : v })}
            allowDeselect={false}
            maxDropdownHeight={280}
            data={[{ value: LATEST, label: t.model.latestOption(VERSIONS_NEWEST_FIRST[0]) }, ...VERSIONS_NEWEST_FIRST]}
          />
        </Field>

        <Field label={t.model.formula} hint={t.model.formulaHint[settings.priceModel]}>
          <SegmentedControl
            fullWidth
            value={settings.priceModel}
            onChange={(v) => setSettings({ priceModel: v as PriceModel })}
            data={(['wishes', 'logp', 'inverse'] as const).map((m) => ({ value: m, label: t.model.formulaOptions[m] }))}
          />
        </Field>

        <Field label={t.model.budget} hint={t.model.budgetHint}>
          <Group gap="sm" wrap="nowrap">
            <SegmentedControl
              style={{ flex: 1 }}
              value={budgetPreset}
              onChange={(v) => v !== 'custom' && setSettings({ extraPullsPerVersion: Number(v) })}
              data={[
                ...BUDGETS.map((b) => ({ value: String(b), label: t.app.budget[b] })),
                { value: 'custom', label: t.model.budgetCustom, disabled: true },
              ]}
            />
            <NumberInput
              w={110}
              min={0}
              max={1000}
              suffix={t.model.perVersion}
              value={settings.extraPullsPerVersion}
              onChange={(v) => setSettings({ extraPullsPerVersion: Math.max(0, Number(v) || 0) })}
            />
          </Group>
        </Field>

        <Field label={t.model.weaponShare} hint={t.model.weaponShareHint}>
          <CommitSlider
            value={settings.weaponShare * 100}
            onCommit={(v) => setSettings({ weaponShare: v / 100 })}
            min={0}
            max={100}
            step={5}
            format={(v) => `${v}%`}
          />
        </Field>

        <Field
          label={t.model.players}
          hint={
            settings.cohortMode === 'all'
              ? t.model.playersHint.all(table.cohorts)
              : t.model.playersHint[settings.cohortMode]
          }
        >
          <Stack gap="xs">
            <SegmentedControl
              fullWidth
              value={settings.cohortMode}
              onChange={(v) => setSettings({ cohortMode: v as CohortMode })}
              data={(['all', 'veteran', 'since'] as const).map((m) => ({ value: m, label: t.model.playersOptions[m] }))}
            />
            {settings.cohortMode === 'since' && (
              <Select
                value={settings.cohortVersion}
                onChange={(v) => v && setSettings({ cohortVersion: v })}
                allowDeselect={false}
                maxDropdownHeight={280}
                data={VERSIONS_NEWEST_FIRST}
              />
            )}
          </Stack>
        </Field>

        <Field label={t.model.oneTime} hint={t.model.oneTimeHint}>
          <Group gap="md" align="flex-start" wrap="nowrap">
            <div style={{ flex: 1 }}>
              <CommitSlider
                value={settings.oneTimeShare * 100}
                onCommit={(v) => setSettings({ oneTimeShare: v / 100 })}
                min={0}
                max={60}
                step={5}
                format={(v) => `${v}%`}
              />
            </div>
            <NumberInput
              w={120}
              min={1}
              max={1000}
              suffix={t.model.days}
              value={settings.catchUpDays}
              onChange={(v) => setSettings({ catchUpDays: Math.max(1, Number(v) || 1) })}
            />
          </Group>
        </Field>
      </Stack>
    </div>
  );
}

function MethodPanel() {
  const { t } = useL();
  return (
    <div className="gi-panel">
      <Text className="section-title" mb="sm">
        {t.model.methodTitle}
      </Text>
      <Stack gap="xs" className="method-text">
        {t.model.method.map((line) => (
          <Text size="sm" key={line}>
            {line}
          </Text>
        ))}
      </Stack>
    </div>
  );
}

function DataPanel() {
  const { lang, t, fmt, nameOf } = useL();
  const asOf = useVersion().range.end;
  return (
    <div className="gi-panel">
      <Text className="section-title" mb="xs">
        {t.model.dataTitle}
      </Text>
      <Text size="sm" mb="sm">
        {t.model.dataVersion}: <b>{gameData.latestVersion}</b>, {t.model.dataBanners}: {gameData.banners.length}, {t.model.dataUpdated}{' '}
        {fmt.date(gameData.generatedAt.slice(0, 10))}. {t.model.dataBannerSource}{' '}
        <Anchor href={gameData.source} target="_blank" rel="noreferrer">
          paimon.moe
        </Anchor>
        . {t.model.dataIncomeSource}{' '}
        <Anchor href="https://astravoy.net/genshin/pull-income" target="_blank" rel="noreferrer">
          AstraVoy
        </Anchor>
        : {t.model.dataIncomeNote}
      </Text>
      <Accordion variant="contained" radius="md">
        <Accordion.Item value="income">
          <Accordion.Control>{t.model.incomeTitle}</Accordion.Control>
          <Accordion.Panel>
            <Table.ScrollContainer minWidth={360} mah={320}>
              <Table striped withRowBorders={false} verticalSpacing={2} fz="xs">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>{t.model.colVersion}</Table.Th>
                    <Table.Th>{t.model.colStart}</Table.Th>
                    <Table.Th ta="right">{t.model.colEvent}</Table.Th>
                    <Table.Th ta="right">{t.model.colStandard}</Table.Th>
                    <Table.Th />
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {genshinConfig.versions.map((v) => (
                    <Table.Tr key={v.version} title={v.note?.[lang]}>
                      <Table.Td>{v.version}</Table.Td>
                      <Table.Td>{fmt.date(v.start)}</Table.Td>
                      <Table.Td ta="right">{v.eventFates}</Table.Td>
                      <Table.Td ta="right">{v.standardFates}</Table.Td>
                      <Table.Td c="dimmed">{v.note?.[lang]}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="gifts">
          <Accordion.Control>{t.model.giftsTitle}</Accordion.Control>
          <Accordion.Panel>
            <Text size="xs" c="dimmed" mb="xs">
              {t.model.giftsHint}
            </Text>
            <Stack gap={6}>
              {[...genshinConfig.gifts]
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((g, i) => (
                  <div key={i}>
                    <Text size="xs" fw={700}>
                      {fmt.date(g.date)} · {g.note[lang]} {g.permanent ? `· ${t.model.permanent}` : ''}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {g.options.length > 1 ? t.model.choose : ''}
                      {g.options.map(nameOf).join(', ')}
                    </Text>
                  </div>
                ))}
            </Stack>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="constellations">
          <Accordion.Control>{t.model.constellationsTitle}</Accordion.Control>
          <Accordion.Panel>
            <Text size="xs" c="dimmed" mb="xs">
              {t.model.constellationsHint}
            </Text>
            <Stack gap={6}>
              {genshinConfig.constellationSeasons.map((s, i, all) => {
                const before = i > 0 ? new Set(all[i - 1].pool) : null;
                const added = before ? s.pool.filter((id) => !before.has(id)) : s.pool;
                return (
                  <div key={s.number}>
                    <Text size="xs" fw={700}>
                      {t.model.season(s.number, fmt.date(s.start), fmt.date(s.end), s.pool.length)}
                      {s.end > asOf && (
                        <Text span size="xs" fw={400} c="dimmed">
                          {' '}
                          · {t.model.seasonPending}
                        </Text>
                      )}
                    </Text>
                    {added.length > 0 && (
                      <Text size="xs" c="dimmed">
                        {before ? t.model.seasonAdded(s.number) : t.model.seasonPool(s.number)}
                        {added.map(nameOf).join(', ')}
                      </Text>
                    )}
                  </div>
                );
              })}
            </Stack>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </div>
  );
}
