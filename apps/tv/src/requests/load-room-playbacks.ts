import type { PlaybackStateV2 } from '@vibes/models';
import { tvApi } from '@/lib/api';

export interface TvRoomPlaybackEntry {
  playback: PlaybackStateV2;
  receivedAt: number;
}

const maxRooms = 18;
const concurrency = 4;
const cacheMs = 30_000;
const cache = new Map<string, TvRoomPlaybackEntry>();

export async function loadRoomPlaybacks(
  ids: readonly string[],
  signal?: AbortSignal,
  fresh = false,
): Promise<Record<string, TvRoomPlaybackEntry>> {
  const uniqueIds = [...new Set(ids.filter(Boolean))].slice(0, maxRooms);
  const playbacks: Record<string, TvRoomPlaybackEntry> = {};
  const now = Date.now();

  const pending = uniqueIds.filter((id) => {
    const cached = cache.get(id);
    if (!fresh && cached && now - cached.receivedAt < cacheMs) {
      playbacks[id] = cached;
      return false;
    }
    return true;
  });

  const worker = async () => {
    for (let id = pending.shift(); id; id = pending.shift()) {
      if (signal?.aborted) return;
      const [error, playback] = await tvApi.v2.get(
        '/rooms/{id}/states',
        { id },
        { retry: 0, ...(signal && { signal }) },
      );
      if (error || !playback) continue;
      const entry = { playback, receivedAt: Date.now() };
      cache.set(id, entry);
      playbacks[id] = entry;
    }
  };

  await Promise.all(Array.from({ length: concurrency }, worker));

  return playbacks;
}
