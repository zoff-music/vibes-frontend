import {
  initializeBrowserAnalytics,
  trackBrowserPlayback,
} from '@vibes/api/browserAnalytics';
import {
  PlaybackActivityProvider,
  usePlaybackActivity,
  usePlaybackHeartbeat,
  usePlaybackProgress,
} from '@vibes/shared';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const root = document.createElement('div');
const minute = 60_000;
const report = vi.fn<(roomId: string) => void>();
let progress: ((positionMs: number) => void) | undefined;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  report.mockReset();
  document.body.append(root);
});

afterEach(() => {
  render(null, root);
  root.remove();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

interface SessionProps {
  roomId: string | null;
  state: 'playing' | 'paused' | 'progress';
  sourceId: string;
}

function Player({ state, sourceId }: Omit<SessionProps, 'roomId'>) {
  usePlaybackActivity(state === 'playing');
  progress = usePlaybackProgress(sourceId, state === 'progress');
  return null;
}

function Session({ roomId, state, sourceId }: SessionProps) {
  const heartbeat = usePlaybackHeartbeat(roomId, (id) => report(id));
  return (
    <PlaybackActivityProvider value={heartbeat}>
      <Player key={sourceId} state={state} sourceId={sourceId} />
    </PlaybackActivityProvider>
  );
}

function update(
  state: SessionProps['state'],
  sourceId = 'one',
  roomId: string | null = 'live',
) {
  act(() => {
    render(<Session roomId={roomId} state={state} sourceId={sourceId} />, root);
  });
}

it('keeps the room deadline across short tracks and provider changes', () => {
  update('playing');
  vi.advanceTimersByTime(2 * minute);
  update('playing', 'two');
  vi.advanceTimersByTime(minute);
  update('progress', 'three');
  progress?.(0);
  vi.advanceTimersByTime(minute - 1);
  progress?.(minute - 1);
  expect(report).not.toHaveBeenCalled();
  vi.advanceTimersByTime(500);
  progress?.(minute + 499);
  expect(report).toHaveBeenCalledExactlyOnceWith('live');
  update('playing', 'four');
  vi.advanceTimersByTime(8 * minute);
  expect(report).toHaveBeenCalledTimes(3);
});

it('stops on pause or unmount, resumes once, and starts a fresh deadline per room', () => {
  update('playing');
  vi.advanceTimersByTime(3 * minute);
  update('paused');
  vi.advanceTimersByTime(10 * minute);
  expect(report).not.toHaveBeenCalled();
  update('playing');
  expect(report).toHaveBeenCalledExactlyOnceWith('live');
  vi.advanceTimersByTime(3 * minute);
  update('playing', 'one', 'next');
  vi.advanceTimersByTime(minute);
  expect(report).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(3 * minute);
  expect(report).toHaveBeenLastCalledWith('next');
  update('playing', 'one', null);
  vi.advanceTimersByTime(8 * minute);
  update('playing');
  act(() => render(null, root));
  vi.advanceTimersByTime(8 * minute);
  expect(report).toHaveBeenCalledTimes(2);
});

it('requires advancing provider positions, excluding stalled players, seeks and stale samples', () => {
  update('progress');
  progress?.(0);
  vi.advanceTimersByTime(5 * minute);
  progress?.(0);
  progress?.(90_000);
  progress?.(1);
  update('progress', 'second');
  progress?.(2);
  expect(report).not.toHaveBeenCalled();
  vi.advanceTimersByTime(500);
  progress?.(502);
  expect(report).toHaveBeenCalledExactlyOnceWith('live');
});

it('uses the real tracker, preserving desktop metadata and respecting opt-outs during playback', async () => {
  vi.useRealTimers();
  const requests = vi
    .spyOn(window, 'fetch')
    .mockResolvedValue(new Response(null, { status: 202 }));
  initializeBrowserAnalytics({
    desktop: { platform: 'darwin', version: '1.2', windowKind: 'floating' },
  });
  await expect.poll(() => requests.mock.calls.length).toBeGreaterThan(0);
  requests.mockClear();
  trackBrowserPlayback(' Test Room ');
  expect(requests).toHaveBeenCalledOnce();
  const [endpoint, init] = requests.mock.calls[0]!;
  expect(endpoint).toBe('/api/v1/activities');
  expect(await new Response(init?.body).json()).toMatchObject({
    n: 'Playback',
    d: 'zoff.me',
    u: 'https://zoff.me/test%20room',
    i: false,
    p: {
      surface: 'desktop',
      app_platform: 'tauri',
      desktop_window: 'floating',
      app_version: '1.2',
    },
  });
  vi.stubGlobal('navigator', { doNotTrack: '1' });
  trackBrowserPlayback('room');
  vi.stubGlobal('navigator', { globalPrivacyControl: true });
  trackBrowserPlayback('room');
  vi.unstubAllGlobals();
  localStorage.setItem('plausible_ignore', 'true');
  trackBrowserPlayback('room');
  localStorage.removeItem('plausible_ignore');
  expect(requests).toHaveBeenCalledOnce();
});
