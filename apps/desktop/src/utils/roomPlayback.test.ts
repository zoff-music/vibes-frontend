import { expect, it } from 'vitest';
import { playbackPositionMs, type RoomPlayback } from './roomPlayback';

const paused: RoomPlayback = {
  receivedAt: 1,
  playback: {
    currentPlaylistItem: null,
    isPlaying: false,
    positionMs: 0,
    updatedAt: '2026-12-11T00:00:00Z',
    serverTimeMs: 1,
  },
};

it('keeps paused previews at their saved position', () => {
  expect(playbackPositionMs(paused)).toBe(0);
});

it('extrapolates a live preview from the time it arrived', () => {
  const receivedAt = Date.now() - 1000;
  expect(
    playbackPositionMs({
      receivedAt,
      playback: { ...paused.playback, isPlaying: true, positionMs: 500 },
    }),
  ).toBeGreaterThanOrEqual(1500);
});
