/**
 * A random id for this browser, so usage statistics can tell people apart and see who comes back.
 * It is not tied to anything personal and never leaves the browser except as the analytics distinct id.
 */

export interface Visitor {
  id: string;
  /** Day of the first visit, YYYY-MM-DD (UTC). */
  first: string;
  visits: number;
  /** Last time the site was opened, ms since epoch. */
  last: number;
}

/** Opening the site again after this pause counts as a new visit. */
export const VISIT_GAP_MS = 30 * 60 * 1000;
const STORAGE_KEY = 'genshin-wish-gap:visitor';
/** Umami's limit for a distinct id. */
const MAX_ID_LENGTH = 50;
const DAY_MS = 24 * 60 * 60 * 1000;

const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

function isVisitor(v: unknown): v is Visitor {
  if (!v || typeof v !== 'object') return false;
  const { id, first, visits, last } = v as Record<string, unknown>;
  return (
    typeof id === 'string' &&
    id.length > 0 &&
    id.length <= MAX_ID_LENGTH &&
    typeof first === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(first) &&
    Number.isInteger(visits) &&
    (visits as number) > 0 &&
    typeof last === 'number'
  );
}

/** The visitor after opening the site at `now`: the same id, one more visit after a pause. */
export function nextVisitor(stored: unknown, now: number, newId: () => string): Visitor {
  if (!isVisitor(stored)) return { id: newId(), first: isoDay(now), visits: 1, last: now };
  const newVisit = now - stored.last >= VISIT_GAP_MS;
  return { ...stored, visits: stored.visits + (newVisit ? 1 : 0), last: now };
}

/** Session properties for the analytics dashboard. */
export function visitorTraits(v: Visitor, now: number) {
  return {
    visits: v.visits,
    first_visit: v.first.slice(0, 7),
    days_since_first: Math.floor((Date.parse(isoDay(now)) - Date.parse(v.first)) / DAY_MS),
  };
}

/** Reads, updates and saves the visitor; without storage (private mode) the id lives for this page only. */
export function loadVisitor(now = Date.now()): Visitor {
  let stored: unknown = null;
  try {
    stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
  } catch {
    // unreadable or blocked storage: start a new visitor
  }
  const visitor = nextVisitor(stored, now, () => crypto.randomUUID());
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(visitor));
  } catch {
    // storage is full or blocked
  }
  return visitor;
}
