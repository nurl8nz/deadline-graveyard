import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useVirtualClock } from './useVirtualClock';
import { MockClock } from './MockClock';
import { MAX_TIME_OFFSET_MS, MAX_TICK_MS, DEFAULT_TICK_MS } from './types';
import { computeAnger } from '../domain/anger';

const HOUR = 3600 * 1000;

describe('useVirtualClock', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('clamps offset to [0, 7 days] (Req 12.4)', () => {
    const base = new MockClock(1_000_000);
    const { result } = renderHook(() => useVirtualClock({ clock: base }));

    act(() => result.current.setOffset(-5 * HOUR));
    expect(result.current.offset).toBe(0);

    act(() => result.current.setOffset(2 * HOUR));
    expect(result.current.offset).toBe(2 * HOUR);

    act(() => result.current.setOffset(MAX_TIME_OFFSET_MS + HOUR));
    expect(result.current.offset).toBe(MAX_TIME_OFFSET_MS);

    act(() => result.current.setOffset(Number.NaN));
    expect(result.current.offset).toBe(0);
  });

  it('now() reflects a new offset immediately after setOffset (Req 12.4)', () => {
    const base = new MockClock(1_000_000);
    const { result } = renderHook(() => useVirtualClock({ clock: base }));
    expect(result.current.now()).toBe(1_000_000);

    act(() => result.current.setOffset(HOUR));
    expect(result.current.now()).toBe(1_000_000 + HOUR);
  });

  it('re-renders on each tick interval, default 5s (Req 2.7)', () => {
    const base = new MockClock(0);
    let renders = 0;
    const { result } = renderHook(() => {
      renders++;
      return useVirtualClock({ clock: base });
    });
    expect(result.current.tickMs).toBe(DEFAULT_TICK_MS);
    const before = renders;
    act(() => {
      vi.advanceTimersByTime(DEFAULT_TICK_MS);
    });
    expect(renders).toBe(before + 1);
    act(() => {
      vi.advanceTimersByTime(DEFAULT_TICK_MS);
    });
    expect(renders).toBe(before + 2);
  });

  it('caps tickMs at 30s (Req 2.7)', () => {
    const { result } = renderHook(() =>
      useVirtualClock({ clock: new MockClock(0), tickMs: 120_000 }),
    );
    expect(result.current.tickMs).toBe(MAX_TICK_MS);
  });

  it('a fresh mount starts at offset 0, as after reload (Req 12.6)', () => {
    const base = new MockClock(0);
    const first = renderHook(() => useVirtualClock({ clock: base }));
    act(() => first.result.current.setOffset(3 * HOUR));
    expect(first.result.current.offset).toBe(3 * HOUR);
    first.unmount();

    const second = renderHook(() => useVirtualClock({ clock: base }));
    expect(second.result.current.offset).toBe(0);
    expect(second.result.current.now()).toBe(0);
  });

  it('derives anger from the virtual clock when offset > 0 (Req 2.8)', () => {
    const created = 0;
    const deadline = 10 * HOUR;
    const base = new MockClock(0);
    const { result } = renderHook(() => useVirtualClock({ clock: base }));

    expect(computeAnger(created, deadline, result.current.now())).toBe(0);

    act(() => result.current.setOffset(5 * HOUR));
    expect(computeAnger(created, deadline, result.current.now())).toBeCloseTo(0.5);

    act(() => result.current.setOffset(10 * HOUR));
    expect(computeAnger(created, deadline, result.current.now())).toBe(1);
  });
});
