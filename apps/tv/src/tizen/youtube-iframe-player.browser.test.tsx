import { PlaybackActivityProvider } from '@vibes/shared';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterAll, afterEach, beforeEach, expect, it, vi } from 'vitest';
import { YouTubeIframePlayer } from './youtube-iframe-player';

const playerUrl = vi.hoisted(() => {
  const url = URL.createObjectURL(
    new Blob(['<!doctype html>'], { type: 'text/html' }),
  );
  vi.stubEnv('VITE_TV_PLAYER_URL', `${url}#`);
  return url;
});
const root = document.createElement('div');
const activity = vi.fn(() => 240_000);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  activity.mockClear();
  document.body.append(root);
});

afterEach(() => {
  render(null, root);
  root.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

afterAll(() => {
  URL.revokeObjectURL(playerUrl);
  vi.unstubAllEnvs();
});

function update(sourceId: string, isPlaying = true) {
  act(() => {
    render(
      <PlaybackActivityProvider value={activity}>
        <YouTubeIframePlayer
          isPlaying={isPlaying}
          positionMs={0}
          sourceId={sourceId}
          title="Video"
        />
      </PlaybackActivityProvider>,
      root,
    );
  });
  return root.querySelector('iframe')!;
}

it('accepts playback only on the current player port and closes it on a track change or pause', ({
  onTestFinished,
}) => {
  const frame = update('M7lc1UVf-VE');
  expect(frame.src).toContain('activity=1');
  const target = frame.contentWindow!;
  const send = vi.spyOn(target, 'postMessage').mockImplementation(() => {});
  const channels: MessageChannel[] = [];
  vi.stubGlobal(
    'MessageChannel',
    class extends MessageChannel {
      constructor() {
        super();
        channels.push(this);
      }
    },
  );
  onTestFinished(() => {
    for (const channel of channels) channel.port2.close();
  });
  frame.dispatchEvent(new Event('load'));
  const first = channels[0]!;
  const closeFirst = vi.spyOn(first.port1, 'close');
  expect(send).toHaveBeenCalledExactlyOnceWith(
    'zoff:tv:activity',
    window.location.origin,
    [first.port2],
  );
  function signal(channel: MessageChannel, data: string) {
    act(() => {
      channel.port1.dispatchEvent(new MessageEvent('message', { data }));
    });
  }
  window.dispatchEvent(
    new MessageEvent('message', {
      source: target,
      origin: window.location.origin,
      data: 'zoff:tv:playing',
    }),
  );
  vi.advanceTimersByTime(300_000);
  expect(activity).not.toHaveBeenCalled();
  signal(first, 'zoff:tv:playing');
  expect(activity).toHaveBeenCalledOnce();
  signal(first, 'zoff:tv:inactive');
  vi.advanceTimersByTime(300_000);
  expect(activity).toHaveBeenCalledOnce();
  signal(first, 'zoff:tv:playing');
  update('dQw4w9WgXcQ');
  expect(closeFirst).toHaveBeenCalledOnce();
  frame.dispatchEvent(new Event('load'));
  const next = channels[1]!;
  const closeNext = vi.spyOn(next.port1, 'close');
  signal(first, 'zoff:tv:playing');
  vi.advanceTimersByTime(300_000);
  expect(activity).toHaveBeenCalledTimes(2);
  signal(next, 'zoff:tv:playing');
  update('dQw4w9WgXcQ', false);
  expect(closeNext).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(300_000);
  expect(activity).toHaveBeenCalledTimes(3);
});

it('keeps opted-out sessions on the script-free page', () => {
  vi.stubGlobal('navigator', { globalPrivacyControl: true });
  const frame = update('M7lc1UVf-VE');
  expect(frame.src).not.toContain('activity=1');
  const send = vi
    .spyOn(frame.contentWindow!, 'postMessage')
    .mockImplementation(() => {});
  frame.dispatchEvent(new Event('load'));
  expect(send).not.toHaveBeenCalled();
});
