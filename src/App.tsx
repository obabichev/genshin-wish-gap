import { Badge, Group, Loader, Tabs, Text } from '@mantine/core';
import { IconChartBar, IconSettings, IconUsersGroup } from '@tabler/icons-react';
import { useCallback, useEffect, useState } from 'react';
import { gameData } from './data/genshin';
import { decodeSquad } from './state/share';
import { newSquad, useStore } from './state/store';
import { usePrices } from './state/usePrices';
import { unit } from './ui/format';
import { ModelView } from './ui/ModelView';
import { PricesView } from './ui/PricesView';
import { SquadsView } from './ui/SquadsView';

const BUDGET_LABEL: Record<number, string> = { 0: 'F2P', 24: 'Луна', 32: 'Луна + БП' };

/** Imports a squad from a "#s=..." share link (on load or when the hash changes), then clears the hash. */
function useSharedSquadImport(onImport: () => void) {
  const addSquad = useStore((s) => s.addSquad);
  useEffect(() => {
    const importFromHash = () => {
      const match = location.hash.match(/^#s=([A-Za-z0-9_-]+)$/);
      if (!match) return;
      const shared = decodeSquad(match[1]);
      if (shared) {
        addSquad(newSquad(shared.name || 'Отряд по ссылке', shared.slots));
        onImport();
      }
      history.replaceState(null, '', location.pathname + location.search);
    };
    importFromHash();
    window.addEventListener('hashchange', importFromHash);
    return () => window.removeEventListener('hashchange', importFromHash);
  }, [addSquad, onImport]);
}

export function App() {
  const [tab, setTab] = useState<string | null>('squads');
  const showSquads = useCallback(() => setTab('squads'), []);
  useSharedSquadImport(showSquads);
  const { table, stale } = usePrices();
  const s = table.settings;

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1 className="app-title">
            <span className="app-title__star">✦</span> Цена отряда
          </h1>
          <Text size="sm" c="dimmed">
            Genshin Impact · сколько стоит отряд, если цена предмета обратна тому, сколько его раздала игра
          </Text>
        </div>
        <Group gap={6}>
          {stale && <Loader size="xs" color="gold" />}
          <Badge variant="outline" color="gold">
            {s.priceModel === 'logp' ? 'редкость, ' : 'обратный вес, '}
            {unit(s.priceModel)}
          </Badge>
          <Badge variant="outline" color="gold">
            {BUDGET_LABEL[s.extraPullsPerVersion] ?? `+${s.extraPullsPerVersion} круток`}
          </Badge>
          <Badge variant="outline" color="gray">
            данные {gameData.latestVersion}
          </Badge>
        </Group>
      </header>

      <Tabs value={tab} onChange={setTab} variant="pills" radius="xl" keepMounted={false} className="app-tabs">
        <Tabs.List mb="md">
          <Tabs.Tab value="squads" leftSection={<IconUsersGroup size={16} />}>
            Отряды
          </Tabs.Tab>
          <Tabs.Tab value="prices" leftSection={<IconChartBar size={16} />}>
            Цены
          </Tabs.Tab>
          <Tabs.Tab value="model" leftSection={<IconSettings size={16} />}>
            Модель
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="squads">
          <SquadsView table={table} />
        </Tabs.Panel>
        <Tabs.Panel value="prices">
          <PricesView table={table} />
        </Tabs.Panel>
        <Tabs.Panel value="model">
          <ModelView table={table} />
        </Tabs.Panel>
      </Tabs>

      <footer className="app-footer">
        Фанатский инструмент, не связан с HoYoverse. Изображения — paimon.moe. Отряды и настройки хранятся только в этом браузере.
      </footer>
    </div>
  );
}
