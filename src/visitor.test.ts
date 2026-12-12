import { describe, expect, it } from 'vitest';
import { nextVisitor, VISIT_GAP_MS, visitorTraits } from './visitor';

const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.UTC(2026, 11, 12, 10, 0);
const makeId = () => 'new-id';

describe('nextVisitor', () => {
  it('creates a visitor on the first visit', () => {
    expect(nextVisitor(null, T0, makeId)).toEqual({ id: 'new-id', first: '2026-12-12', visits: 1, last: T0 });
  });

  it('keeps the id and counts a new visit after a pause', () => {
    const before = { id: 'abc', first: '2026-12-01', visits: 3, last: T0 - VISIT_GAP_MS };
    expect(nextVisitor(before, T0, makeId)).toEqual({ id: 'abc', first: '2026-12-01', visits: 4, last: T0 });
  });

  it('treats a reload within the pause as the same visit', () => {
    const before = { id: 'abc', first: '2026-12-01', visits: 3, last: T0 - 60_000 };
    expect(nextVisitor(before, T0, makeId).visits).toBe(3);
  });

  it('starts over when the stored value is broken', () => {
    for (const junk of [
      'x',
      42,
      { id: '' },
      { id: 'a', first: 'soon', visits: 1, last: 0 },
      { id: 'a'.repeat(60), first: '2026-12-01', visits: 1, last: 0 },
    ]) {
      expect(nextVisitor(junk, T0, makeId).id).toBe('new-id');
    }
  });
});

describe('visitorTraits', () => {
  it('describes how long and how often the visitor has been coming back', () => {
    const v = { id: 'abc', first: '2026-11-02', visits: 5, last: T0 };
    expect(visitorTraits(v, T0 + 3 * DAY)).toEqual({ visits: 5, first_visit: '2026-11', days_since_first: 43 });
  });
});
