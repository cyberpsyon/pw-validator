import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useIdleClear } from './useIdleClear.js';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('useIdleClear', () => {
  it('fires after ms of inactivity', () => {
    const cb = vi.fn();
    renderHook(() => useIdleClear(true, cb, 1000));
    act(() => { vi.advanceTimersByTime(1000); });
    expect(cb).toHaveBeenCalledTimes(1);
  });

  it('user activity resets the timer', () => {
    const cb = vi.fn();
    renderHook(() => useIdleClear(true, cb, 3000));
    act(() => { vi.advanceTimersByTime(2500); });
    act(() => { window.dispatchEvent(new Event('keydown')); });
    act(() => { vi.advanceTimersByTime(2500); });
    expect(cb).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(600); });
    expect(cb).toHaveBeenCalledTimes(1);
  });

  it('does nothing while inactive', () => {
    const cb = vi.fn();
    renderHook(() => useIdleClear(false, cb, 1000));
    act(() => { vi.advanceTimersByTime(5000); });
    expect(cb).not.toHaveBeenCalled();
  });

  it('stops listening after unmount', () => {
    const cb = vi.fn();
    const { unmount } = renderHook(() => useIdleClear(true, cb, 1000));
    unmount();
    act(() => { vi.advanceTimersByTime(2000); });
    expect(cb).not.toHaveBeenCalled();
  });
});
