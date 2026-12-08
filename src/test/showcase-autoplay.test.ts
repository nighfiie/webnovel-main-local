import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useShowcaseAutoplay } from '@/hooks/use-showcase-autoplay';

describe('showcase autoplay', () => {
  const listeners = new Map<string, () => void>();
  const api = {
    scrollNext: vi.fn(),
    on: (event: string, callback: () => void) => listeners.set(event, callback),
    off: (event: string) => listeners.delete(event),
  };
  let motion: { matches: boolean; addEventListener: ReturnType<typeof vi.fn>; removeEventListener: ReturnType<typeof vi.fn> };
  beforeEach(() => {
    vi.useFakeTimers();
    api.scrollNext.mockClear();
    listeners.clear();
    motion = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    vi.stubGlobal('matchMedia', () => motion);
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('advances every six seconds and cleans up on unmount', () => {
    const hook = renderHook(() => useShowcaseAutoplay(api, true, false));
    act(() => vi.advanceTimersByTime(5999));
    expect(api.scrollNext).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(api.scrollNext).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(6000));
    expect(api.scrollNext).toHaveBeenCalledTimes(2);
    hook.unmount();
    act(() => vi.advanceTimersByTime(6000));
    expect(api.scrollNext).toHaveBeenCalledTimes(2);
    expect(listeners.size).toBe(0);
  });
  it('pauses during hover, focus, or explicit pause and resumes with a fresh delay', () => {
    const hook = renderHook(({ paused }) => useShowcaseAutoplay(api, true, paused), { initialProps: { paused: false } });
    act(() => vi.advanceTimersByTime(3000));
    hook.rerender({ paused: true });
    act(() => vi.advanceTimersByTime(12000));
    expect(api.scrollNext).not.toHaveBeenCalled();
    hook.rerender({ paused: false });
    act(() => vi.advanceTimersByTime(6000));
    expect(api.scrollNext).toHaveBeenCalledTimes(1);
  });
  it('still autoplays when the device prefers reduced motion', () => {
    motion.matches = true;
    renderHook(() => useShowcaseAutoplay(api, true, false));
    act(() => vi.advanceTimersByTime(6000));
    expect(api.scrollNext).toHaveBeenCalledTimes(1);
  });
  it('does not autoplay with fewer than two novels', () => {
    renderHook(() => useShowcaseAutoplay(api, false, false));
    act(() => vi.advanceTimersByTime(12000));
    expect(api.scrollNext).not.toHaveBeenCalled();
  });
  it('waits for dragging to finish and resets after manual selection', () => {
    renderHook(() => useShowcaseAutoplay(api, true, false));
    act(() => { listeners.get('pointerDown')?.(); vi.advanceTimersByTime(12000); });
    expect(api.scrollNext).not.toHaveBeenCalled();
    act(() => { listeners.get('pointerUp')?.(); vi.advanceTimersByTime(3000); listeners.get('select')?.(); vi.advanceTimersByTime(5999); });
    expect(api.scrollNext).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(api.scrollNext).toHaveBeenCalledTimes(1);
  });
});