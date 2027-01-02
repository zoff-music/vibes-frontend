import { expect, it, vi } from 'vitest';
import { observePage } from './index';
import { measureRoomAttempt } from './room';
import { submitSnapshot } from './submit';

it('does not create a visit, subscribe or emit during server rendering', () => {
  const send = vi.fn();
  expect(observePage('create', send)).toBeUndefined();
  expect(measureRoomAttempt()).toBeUndefined();
  expect(send).not.toHaveBeenCalled();
});

it('rejects missing, malformed and incomplete snapshots', async () => {
  expect(await submitSnapshot(null)).toBe(false);
  expect(await submitSnapshot('{')).toBe(false);
  expect(await submitSnapshot('{"page":"home"}')).toBe(false);
});
