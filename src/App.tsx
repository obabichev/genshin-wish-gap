import { Badge, Group, Loader, SegmentedControl, Stack, Tabs, Text } from '@mantine/core';
import { IconChartBar, IconHome, IconSettings, IconUsersGroup } from '@tabler/icons-react';
import { useCallback, useEffect, useState } from 'react';
import { analyticsEnabled, track, trackView } from './analytics';
import { dictionaries, useL, type Lang } from './i18n';
import { decodeSquad } from './state/share';
import { newSquad, useStore } from './state/store';
import { usePrices } from './state/usePrices';
import { useVersion } from './state/useVersion';
import { HomeView } from './ui/HomeView';
import { ModelView } from './ui/ModelView';
import { PricesView } from './ui/PricesView';
import { SquadsView } from './ui/SquadsView';

/** Imports a squad from a "#s=..." share link (on load or when the hash changes), then clears the hash. */
function useSharedSquadImport(onImport: () => void) {
  const addSquad = useStore((s) => s.addSquad);
  useEffect(() => {
    const importFromHash = () => {
      const match = location.hash.match(/^#s=([A-Za-z0-9_-]+)$/);
      if (!match) return;
      const shared = decodeSquad(match[1]);
      if (shared) {
        const t = dictionaries[useStore.getState().lang];
        addSquad(newSquad(shared.name || t.squads.fromLink, shared.slots));
        track('squad-from-link');
        onImport();
      }
      history.replaceState(null, '', location.pathname + location.search);
    };
    importFromHash();
    window.addEventListener('hashchange', importFromHash);
    return () => window.removeEventListener('hashchange', importFromHash);
  }, [addSquad, onImport]);
}

/** Keeps <html lang> and the tab title in sync with the chosen language. */
function useDocumentLanguage() {
  const { lang, t } = useL();
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.docTitle;
  }, [lang, t]);
}

function LanguageSwitch() {
  const { lang, t } = useL();
  const setLang = useStore((s) => s.setLang);
  return (
    <SegmentedControl
      size="xs"
      radius="xl"
      aria-label={t.app.language}
      value={lang}
      onChange={(v) => {
        setLang(v as Lang);
        track('language', { lang: v });
      }}
      data={[
        { value: 'en', label: 'EN' },
        { value: 'ru', label: 'RU' },
      ]}
    />
  );
}

export function App() {
  const { t } = useL();
  const [tab, setTab] = useState<string | null>('home');
  const showSquads = useCallback(() => {
    setTab('squads');
    window.scrollTo({ top: 0 });
  }, []);
  useSharedSquadImport(showSquads);
  useEffect(() => trackView(tab ?? 'home'), [tab]);
  useDocumentLanguage();
  const { table, stale } = usePrices();
  const asOf = useVersion();
  const s = table.settings;

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1 className="app-title">
            <span className="app-title__star">✦</span> {t.app.title}
          </h1>
          <Text size="sm" c="dimmed">
            {t.app.subtitle}
          </Text>
        </div>
        <Stack gap={8} align="flex-end" className="app-header__side">
          <LanguageSwitch />
          <Group gap={6}>
            {stale && <Loader size="xs" color="gold" />}
            <Badge variant="outline" color="gold">
              {t.app.badgeModel[s.priceModel]}
            </Badge>
            <Badge variant="outline" color="gold">
              {t.app.budget[s.extraPullsPerVersion] ?? t.app.extraPulls(s.extraPullsPerVersion)}
            </Badge>
            <Badge variant="outline" color={asOf.latest ? 'gray' : 'gold'}>
              {t.app.version(asOf.version, asOf.latest)}
            </Badge>
          </Group>
        </Stack>
      </header>

      <Tabs value={tab} onChange={setTab} variant="pills" radius="xl" keepMounted={false} className="app-tabs">
        <Tabs.List mb="md">
          <Tabs.Tab value="home" leftSection={<IconHome size={16} />}>
            {t.app.tabs.home}
          </Tabs.Tab>
          <Tabs.Tab value="squads" leftSection={<IconUsersGroup size={16} />}>
            {t.app.tabs.squads}
          </Tabs.Tab>
          <Tabs.Tab value="prices" leftSection={<IconChartBar size={16} />}>
            {t.app.tabs.prices}
          </Tabs.Tab>
          <Tabs.Tab value="model" leftSection={<IconSettings size={16} />}>
            {t.app.tabs.model}
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="home">
          <HomeView table={table} onOpenSquads={showSquads} />
        </Tabs.Panel>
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
        {t.app.footer}
        {analyticsEnabled && ` ${t.app.analyticsNote}`}
      </footer>
    </div>
  );
}
