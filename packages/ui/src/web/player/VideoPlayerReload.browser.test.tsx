import '@vibes/tailwind/styles.css';
import type { PlaybackStateV2 } from '@vibes/models';
import { PlaybackActivityProvider, usePlaybackStore } from '@vibes/shared';
import { hydrate, render } from 'preact';
import { act } from 'preact/test-utils';
import renderToString from 'preact-render-to-string';
import { afterEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { VideoPlayer } from './VideoPlayer';
import type { YouTubeConfiguration, YouTubePlayer } from './youtube';

const instances: PlayerDouble[] = [];
class PlayerDouble implements YouTubePlayer {
  position = 0;
  volume = 100;
  muted = false;
  state = 2;
  videoId: string;
  constructor(
    readonly frame: HTMLElement,
    readonly configuration: YouTubeConfiguration,
  ) {
    this.videoId = configuration.videoId;
    frame.setAttribute('src', 'about:blank');
    instances.push(this);
  }
  destroy = vi.fn(() => this.frame.remove());
  addEventListener() {}
  removeEventListener() {}
  setSize() {}
  getCurrentTime() {
    return this.position;
  }
  getVideoData() {
    return { video_id: this.videoId };
  }
  getVolume() {
    return this.volume;
  }
  getPlayerState() {
    return this.state;
  }
  isMuted() {
    return this.muted;
  }
  mute() {
    this.muted = true;
  }
  unMute() {
    this.muted = false;
  }
  setVolume(volume: number) {
    this.volume = volume;
  }
  seekTo(seconds: number) {
    this.position = seconds;
  }
  playVideo() {
    this.state = 1;
    queueMicrotask(() => this.configuration.events.onStateChange({ data: 1 }));
  }
  pauseVideo() {
    this.state = 2;
    queueMicrotask(() => this.configuration.events.onStateChange({ data: 2 }));
  }
  loadVideoById(id: string, seconds = 0) {
    this.videoId = id;
    this.position = seconds;
    this.playVideo();
  }
}

let root: HTMLDivElement;
afterEach(() => {
  render(null, root);
  root.remove();
  delete window.YT;
  instances.length = 0;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('requires local YouTube playback before reporting activity and stops while buffering or failed', async () => {
  window.YT = { Player: PlayerDouble };
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  usePlaybackStore.getState().resetPlaybackState(
    {
      currentPlaylistItem: {
        id: 'playing-item',
        sourceId: 'playing-video',
        sourceType: 'youtube',
        title: 'Video',
        duration: 900,
        thumbnailUrl: '',
        addedAt: '2026-01-01T00:00:00Z',
      },
      isPlaying: true,
      positionMs: 0,
      updatedAt: new Date().toISOString(),
      serverTimeMs: Date.now(),
    },
    'server',
  );
  root = document.createElement('div');
  document.body.append(root);
  const activity = vi.fn(() => 240_000);
  await act(() => {
    render(
      <PlaybackActivityProvider value={activity}>
        <VideoPlayer fill allowUnmutedAutoplay />
      </PlaybackActivityProvider>,
      root,
    );
  });
  await expect.poll(() => instances.length).toBe(1);
  expect(activity).not.toHaveBeenCalled();
  const player = instances[0]!;
  const { events } = player.configuration;
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  await act(async () => {
    events.onReady({ target: player });
    // PlayerDouble delivers the SDK's PLAYING state on a microtask.
    await Promise.resolve();
  });
  expect(activity).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(240_000);
  expect(activity).toHaveBeenCalledTimes(2);
  player.state = 3;
  await act(() => events.onStateChange({ data: 3 }));
  vi.advanceTimersByTime(240_000);
  expect(activity).toHaveBeenCalledTimes(2);
  await act(async () => {
    player.playVideo();
    await Promise.resolve();
  });
  expect(activity).toHaveBeenCalledTimes(3);
  await act(() => events.onError({ data: 153 }));
  vi.advanceTimersByTime(240_000);
  expect(activity).toHaveBeenCalledTimes(3);
});

it('keeps a muted desktop handoff playing but accepts Pause on the new video', async () => {
  window.YT = { Player: PlayerDouble };
  const snapshot = (id: string, positionMs: number): PlaybackStateV2 => ({
    currentPlaylistItem: {
      id,
      sourceId: id,
      sourceType: 'youtube',
      title: id,
      duration: 240,
      thumbnailUrl: '',
      addedAt: '2026-01-01T00:00:00Z',
    },
    isPlaying: true,
    positionMs,
    updatedAt: new Date(Date.now() + positionMs).toISOString(),
    serverTimeMs: Date.now(),
  });
  usePlaybackStore
    .getState()
    .resetPlaybackState(snapshot('first', 0), 'server');
  const pause = vi.fn();
  root = document.createElement('div');
  document.body.append(root);
  await act(() => {
    render(
      <VideoPlayer
        fill
        autoplayOnly
        allowUnmutedAutoplay
        volume={0}
        onLocalPause={pause}
      />,
      root,
    );
  });
  await expect.poll(() => instances.length).toBe(1);
  const player = instances[0]!;
  const { events } = player.configuration;
  await act(() => events.onReady({ target: player }));
  const load = vi.spyOn(player, 'loadVideoById').mockImplementation((id) => {
    // WebView2 receives PAUSED for the incoming ID at zero before
    // YouTube applies the requested offset and emits PLAYING.
    player.videoId = id;
    player.position = 0;
    player.state = 2;
    events.onStateChange({ data: 2 });
  });
  await act(() =>
    usePlaybackStore
      .getState()
      .setPlaybackState(snapshot('second', 15_000), 'server'),
  );
  expect(load).toHaveBeenCalledWith('second', expect.any(Number));
  expect(pause).not.toHaveBeenCalled();
  await act(() => player.playVideo());
  await act(() => player.pauseVideo());
  expect(pause).toHaveBeenCalledOnce();
});

it.each([
  { playing: false, volume: 37, autoplayOnly: false },
  { playing: true, volume: 37, autoplayOnly: false },
  { playing: true, volume: 0, autoplayOnly: false },
  { playing: true, volume: 37, autoplayOnly: true },
])(
  'recreates the SDK locally (playing=$playing, volume=$volume, autoplayOnly=$autoplayOnly)',
  async ({ playing, volume, autoplayOnly }) => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    window.YT = { Player: PlayerDouble };
    usePlaybackStore.getState().setPlaybackState(
      {
        currentPlaylistItem: {
          id: 'item',
          sourceId: 'current-video',
          sourceType: 'youtube',
          title: 'Video',
          publisher: 'Publisher',
          duration: 600,
          thumbnailUrl: '',
          addedAt: '2026-01-01T00:00:00Z',
        },
        isPlaying: playing,
        positionMs: 42000,
        updatedAt: new Date().toISOString(),
        serverTimeMs: Date.now(),
      },
      'host',
    );
    const before = usePlaybackStore.getState();
    const report = vi.fn();
    const play = vi.fn();
    const pause = vi.fn();
    const seek = vi.fn();
    const ended = vi.fn();
    root = document.createElement('div');
    root.className = 'relative h-100';
    document.body.append(root);
    const player = (
      <VideoPlayer
        fill
        allowUnmutedAutoplay
        volume={volume}
        autoplayOnly={autoplayOnly}
        onProviderError={report}
        onLocalPlay={play}
        onLocalPause={pause}
        onLocalSeek={seek}
        onEnded={ended}
      />
    );
    root.innerHTML = renderToString(player);
    expect(instances).toHaveLength(0);
    await act(() => hydrate(player, root));
    await expect.poll(() => instances.length).toBe(1);
    const original = instances[0]!;
    const readState = vi.spyOn(original, 'getPlayerState');
    await act(() =>
      original.configuration.events.onReady({ target: original }),
    );
    await expect.poll(() => original.volume).toBe(volume);
    await act(() => original.configuration.events.onError({ data: 153 }));
    const reload = page.getByRole('button', { name: 'Reload player' });
    await expect.element(reload).toBeVisible();
    if (autoplayOnly) {
      // A failed provider must stop both retry and seek sampling until reload.
      readState.mockClear();
      await new Promise((resolve) => window.setTimeout(resolve, 650));
      expect(readState).not.toHaveBeenCalled();
    }
    const info = page.getByRole('button', {
      name: 'About YouTube playback errors',
    });
    expect(reload.element().getBoundingClientRect().top).toBeGreaterThanOrEqual(
      info.element().getBoundingClientRect().bottom,
    );
    await reload.click();
    await expect.poll(() => instances.length).toBe(2);
    expect(original.destroy).toHaveBeenCalledOnce();
    expect(original.frame.isConnected).toBe(false);
    await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
    expect(report).toHaveBeenLastCalledWith('item', null);
    const replacement = instances[1]!;
    expect(replacement.frame).not.toBe(original.frame);
    expect(replacement.frame.isConnected).toBe(true);
    expect(replacement.videoId).toBe('current-video');
    await act(() =>
      replacement.configuration.events.onReady({ target: replacement }),
    );
    await expect.poll(() => replacement.volume).toBe(volume);
    expect(replacement.position).toBeGreaterThanOrEqual(42);
    expect(replacement.position).toBeLessThan(47);
    expect(replacement.state).toBe(playing ? 1 : 2);
    expect(replacement.muted).toBe(volume === 0);
    expect(usePlaybackStore.getState().currentPlaylistItem).toEqual(
      before.currentPlaylistItem,
    );
    expect(usePlaybackStore.getState().isPlaying).toBe(playing);
    expect(usePlaybackStore.getState().authoritativePlayback).toEqual(
      before.authoritativePlayback,
    );
    expect(play).not.toHaveBeenCalled();
    expect(pause).not.toHaveBeenCalled();
    expect(seek).not.toHaveBeenCalled();
    expect(ended).not.toHaveBeenCalled();
    // Late callbacks from the destroyed instance must not resurrect its error.
    await act(() => original.configuration.events.onError({ data: 101 }));
    await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
    await act(() => replacement.configuration.events.onError({ data: 150 }));
    await expect.element(reload).toBeVisible();
    expect(report).toHaveBeenLastCalledWith('item', '150');
    await reload.click();
    await expect.poll(() => instances.length).toBe(3);
    expect(replacement.destroy).toHaveBeenCalledOnce();
  },
);

it.each([
  { offsetMs: 1500, reset: false, playing: false, shouldSeek: false },
  { offsetMs: 1500, reset: false, playing: true, shouldSeek: false },
  { offsetMs: 2000, reset: false, playing: false, shouldSeek: false },
  { offsetMs: 2000, reset: false, playing: true, shouldSeek: false },
  { offsetMs: 2100, reset: false, playing: false, shouldSeek: true },
  { offsetMs: 2100, reset: false, playing: true, shouldSeek: true },
  { offsetMs: 1500, reset: true, playing: false, shouldSeek: true },
  { offsetMs: 1500, reset: true, playing: true, shouldSeek: true },
])(
  'respects alignment tolerance for refreshed snapshots (offset=$offsetMs, reset=$reset, playing=$playing)',
  async ({ offsetMs, reset, playing, shouldSeek }) => {
    vi.spyOn(Date, 'now').mockReturnValue(1800000000000);
    window.YT = { Player: PlayerDouble };
    const state: PlaybackStateV2 = {
      currentPlaylistItem: {
        id: 'reconnected-item',
        sourceId: 'reconnected-video',
        sourceType: 'youtube',
        title: 'Video',
        publisher: 'Publisher',
        duration: 600,
        thumbnailUrl: '',
        addedAt: '2026-01-01T00:00:00Z',
      },
      isPlaying: playing,
      positionMs: 42000,
      updatedAt: '2026-01-01T00:00:00Z',
      serverTimeMs: Date.now(),
    };
    usePlaybackStore.getState().resetPlaybackState(state, 'server');
    root = document.createElement('div');
    document.body.append(root);
    await act(() => render(<VideoPlayer fill allowUnmutedAutoplay />, root));
    await expect.poll(() => instances.length).toBe(1);
    const original = instances[0]!;
    await act(() =>
      original.configuration.events.onReady({ target: original }),
    );
    const seek = vi.spyOn(original, 'seekTo');
    const load = vi.spyOn(original, 'loadVideoById');
    original.position = (state.positionMs - offsetMs) / 1000;
    await act(() => {
      const fresh = {
        ...state,
        updatedAt: '2026-01-01T00:00:01Z',
        serverTimeMs: Date.now(),
      };
      if (reset)
        usePlaybackStore.getState().resetPlaybackState(fresh, 'server');
      else usePlaybackStore.getState().setPlaybackState(fresh, 'server');
    });
    expect(seek.mock.calls.length > 0).toBe(shouldSeek);
    expect(load).not.toHaveBeenCalled();
    expect(original.destroy).not.toHaveBeenCalled();
    expect(instances).toHaveLength(1);
  },
);
