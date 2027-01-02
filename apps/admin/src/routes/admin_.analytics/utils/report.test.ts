import { expect, it } from 'vitest';
import { difference, estimate, points } from './experiment';
import { dailySeries, lastReportDay } from './report';

it('uses Oslo calendar days across midnight and the spring clock change', () => {
  const now = new Date('2026-03-29T22:10:00Z');
  expect(lastReportDay(now, 0)).toBe('2026-03-30');
  expect(lastReportDay(now, 1)).toBe('2026-03-29');
  expect(lastReportDay(now, 2)).toBe('2026-03-28');
  const days = dailySeries([], '2026-03-30', 28);
  expect(days).toHaveLength(28);
  expect(days[0].date).toBe('2026-03-03');
  expect(days.at(-1)?.date).toBe('2026-03-30');
  expect(days.every((day) => day.group === undefined)).toBe(true);
});

it('keeps an interval for empty and perfect conversion but no estimate without exposure', () => {
  expect(estimate(0, 0)).toBeNull();
  expect(estimate(0, 1)?.high).toBeCloseTo(0.79345, 4);
  expect(estimate(1, 1)?.low).toBeCloseTo(0.20655, 4);
  expect(difference(estimate(0, 10), null)).toBeNull();
});

it('graphs B minus A in percentage points and respects the direction of each interval', () => {
  const a = estimate(150, 300);
  const b = estimate(200, 350);
  const range = difference(a, b);
  expect(range?.point).toBeCloseTo(0.07143, 4);
  expect(range?.low).toBeCloseTo(-0.0054, 3);
  expect(range?.high).toBeCloseTo(0.147, 3);
  expect(difference(b, a)?.high).toBeCloseTo(-(range?.low ?? 0), 5);
  expect(difference(estimate(0, 50), estimate(50, 50))?.high).toBe(1);
  expect(points(-0.00001)).toBe('0');
});
