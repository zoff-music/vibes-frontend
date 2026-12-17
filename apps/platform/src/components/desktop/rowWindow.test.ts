import { describe, expect, it } from 'vitest';
import { libraryWindow, rowWindow } from './rowWindow';

describe('desktop list window', () => {
  it('loads only the part of the Library visible below featured rooms', () => {
    const below = libraryWindow(-600, 580, 58, 500);
    expect(below).toEqual({ start: 0, end: 0 });
    const first = libraryWindow(-348, 580, 58, 500, below);
    expect(first).toEqual({ start: 0, end: 8 });
    const full = libraryWindow(0, 580, 58, 500, first);
    expect(full.end).toBe(14);
    expect(libraryWindow(-348, 580, 58, 500, full)).toEqual(first);
  });

  it('reuses a buffered window until scrolling reaches its margin', () => {
    const initial = rowWindow(0, 580, 58, 500);
    expect(initial).toEqual({ start: 0, end: 16 });
    expect(rowWindow(4 * 58, 580, 58, 500, initial)).toBe(initial);
    const next = rowWindow(5 * 58, 580, 58, 500, initial);
    expect(next.end).toBeGreaterThan(initial.end);
    expect(rowWindow(0, 580, 58, 500, next)).toBe(next);
  });

  it('bounds the mounted rows across jumps, resizes and fractional scroll positions', () => {
    const count = 50_000;
    const step = 58;
    let range = rowWindow(0, 2000, step, count);
    for (const height of [350, 813, 1840]) {
      for (const top of [-12, 0, 65.5, 785.4, 2_800_000, count * step, 2, 0]) {
        range = rowWindow(top, height, step, count, range);
        const y = Math.max(0, Math.min(top, count * step - height));
        expect(range.start).toBeGreaterThanOrEqual(0);
        expect(range.end).toBeLessThanOrEqual(count);
        expect(range.start * step).toBeLessThanOrEqual(y);
        expect(range.end * step).toBeGreaterThanOrEqual(y + height);
        expect(range.end - range.start).toBeLessThanOrEqual(
          Math.ceil(height / step) + 14,
        );
      }
    }
  });

  it('does not keep an empty window after a filter, clear or queue refill', () => {
    const last = rowWindow(100_000, 660, 58, 500);
    expect(last.end).toBe(500);
    expect(rowWindow(100_000, 660, 58, 2, last)).toEqual({ start: 0, end: 2 });
    const empty = rowWindow(100_000, 660, 58, 0, last);
    expect(empty).toEqual({ start: 0, end: 0 });
    expect(rowWindow(0, 660, 58, 500, empty).end).toBeGreaterThan(11);
  });
});
