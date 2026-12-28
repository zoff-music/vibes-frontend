import type { PlaybackStateV2 } from '@vibes/models';
import { getClientReferenceTimeMs } from '@vibes/shared';

export function getObservedPosition(playback: PlaybackStateV2 | null) {
  if (!playback) return 0;

  if (!playback.isPlaying) return playback.positionMs;

  const referenceTimeMs = getClientReferenceTimeMs(playback.serverTimeMs);
  const elapsed = Math.max(Date.now() - referenceTimeMs, 0);
  const duration = (playback.currentPlaylistItem?.duration ?? 0) * 1_000;

  return Math.min(playback.positionMs + elapsed, duration || Number.MAX_VALUE);
}
