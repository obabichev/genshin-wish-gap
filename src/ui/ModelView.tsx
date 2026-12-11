import { Accordion, Anchor, Button, Group, NumberInput, SegmentedControl, SimpleGrid, Slider, Stack, Table, Text, TextInput } from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import { useEffect, useState, type ReactNode } from 'react';
import { gameData, genshinConfig } from '../data/genshin';
import { useL } from '../i18n';
import { todayIso } from '../model/dates';
import type { PriceTable } from '../model/pricing';
import type { CohortMode, PriceModel } from '../model/types';
import { useStore } from '../state/store';

const BUDGETS = [0, 24, 32];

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
  const { t } = useL();
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const resetSettings = useStore((s) => s.resetSettings);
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
        <Field label={t.model.formula} hint={t.model.formulaHint[settings.priceModel]}>
          <SegmentedControl
            fullWidth
            value={settings.priceModel}
            onChange={(v) => setSettings({ priceModel: v as PriceModel })}
            data={[
              { value: 'logp', label: t.model.formulaOptions.logp },
              { value: 'inverse', label: t.model.formulaOptions.inverse },
            ]}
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
              <TextInput
                type="date"
                value={settings.cohortStart}
                min={genshinConfig.launchDate}
                onChange={(e) => e.currentTarget.value && setSettings({ cohortStart: e.currentTarget.value })}
              />
            )}
          </Stack>
        </Field>

        <Field label={t.model.asOf} hint={t.model.asOfHint}>
          <Group gap="sm" wrap="nowrap">
            <TextInput
              style={{ flex: 1 }}
              type="date"
              value={settings.asOf || todayIso()}
              min={genshinConfig.launchDate}
              onChange={(e) => setSettings({ asOf: e.currentTarget.value === todayIso() ? '' : e.currentTarget.value })}
            />
            <Button variant="light" disabled={!settings.asOf} onClick={() => setSettings({ asOf: '' })}>
              {t.model.today}
            </Button>
          </Group>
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
      </Accordion>
    </div>
  );
}
