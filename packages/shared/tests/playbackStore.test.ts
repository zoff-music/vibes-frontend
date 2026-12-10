import assert from 'node:assert/strict';
import type { PlaylistItem } from '@vibes/models';
import { afterEach, test } from 'vitest';
import { usePlaybackStore } from '../src/stores/playbackStore.ts';

afterEach(() => {
  usePlaybackStore.getState().clearPlaybackState();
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
