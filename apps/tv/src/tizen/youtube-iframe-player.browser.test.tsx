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

it('requires state from the current trusted frame and stops on a track change or pause', () => {
  const frame = update('M7lc1UVf-VE');
  expect(frame.src).toContain('activity=1');
  const target = frame.contentWindow!;
  const send = vi.spyOn(target, 'postMessage').mockImplementation(() => {});
  frame.dispatchEvent(new Event('load'));
  expect(send).toHaveBeenCalledExactlyOnceWith(
    'zoff:tv:activity',
    window.location.origin,
  );
  function signal(
    data: string,
    source: Window = target,
    origin = window.location.origin,
  ) {
    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', { source, origin, data }),
      );
    });
  }
  signal('zoff:tv:playing', window);
  signal('zoff:tv:playing', target, 'https://example.org');
  vi.advanceTimersByTime(300_000);
  expect(activity).not.toHaveBeenCalled();
  signal('zoff:tv:playing');
  expect(activity).toHaveBeenCalledOnce();
  signal('zoff:tv:inactive');
  vi.advanceTimersByTime(300_000);
  expect(activity).toHaveBeenCalledOnce();
  signal('zoff:tv:playing');
  update('dQw4w9WgXcQ');
  vi.advanceTimersByTime(300_000);
  expect(activity).toHaveBeenCalledTimes(2);
  signal('zoff:tv:playing');
  update('dQw4w9WgXcQ', false);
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
