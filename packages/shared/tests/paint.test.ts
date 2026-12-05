import { afterEach, expect, test, vi } from 'vitest';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test.each([
  { name: 'a stalled page load', loadAt: null, expectedAt: 3000 },
  { name: 'a completed page load', loadAt: 500, expectedAt: 500 },
])('releases waiting consumers for $name', async ({ loadAt, expectedAt }) => {
  vi.resetModules();
  vi.useFakeTimers();
  const events = new EventTarget();
  vi.stubGlobal('window', Object.assign(events, { setTimeout, clearTimeout }));
  vi.stubGlobal('document', { readyState: 'interactive' });
  vi.stubGlobal('PerformanceObserver', undefined);
  const { afterFirstPaint } = await import('../src/utils/paint');

  const ready = vi.fn();
  const first = afterFirstPaint();
  expect(afterFirstPaint()).toBe(first);
  void first.then(ready);
  await vi.advanceTimersByTimeAsync(expectedAt - 1);
  expect(ready).not.toHaveBeenCalled();

  if (loadAt !== null)
    setTimeout(() => events.dispatchEvent(new Event('load')), 1);
  await vi.advanceTimersByTimeAsync(1);
  expect(ready).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});
