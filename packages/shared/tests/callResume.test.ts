import { expect, test } from 'vitest';
import { isCallResume, noteCallEnded } from '../src/utils/callResume';

test('a play just after a call ends is the call resuming', () => {
  expect(isCallResume(1_000)).toBe(false);
  noteCallEnded(1_000);
  expect(isCallResume(1_000)).toBe(true);
  expect(isCallResume(10_999)).toBe(true);
  expect(isCallResume(11_000)).toBe(false);
});
