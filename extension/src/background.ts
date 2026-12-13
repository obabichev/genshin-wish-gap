/**
 * Fetches prices.json from the calculator's site and caches it, so the prices follow the site:
 * a new game version on the site means new prices here, without updating the extension.
 * Until the site answers, the snapshot bundled with the extension is used.
 */

import type { PriceExport } from '../../src/model/export';

const PRICES_URL: string = import.meta.env.VITE_PRICES_URL || 'https://obabichev.github.io/genshin-wish-gap/prices.json';
const MAX_AGE_MS = 6 * 60 * 60 * 1000;
/** After a failed fetch, try the site again this much later. */
const RETRY_MS = 30 * 60 * 1000;

const isPriceExport = (x: unknown): x is PriceExport =>
  !!x && typeof x === 'object' && typeof (x as PriceExport).version === 'string' && typeof (x as PriceExport).items === 'object';

async function fetchPrices(url: string): Promise<PriceExport | null> {
  try {
    const response = await fetch(url, { cache: 'no-cache' });
    const data: unknown = response.ok ? await response.json() : null;
    return isPriceExport(data) ? data : null;
  } catch {
    return null;
  }
}

async function getPrices(): Promise<PriceExport | null> {
  const { prices, fetchedAt } = await chrome.storage.local.get(['prices', 'fetchedAt']);
  const cached = isPriceExport(prices) ? prices : null;
  if (cached && Date.now() - Number(fetchedAt) < MAX_AGE_MS) return cached;
  const fresh = await fetchPrices(PRICES_URL);
  if (fresh) {
    await chrome.storage.local.set({ prices: fresh, fetchedAt: Date.now() });
    return fresh;
  }
  // Offline or the site is down: keep an older list, or fall back to the bundled snapshot.
  const fallback = cached ?? (await fetchPrices(chrome.runtime.getURL('prices.json')));
  if (fallback) await chrome.storage.local.set({ prices: fallback, fetchedAt: Date.now() - MAX_AGE_MS + RETRY_MS });
  return fallback;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if ((message as { type?: string })?.type !== 'wish-gap:prices') return false;
  void getPrices().then(sendResponse);
  return true; // answer asynchronously
});
