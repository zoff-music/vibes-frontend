import { afterEach, expect, it, vi } from 'vitest';
import { windowActivity } from './windowActivity';

afterEach(() => {
  vi.useRealTimers();
});

it('reports one idle transition, sleeps until input, then wakes immediately', () => {
  vi.useFakeTimers();
  const report = vi.fn();
  const active = windowActivity(report);
  vi.advanceTimersByTime(14_000);
  for (let i = 0; i < 1000; i++) active();
  expect(vi.getTimerCount()).toBe(1);
  vi.advanceTimersByTime(14_999);
  expect(report).not.toHaveBeenCalled();
  vi.advanceTimersByTime(120_000);
  expect(report.mock.calls).toEqual([[true]]);
  expect(vi.getTimerCount()).toBe(0);
  active();
  active();
  expect(report.mock.calls).toEqual([[true], [false]]);
  vi.advanceTimersByTime(15_000);
  expect(report.mock.calls).toEqual([[true], [false], [true]]);
  expect(vi.getTimerCount()).toBe(0);
});
