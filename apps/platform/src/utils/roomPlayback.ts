import type { PlaybackStateV2 } from '@vibes/models';

export interface RoomPlayback {
  playback: PlaybackStateV2;
  /** Client clock when the state was read, for extrapolating position. */
  receivedAt: number;
}

export interface PlaybacksData {
  playbacks: Record<string, RoomPlayback>;
}

export function roomPlaybacksUrl(ids: readonly string[], fresh = false) {
  const params = new URLSearchParams({ ids: ids.join(',') });
  if (fresh) params.set('fresh', '1');

  return `/resources/playbacks?${params}`;
}

/** The room's position now, extrapolated from when its state was read. */
export function playbackPositionMs({ playback, receivedAt }: RoomPlayback) {
  if (!playback.isPlaying) return playback.positionMs;
  const durationMs = (playback.currentPlaylistItem?.duration ?? 0) * 1000;
  const position = playback.positionMs + Date.now() - receivedAt;

  return durationMs > 0 ? Math.min(position, durationMs) : position;
}
