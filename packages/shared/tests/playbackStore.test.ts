import assert from 'node:assert/strict';
import type { PlaylistItem } from '@vibes/models';
import { afterEach, test, vi } from 'vitest';
import { usePlaybackStore } from '../src/stores/playbackStore.ts';
import { synchronizeServerClock } from '../src/utils/serverClock.ts';

afterEach(() => {
  usePlaybackStore.getState().clearPlaybackState();
  usePlaybackStore.setState({ positionUpdates: 'continuous' });
  vi.useRealTimers();
});

test('leaving a room forgets its item and local pause', () => {
  const item = { id: 'room-a-item' } as PlaylistItem;
  const store = usePlaybackStore.getState();
  store.setPlaybackState(
    {
      currentPlaylistItem: item,
      isPlaying: true,
      positionMs: 42_000,
      updatedAt: new Date().toISOString(),
      serverTimeMs: Date.now(),
    },
    'server',
  );
  store.setLocalPlayingState(false, 'server');
  const resetVersion = usePlaybackStore.getState().resetVersion;

  usePlaybackStore.getState().clearPlaybackState();

  const cleared = usePlaybackStore.getState();
  assert.equal(cleared.currentPlaylistItem, null);
  assert.equal(cleared.authoritativePlayback.currentPlaylistItem, null);
  assert.equal(cleared.isPlaying, false);
  assert.equal(cleared.localIsPlaying, null);
  assert.equal(cleared.roomMode, null);
  assert.equal(cleared.autoUpdateInterval, null);
  assert.equal(cleared.resetVersion, resetVersion + 1);
});

test('desktop reads the live server clock without ticking every subscriber', () => {
  vi.useFakeTimers();
  // Clock calibration outlives the room. Give this client a known offset.
  const serverTimeMs = Date.now() - 1_000;
  synchronizeServerClock(serverTimeMs);
  usePlaybackStore.setState({ positionUpdates: 'host-only' });
  const store = usePlaybackStore.getState();
  const playback = {
    currentPlaylistItem: { id: 'track', duration: 120 } as PlaylistItem,
    isPlaying: true,
    positionMs: 42_000,
    updatedAt: new Date(serverTimeMs).toISOString(),
    serverTimeMs,
  };
  store.setPlaybackState(playback, 'server');
  assert.equal(usePlaybackStore.getState().autoUpdateInterval, null);
  const tick = vi.fn();
  const unsubscribe = usePlaybackStore.subscribe(tick);
  vi.advanceTimersByTime(15_000);
  assert.equal(store.getActualPositionMs(), 57_000);
  assert.equal(tick.mock.calls.length, 0);
  unsubscribe();
  store.setLocalPlayingState(false, 'server');
  vi.advanceTimersByTime(2_000);
  assert.equal(store.getActualPositionMs(), 57_000);
  assert.equal(store.getAuthoritativePositionMs(), 59_000);
  store.applyRemotePlayback(true, 119_000, 'server');
  vi.advanceTimersByTime(3_000);
  assert.equal(store.getActualPositionMs(), 120_000);

  // A mode change can arrive without a new track or timestamp.
  store.setPlaybackState(playback, 'host');
  assert.ok(usePlaybackStore.getState().autoUpdateInterval);
  store.setPlaybackState(playback, 'server');
  assert.equal(usePlaybackStore.getState().autoUpdateInterval, null);
});
