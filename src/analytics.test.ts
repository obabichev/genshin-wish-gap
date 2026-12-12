import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { settled } from './analytics';

describe('settled', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('sends only the last call per key once the value settles', () => {
    const send = vi.fn();
    const settle = settled(send, 1000);
    settle('a', 1);
    settle('a', 12);
    settle('b', 5);
    settle('a', 120);
    expect(send).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(send.mock.calls).toEqual([[5], [120]]);
  });

  it('restarts the wait on every call', () => {
    const send = vi.fn();
    const settle = settled(send, 1000);
    settle('a', 1);
    vi.advanceTimersByTime(900);
    settle('a', 2);
    vi.advanceTimersByTime(900);
    expect(send).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    expect(send.mock.calls).toEqual([[2]]);
  });
});
