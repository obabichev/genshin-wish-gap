import { Accordion, Anchor, Button, Group, NumberInput, SegmentedControl, SimpleGrid, Slider, Stack, Table, Text, TextInput } from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import { useEffect, useState, type ReactNode } from 'react';
import { gameData, genshinConfig } from '../data/genshin';
import { todayIso } from '../model/dates';
import type { PriceTable } from '../model/pricing';
import type { CohortMode, PriceModel } from '../model/types';
import { useStore } from '../state/store';
import { itemName } from './catalog';
import { formatDate } from './format';

const BUDGETS = [
  { value: '0', label: 'F2P' },
  { value: '24', label: 'Луна' },
  { value: '32', label: 'Луна + БП' },
];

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
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const resetSettings = useStore((s) => s.resetSettings);
  const budgetPreset = BUDGETS.some((b) => Number(b.value) === settings.extraPullsPerVersion) ? String(settings.extraPullsPerVersion) : 'custom';

  return (
    <div className="gi-panel">
      <Group justify="space-between" mb="md">
        <Text className="section-title">Настройки модели</Text>
        <Button size="compact-sm" variant="subtle" leftSection={<IconRefresh size={14} />} onClick={resetSettings}>
          По умолчанию
        </Button>
      </Group>
      <Stack gap="lg">
        <Field
          label="Формула цены"
          hint={
            settings.priceModel === 'logp'
              ? 'Цена = −log₂ P(есть нужное число копий). Каждый бит — вдвое реже встречается. Цены отряда складываются как вероятность собрать весь отряд.'
              : 'Цена = копии / ожидаемое число копий (исходная идея: цена обратно пропорциональна «весу»).'
          }
        >
          <SegmentedControl
            fullWidth
            value={settings.priceModel}
            onChange={(v) => setSettings({ priceModel: v as PriceModel })}
            data={[
              { value: 'logp', label: 'Редкость, бит' },
              { value: 'inverse', label: 'Обратный вес' },
            ]}
          />
        </Field>

        <Field label="Бюджет игрока" hint="Дополнительные крутки за версию сверх бесплатных: Луна ≈ +24, боевой пропуск ≈ +8.">
          <Group gap="sm" wrap="nowrap">
            <SegmentedControl
              style={{ flex: 1 }}
              value={budgetPreset}
              onChange={(v) => v !== 'custom' && setSettings({ extraPullsPerVersion: Number(v) })}
              data={[...BUDGETS, { value: 'custom', label: 'Свой', disabled: true }]}
            />
            <NumberInput
              w={110}
              min={0}
              max={1000}
              suffix=" / в."
              value={settings.extraPullsPerVersion}
              onChange={(v) => setSettings({ extraPullsPerVersion: Math.max(0, Number(v) || 0) })}
            />
          </Group>
        </Field>

        <Field label="Доля эвентовых круток на оружие" hint="Остальное идёт в баннеры персонажей. На оружейном баннере крутки делятся поровну между двумя 5★ (Путь эпитомии на каждое).">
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
          label="Какие игроки"
          hint={
            settings.cohortMode === 'all'
              ? `Среднее по игрокам, начавшим в любой месяц с релиза (${table.cohorts} групп). Лимитки без реранов дороже: их получили только ранние игроки.`
              : settings.cohortMode === 'veteran'
                ? 'Один игрок, который играет с самого релиза.'
                : 'Один игрок, начавший в указанную дату.'
          }
        >
          <Stack gap="xs">
            <SegmentedControl
              fullWidth
              value={settings.cohortMode}
              onChange={(v) => setSettings({ cohortMode: v as CohortMode })}
              data={[
                { value: 'all', label: 'Все (среднее)' },
                { value: 'veteran', label: 'С релиза' },
                { value: 'since', label: 'С даты' },
              ]}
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

        <Field label="Дата расчёта" hint="Цены привязаны ко времени: баннеры после этой даты не учитываются.">
          <Group gap="sm" wrap="nowrap">
            <TextInput
              style={{ flex: 1 }}
              type="date"
              value={settings.asOf || todayIso()}
              min={genshinConfig.launchDate}
              onChange={(e) => setSettings({ asOf: e.currentTarget.value === todayIso() ? '' : e.currentTarget.value })}
            />
            <Button variant="light" disabled={!settings.asOf} onClick={() => setSettings({ asOf: '' })}>
              Сегодня
            </Button>
          </Group>
        </Field>

        <Field label="Разовый контент" hint="Часть дохода версии, которую новичок может добрать позже (исследование, сюжет, достижения), и за сколько дней он её соберёт.">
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
              suffix=" дн."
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
  return (
    <div className="gi-panel">
      <Text className="section-title" mb="sm">
        Как считается цена
      </Text>
      <Stack gap="xs" className="method-text">
        <Text size="sm">
          1. Берём все бесплатные крутки, которые игрок получил за время игры: стандартные идут в стандартный баннер, эвентовые — поровну по баннерам персонажей и оружия, которые шли в это время (с учётом доли на оружие). Хроники молитв не учитываются.
        </Text>
        <Text size="sm">
          2. Для каждого баннера считаем, сколько в среднем выпало каждого предмета: с учётом гаранта (средний шанс 5★ ≈ 1/62 крутки, 4★ ≈ 1/7,6), 50/50 и «Захвата сияния» с 5.0, Пути эпитомии, 4★ на повышенном шансе и общего пула.
        </Text>
        <Text size="sm">
          3. Складываем по всем баннерам — получаем ожидаемое число копий каждого предмета. Чем больше копий «раздала» игра, тем предмет дешевле. Старые 4★ почти бесплатны, стандартные 5★ дешевле лимитных, реран удешевляет.
        </Text>
        <Text size="sm">
          4. Число копий считаем распределённым по Пуассону и находим вероятность иметь нужное количество (C0 = 1 копия, C6 = 7; R1 = 1, R5 = 5). Цена = −log₂ этой вероятности. Цена отряда — сумма цен слотов.
        </Text>
        <Text size="sm">
          5. Чтобы учесть, что игроки начинали в разное время, результат усредняется по «когортам» — игрокам, начавшим в каждый месяц с релиза.
        </Text>
      </Stack>
    </div>
  );
}

