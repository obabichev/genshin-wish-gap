/**
 * Anonymous usage statistics through Umami (no cookies, no personal data).
 * Off unless the build sets VITE_UMAMI_WEBSITE_ID: only the GitHub Pages workflow does,
 * so local builds, the opened dist/index.html and forks send nothing.
 */

type EventData = Record<string, string | number | boolean>;
type Payload = Record<string, unknown>;

interface Umami {
  track(event: string, data?: EventData): void;
  track(payload: (props: Payload) => Payload): void;
}

declare global {
  interface Window {
    umami?: Umami;
  }
}

const WEBSITE_ID: string = import.meta.env.VITE_UMAMI_WEBSITE_ID ?? '';
const SCRIPT_URL: string = import.meta.env.VITE_UMAMI_SCRIPT_URL || 'https://cloud.umami.is/script.js';
const MAX_QUEUE = 50;

export const analyticsEnabled = Boolean(WEBSITE_ID) && typeof location !== 'undefined' && location.protocol === 'https:';

let queue: ((umami: Umami) => void)[] = [];

/** Loads the tracker; calls made before it loads are sent once it does. */
export function initAnalytics(): void {
  if (!analyticsEnabled || document.getElementById('umami-script')) return;
  const script = document.createElement('script');
  script.id = 'umami-script';
  script.defer = true;
  script.src = SCRIPT_URL;
  script.dataset.websiteId = WEBSITE_ID;
  script.dataset.autoTrack = 'false'; // tabs are not URLs, so page views are sent by hand
  script.onload = () => {
    const umami = window.umami;
    if (umami) queue.forEach((send) => send(umami));
    queue = [];
  };
  document.head.appendChild(script);
}

function send(call: (umami: Umami) => void): void {
  if (!analyticsEnabled) return;
  if (window.umami) call(window.umami);
  else if (queue.length < MAX_QUEUE) queue.push(call);
}

/** A page view for a tab, shown in the dashboard as the page "/<tab>". */
export function trackView(tab: string): void {
  send((umami) => umami.track((props) => ({ ...props, url: `/${tab}`, title: tab })));
}

export function track(event: string, data?: EventData): void {
  send((umami) => umami.track(event, data));
}

/** Wraps `send` so that rapid calls with the same key (typing a number, dragging) send only the last one. */
export function settled<A extends unknown[]>(sendLast: (...args: A) => void, ms: number) {
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  return (key: string, ...args: A) => {
    clearTimeout(timers.get(key));
    timers.set(
      key,
      setTimeout(() => {
        timers.delete(key);
        sendLast(...args);
      }, ms),
    );
  };
}

const settleSetting = settled((name: string, value: string) => track('setting', { name, value }), 1500);

/** A changed model setting; typing "120" digit by digit is sent once, as 120. */
export function trackSetting(name: string, value: unknown): void {
  settleSetting(name, name, String(value));
}
