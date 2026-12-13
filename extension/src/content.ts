/**
 * Content script for stygian.moe: finds teams (character portraits with "C2"/"R5" labels) and puts
 * the Genshin Wish Gap price next to each team's cost. The page is a single-page app, so it keeps
 * watching for changes (pagination, filters) and updates the prices.
 */

import type { Lang } from '../../src/i18n/format';
import type { PriceExport } from '../../src/model/export';
import { createMatcher, readSlot, type Matcher, type RawSlot } from './match';
import { describeTeam, type TeamDescription } from './team';

const CHARACTER_IMG = 'img[src*="characters-cdn.stygianonslaught.com"]';
const WEAPON_IMG = 'img[src*="weapons-cdn.stygianonslaught.com"]';
/** Marks our badges; the team element keeps the team it was priced for in SIGNATURE. */
const MARK = 'data-wish-gap';
const SIGNATURE = 'data-wish-gap-team';
const MAX_SLOTS = 4;
/** How far up from a team to look for its "Cost" label. */
const CARD_DEPTH = 6;
const lang: Lang = navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'en';
const HINT = { en: 'Click to open this team in the calculator', ru: 'Нажмите, чтобы открыть отряд в калькуляторе' }[lang];

function texts(el: Element): string[] {
  const out: string[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const t = node.textContent?.trim();
    if (t) out.push(t);
  }
  return out;
}

/** The largest element around a portrait that holds no other portrait: one team slot. */
function slotOf(img: Element): Element {
  let slot = img;
  while (slot.parentElement && slot.parentElement !== document.body && slot.parentElement.querySelectorAll(CHARACTER_IMG).length === 1) {
    slot = slot.parentElement;
  }
  return slot;
}

/** Teams on the page: 1-4 slots side by side, at least one with a constellation label. */
function findTeams(): Map<Element, Element[]> {
  const teams = new Map<Element, Element[]>();
  for (const img of document.querySelectorAll(CHARACTER_IMG)) {
    const slot = slotOf(img);
    const team = slot.parentElement;
    if (!team) continue;
    teams.set(team, [...(teams.get(team) ?? []), slot]);
  }
  for (const [team, slots] of teams) {
    if (slots.length > MAX_SLOTS || !slots.some((s) => texts(s).some((t) => /^C[0-6]$/i.test(t)))) teams.delete(team);
  }
  return teams;
}

function rawSlot(slot: Element): RawSlot {
  const portrait = slot.querySelector(CHARACTER_IMG) as HTMLImageElement;
  const weapon = slot.querySelector(WEAPON_IMG) as HTMLImageElement | null;
  const file = (img: HTMLImageElement) => img.getAttribute('src') ?? '';
  const fromFile = decodeURIComponent(file(portrait).split('/').pop() ?? '').replace(/\.\w+$/, '');
  return { character: portrait.alt || fromFile, texts: texts(slot), ...(weapon ? { weaponFile: file(weapon) } : {}) };
}

/** "Cost" labels of the card the team belongs to; the price goes right after each of them. */
function costCells(team: Element): Element[] {
  let card: Element | null = team;
  for (let i = 0; card && i < CARD_DEPTH; i++, card = card.parentElement) {
    const labels = [...card.querySelectorAll('p, span, div')].filter(
      (el) => el.children.length === 0 && /^cost:?$/i.test(el.textContent?.trim() ?? ''),
    );
    if (labels.length) return labels.map((l) => l.parentElement!).filter(Boolean);
  }
  return [];
}

function badge(d: TeamDescription): HTMLAnchorElement {
  const a = document.createElement('a');
  a.setAttribute(MARK, '');
  a.href = d.url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.title = [...d.details, '', HINT].join('\n');
  a.textContent = `${d.label}${d.unknown.length ? ' ?' : ''}`;
  Object.assign(a.style, {
    display: 'inline-flex',
    alignItems: 'center',
    margin: '2px 0 2px 6px',
    padding: '1px 7px',
    borderRadius: '6px',
    background: 'linear-gradient(180deg, #ecd9a6, #c9a663)',
    color: '#1d1b30',
    font: '600 12px/1.5 system-ui, sans-serif',
    textDecoration: 'none',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
  });
  // Cards open a details view on click; the badge only follows its own link.
  a.addEventListener('click', (e) => e.stopPropagation());
  return a;
}

function priceTeams(exported: PriceExport, match: Matcher): void {
  for (const [team, slots] of findTeams()) {
    const reads = slots.map((s) => readSlot(rawSlot(s), match));
    const signature = JSON.stringify(reads.map((r) => [r.slot, r.unknown]));
    const cells = costCells(team);
    const placed = cells.length ? cells.every((c) => c.querySelector(`[${MARK}]`)) : team.previousElementSibling?.hasAttribute(MARK);
    if (team.getAttribute(SIGNATURE) === signature && placed) continue;

    team.setAttribute(SIGNATURE, signature);
    for (const old of cells.flatMap((c) => [...c.querySelectorAll(`[${MARK}]`)])) old.remove();
    if (team.previousElementSibling?.hasAttribute(MARK)) team.previousElementSibling.remove();
    const d = describeTeam(exported, reads, lang);
    if (cells.length) cells.forEach((c) => c.append(badge(d)));
    else team.before(badge(d));
  }
}

function loadPrices(): Promise<PriceExport | null> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: 'wish-gap:prices' }, (response) => {
      resolve(chrome.runtime.lastError ? null : ((response as PriceExport | null) ?? null));
    });
  });
}

const ours = (node: Node | null) => !!(node instanceof Element ? node : node?.parentElement)?.closest(`[${MARK}]`);

async function main() {
  const exported = await loadPrices();
  if (!exported) return;
  const match = createMatcher(exported);
  const run = () => priceTeams(exported, match);
  run();
  let timer: ReturnType<typeof setTimeout> | undefined;
  new MutationObserver((mutations) => {
    if (mutations.every((m) => ours(m.target) || [...m.addedNodes, ...m.removedNodes].every(ours))) return;
    clearTimeout(timer);
    timer = setTimeout(run, 250);
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['src', 'alt'] });
}

void main();
