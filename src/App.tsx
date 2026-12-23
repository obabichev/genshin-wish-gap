import { ActionIcon, Anchor, Badge, Group, Loader, SegmentedControl, Stack, Tabs, Text, Tooltip } from '@mantine/core';
import { IconBrandChrome, IconBrandGithub, IconChartBar, IconHome, IconSettings, IconUsersGroup } from '@tabler/icons-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { analyticsEnabled, track, trackView } from './analytics';
import { useL, type Lang } from './i18n';
import { decodeShareLink } from './state/share';
import { useStore } from './state/store';
import { usePrices } from './state/usePrices';
import { useVersion } from './state/useVersion';
import { HomeView } from './ui/HomeView';
import { ModelView } from './ui/ModelView';
import { PricesView } from './ui/PricesView';
import { SharedSquadView } from './ui/SharedSquadView';
import { SquadsView } from './ui/SquadsView';

const REPO_URL = 'https://github.com/obabichev/genshin-wish-gap';
/** The Wish Gap extension for stygian.moe in the Chrome Web Store. */
const EXTENSION_URL = 'https://chromewebstore.google.com/detail/wish-gap-for-stygianmoe/bmgncefpcpeoofmmnnghooohnkenjmef';

const readSharedLink = () => {
  const match = location.hash.match(/^#s=([A-Za-z0-9_-]+)$/);
  return match ? decodeShareLink(match[1]) : null;
};

/** The squad of a "#s=..." view-only link the page was opened with (back and forward included). */
function useSharedLink() {
  const [link, setLink] = useState(readSharedLink);
  useEffect(() => {
    const update = () => setLink(readSharedLink());
    window.addEventListener('hashchange', update);
    window.addEventListener('popstate', update);
    return () => {
      window.removeEventListener('hashchange', update);
      window.removeEventListener('popstate', update);
    };
  }, []);
  const close = useCallback(() => {
    history.pushState(null, '', location.pathname + location.search);
    setLink(null);
  }, []);
  return { link, close };
}

/** Keeps <html lang> and the tab title in sync with the chosen language. */
function useDocumentLanguage() {
  const { lang, t } = useL();
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.docTitle;
  }, [lang, t]);
}

function HeaderLink({ href, label, icon }: { href: string; label: string; icon: ReactNode }) {
  return (
    <Tooltip label={label}>
      <ActionIcon
        component="a"
        href={href}
        target="_blank"
        rel="noopener"
        variant="subtle"
        color="gray"
        radius="xl"
        size="lg"
        aria-label={label}
      >
        {icon}
      </ActionIcon>
    </Tooltip>
  );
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
  const shared = useSharedLink();
  useEffect(() => trackView(shared.link ? 'shared' : (tab ?? 'home')), [tab, shared.link]);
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
          <Group gap={6}>
            <HeaderLink href={EXTENSION_URL} label={t.app.extension} icon={<IconBrandChrome size={20} />} />
            <HeaderLink href={REPO_URL} label={t.app.github} icon={<IconBrandGithub size={20} />} />
            <LanguageSwitch />
          </Group>
          <Group gap={6} display={shared.link ? 'none' : undefined}>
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

      {shared.link ? (
        <SharedSquadView
          link={shared.link}
          onCopied={() => {
            shared.close();
            showSquads();
          }}
          onClose={() => {
            shared.close();
            setTab('home');
            window.scrollTo({ top: 0 });
          }}
        />
      ) : (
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
      )}

      <footer className="app-footer">
        {t.app.footer}
        {analyticsEnabled && ` ${t.app.analyticsNote}`}
        <div className="footer-links">
          <Anchor href={EXTENSION_URL} target="_blank" rel="noopener" c="dimmed" size="sm" className="footer-link">
            <IconBrandChrome size={14} /> {t.app.extension}
          </Anchor>
          <Anchor href={REPO_URL} target="_blank" rel="noopener" c="dimmed" size="sm" className="footer-link">
            <IconBrandGithub size={14} /> {t.app.github}
          </Anchor>
        </div>
      </footer>
    </div>
  );
}
