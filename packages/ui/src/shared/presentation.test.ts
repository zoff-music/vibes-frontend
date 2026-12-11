import { expect, test } from 'vitest';
import { getQueueRemainderLabel, getScreenQueueCount } from './presentation';

test('TV and Cast reserve a footer for overflow without clipping the last row', () => {
  expect(getScreenQueueCount(240, 80, 3)).toBe(3);
  expect(getScreenQueueCount(240, 80, 4)).toBe(2);
  expect(getScreenQueueCount(268, 80, 4)).toBe(3);
  expect(getScreenQueueCount(267, 80, 4)).toBe(2);
  expect(getScreenQueueCount(960, 80, 8)).toBe(5);
  expect(getScreenQueueCount(0, 80, 1)).toBe(0);
});

test('a compact viewport still describes its queue when only a count fits', () => {
  expect(getScreenQueueCount(90, 80, 7)).toBe(0);
  expect(getQueueRemainderLabel(7, 0)).toBe('7 queued');
  expect(getQueueRemainderLabel(7, 2)).toBe('and 5 more');
  expect(getQueueRemainderLabel(0, 0)).toBeNull();
});
