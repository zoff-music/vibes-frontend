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

// A response may arrive after the library has scrolled to another window.
// Retain only overlapping rows and keep unchanged cards referentially stable.
export function visibleRoomPlaybacks(
  ids: readonly string[],
  incoming: PlaybacksData['playbacks'] | undefined,
  previous: Map<string, RoomPlayback>,
) {
  const next = new Map<string, RoomPlayback>();
  let changed = false;
  for (const id of ids) {
    const prev = previous.get(id);
    const entry = incoming && Object.hasOwn(incoming, id) ? incoming[id] : prev;
    if (!entry) continue;
    if (
      prev &&
      prev.playback.currentPlaylistItem?.id ===
        entry.playback.currentPlaylistItem?.id &&
      prev.playback.isPlaying === entry.playback.isPlaying
    ) {
      next.set(id, prev);
    } else {
      next.set(id, entry);
      changed = true;
    }
  }
  return changed || previous.size !== next.size ? next : previous;
}

/** The room's position now, extrapolated from when its state was read. */
export function playbackPositionMs({ playback, receivedAt }: RoomPlayback) {
  if (!playback.isPlaying) return playback.positionMs;
  const durationMs = (playback.currentPlaylistItem?.duration ?? 0) * 1000;
  const position = playback.positionMs + Date.now() - receivedAt;

  return durationMs > 0 ? Math.min(position, durationMs) : position;
}
