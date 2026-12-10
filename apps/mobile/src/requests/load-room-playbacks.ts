import type { PlaybackStateV2 } from '@vibes/models';
import { mobileApi } from '@/lib/api';

export interface RoomPlaybackEntry {
  playback: PlaybackStateV2;
  receivedAt: number;
}

const maxRooms = 24;
const concurrency = 4;
const cacheMs = 30_000;
const maxCacheEntries = 60;
const cache = new Map<string, RoomPlaybackEntry>();

function pruneCache(now: number) {
  for (const [key, entry] of cache) {
    if (now - entry.receivedAt > 5 * 60_000) {
      cache.delete(key);
    }
  }
  while (cache.size > maxCacheEntries) {
    const oldest = cache.keys().next().value;
    if (!oldest) break;
    cache.delete(oldest);
  }
}

export async function loadRoomPlaybacks(
  ids: readonly string[],
  signal?: AbortSignal,
  fresh = false,
): Promise<Record<string, RoomPlaybackEntry>> {
  const uniqueIds = [...new Set(ids.filter(Boolean))].slice(0, maxRooms);
  const playbacks: Record<string, RoomPlaybackEntry> = {};
  const now = Date.now();
  pruneCache(now);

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
      const [error, playback] = await mobileApi.v2.get(
        '/rooms/{id}/states',
        { id },
        { retry: 0, ...(signal && { signal }) },
      );
      if (error || !playback) continue;
      const entry = { playback, receivedAt: Date.now() };
      cache.delete(id);
      cache.set(id, entry);
      playbacks[id] = entry;
    }
  };

  await Promise.all(Array.from({ length: concurrency }, worker));
  pruneCache(Date.now());

  return playbacks;
}
