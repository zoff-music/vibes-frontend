import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useReleasePausedPlayer } from './useReleasePausedPlayer';

const root = document.createElement('div');
let hidden = false;

interface RoomProps {
  paused: boolean;
}

function Room({ paused }: RoomProps) {
  const released = useReleasePausedPlayer(paused);
  return (
    <div>
      <button type="button">Playback</button>
      {!released && <iframe title="Player" />}
    </div>
  );
}

function update(paused: boolean) {
  act(() => render(<Room paused={paused} />, root));
}

function setHidden(value: boolean) {
  hidden = value;
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

const player = () => root.querySelector('iframe');

beforeEach(() => {
  hidden = false;
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  vi.spyOn(Document.prototype, 'hidden', 'get').mockImplementation(
    () => hidden,
  );
  document.body.append(root);
});

afterEach(() => {
  render(null, root);
  root.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('keeps the same playing frame through long hides and cancelled pauses', () => {
  update(false);
  const frame = player();
  expect(frame).toBeInstanceOf(HTMLIFrameElement);
  setHidden(true);
  advance(120_000);
  expect(player()).toBe(frame);
  update(true);
  advance(29_999);
  update(false);
  advance(120_000);
  expect(player()).toBe(frame);
  setHidden(false);
  expect(player()).toBe(frame);
});

it('releases only a continuously hidden, paused provider and wakes on Play', () => {
  update(true);
  const controls = root.querySelector('button');
  const frame = player();
  advance(60_000);
  setHidden(true);
  advance(20_000);
  setHidden(false);
  advance(20_000);
  expect(player()).toBe(frame);
  setHidden(true);
  advance(30_000);
  expect(player()).toBeNull();
  expect(root.querySelector('button')).toBe(controls);
  update(false);
  expect(player()).toBeInstanceOf(HTMLIFrameElement);
  advance(60_000);
  expect(player()).toBeInstanceOf(HTMLIFrameElement);
});

it('restores a paused provider on return and cancels pending work on exit', () => {
  setHidden(true);
  update(true);
  advance(30_000);
  expect(player()).toBeNull();
  setHidden(false);
  expect(player()).toBeInstanceOf(HTMLIFrameElement);
  setHidden(true);
  act(() => render(null, root));
  expect(vi.getTimerCount()).toBe(0);
});