function DataPanel() {
  return (
    <div className="gi-panel">
      <Text className="section-title" mb="xs">
        Данные
      </Text>
      <Text size="sm" mb="sm">
        Версия игры: <b>{gameData.latestVersion}</b>, баннеров: {gameData.banners.length}, обновлено {formatDate(gameData.generatedAt)}. История баннеров —{' '}
        <Anchor href={gameData.source} target="_blank" rel="noreferrer">
          paimon.moe
        </Anchor>
        . Доход по версиям — «Genshin Bookkeeping» (sectoidfodder) по данным{' '}
        <Anchor href="https://astravoy.net/genshin/pull-income" target="_blank" rel="noreferrer">
          AstraVoy
        </Anchor>
        : эвентовые = примогемы / 160 + переплетающиеся судьбы, включая исследование, сюжет, ивенты и бездну, без Луны и БП.
      </Text>
      <Accordion variant="contained" radius="md">
        <Accordion.Item value="income">
          <Accordion.Control>Бесплатные крутки по версиям</Accordion.Control>
          <Accordion.Panel>
            <Table.ScrollContainer minWidth={360} mah={320}>
              <Table striped withRowBorders={false} verticalSpacing={2} fz="xs">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Версия</Table.Th>
                    <Table.Th>Начало</Table.Th>
                    <Table.Th ta="right">Эвентовые</Table.Th>
                    <Table.Th ta="right">Стандартные</Table.Th>
                    <Table.Th />
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {genshinConfig.versions.map((v) => (
                    <Table.Tr key={v.version} title={v.note}>
                      <Table.Td>{v.version}</Table.Td>
                      <Table.Td>{formatDate(v.start)}</Table.Td>
                      <Table.Td ta="right">{v.eventFates}</Table.Td>
                      <Table.Td ta="right">{v.standardFates}</Table.Td>
                      <Table.Td c="dimmed">{v.note}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="gifts">
          <Accordion.Control>Бесплатные персонажи</Accordion.Control>
          <Accordion.Panel>
            <Text size="xs" c="dimmed" mb="xs">
              Постоянные источники достаются любому игроку, временные — только тем, кто уже играл. «На выбор» считается как равный шанс каждого варианта.
            </Text>
            <Stack gap={6}>
              {[...genshinConfig.gifts]
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((g, i) => (
                  <div key={i}>
                    <Text size="xs" fw={700}>
                      {formatDate(g.date)} · {g.note} {g.permanent ? '· постоянно' : ''}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {g.options.length > 1 ? 'на выбор: ' : ''}
                      {g.options.map(itemName).join(', ')}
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
