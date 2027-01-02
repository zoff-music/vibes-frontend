import type { Measurement } from '@vibes/models';
import { render } from 'preact';
import { afterEach, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { observePage } from './index';
import { measureRoomAttempt } from './room';

const root = document.createElement('div');
let stop: (() => void) | undefined;
const snapshots: Measurement[] = [];
const save = (snapshot: Measurement) => snapshots.push(snapshot);

afterEach(() => {
  stop?.();
  stop = undefined;
  snapshots.length = 0;
  render(null, root);
  root.remove();
  localStorage.removeItem('plausible_ignore');
});

it('counts actual impressions, trusted clicks and successful setup on a shared visit', async () => {
  document.body.append(root);
  render(
    <button type="button" data-measure="primary">
      Create
    </button>,
    root,
  );
  const button = root.querySelector('button');
  if (!button) throw new Error('Missing button');
  button.focus();
  stop = observePage('listening', save);
  expect(snapshots[0]).toMatchObject({ present: 1, seen: 0 });
  button.click();
  await expect.poll(() => snapshots.at(-1)?.seen, { timeout: 4000 }).toBe(1);
  expect(snapshots.at(-1)?.clicked).toBe(0);
  await userEvent.click(button);
  await userEvent.click(button);
  stop?.();
  const first = snapshots.at(-1);
  expect(first).toMatchObject({ clicks: 2, clicked: 1, seen: 1 });
  render(
    <form data-start-variant="shortcut">
      <input value="sensitive text" />
    </form>,
    root,
  );
  stop = observePage('create', save);
  const complete = measureRoomAttempt();
  expect(snapshots.at(-1)).toMatchObject({
    submitted: true,
    created: false,
    visitId: first?.visitId,
    variant: 'shortcut',
  });
  expect(snapshots.at(-1)?.viewId).not.toBe(first?.viewId);
  complete?.();
  expect(snapshots.at(-1)?.created).toBe(true);
  expect(JSON.stringify(snapshots)).not.toContain('sensitive text');
  stop?.();
  expect(measureRoomAttempt()).toBeUndefined();
});

it('honors browser opt-out before creating a page view', () => {
  localStorage.setItem('plausible_ignore', 'true');
  stop = observePage('home', save);
  expect(stop).toBeUndefined();
  expect(snapshots).toHaveLength(0);
});

it('disposes a view once and credits a late room response to the submitting view', () => {
  const leave = observePage('create', save);
  const complete = measureRoomAttempt();
  const first = snapshots[0];
  leave?.();
  leave?.();
  expect(measureRoomAttempt()).toBeUndefined();
  stop = observePage('home', save);
  const next = snapshots.at(-1);
  expect(next?.viewId).not.toEqual(first?.viewId);
  expect(next?.visitId).toBe(first?.visitId);
  complete?.();
  expect(snapshots.at(-1)).toMatchObject({
    viewId: first?.viewId,
    created: true,
  });
  expect(snapshots.filter((row) => row.page === 'home')).toEqual([next]);
  expect(new Set(snapshots.map((row) => row.viewId)).size).toBe(2);
});

it('caps activity at five seconds and stops counting on blur', async () => {
  document.body.append(root);
  render(<button type="button">Interact</button>, root);
  const button = root.querySelector('button');
  if (!button) throw new Error('Missing button');
  button.focus();
  const now = vi.spyOn(performance, 'now').mockReturnValue(100);
  stop = observePage('home', save);
  await userEvent.click(button);
  now.mockReturnValue(7000);
  window.dispatchEvent(new Event('blur'));
  expect(snapshots.at(-1)?.activeMs).toBe(5000);
  now.mockReturnValue(18000);
  window.dispatchEvent(new Event('focus'));
  await userEvent.click(button);
  now.mockReturnValue(18100);
  stop?.();
  expect(snapshots.at(-1)?.activeMs).toBe(5100);
  now.mockRestore();
});
