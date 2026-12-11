import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { api } from '@vibes/api';
import type { PlaybacksData, RoomPlayback } from '../../utils/roomPlayback';

const maxRooms = 60;
const concurrency = 4;
const cacheMs = 30_000;
const maxCacheEntries = 100;
const maxCacheAgeMs = 5 * 60_000;
const cache = new Map<string, RoomPlayback>();

function pruneCache(now: number) {
  for (const [key, entry] of cache) {
    if (now - entry.receivedAt > maxCacheAgeMs) {
      cache.delete(key);
    }
  }
  while (cache.size > maxCacheEntries) {
    const oldest = cache.keys().next().value;
    if (!oldest) break;
    cache.delete(oldest);
  }
}

// Reads what each room is playing without joining it. Private or missing rooms
// are left out; callers fall back to the room-type artwork.
export async function clientLoader({
  request,
}: ClientLoaderFunctionArgs): Promise<PlaybacksData> {
  const search = new URL(request.url).searchParams;
  const fresh = search.get('fresh') === '1';
  const ids = [
    ...new Set((search.get('ids') ?? '').split(',').filter(Boolean)),
  ].slice(0, maxRooms);
  const playbacks: Record<string, RoomPlayback> = Object.create(null);
  const now = Date.now();
  pruneCache(now);
  const pending = ids.filter((id) => {
    const cached = cache.get(id);
    if (!fresh && cached && now - cached.receivedAt < cacheMs) {
      playbacks[id] = cached;
      return false;
    }
    return true;
  });

  const worker = async () => {
    for (let id = pending.shift(); id; id = pending.shift()) {
      if (request.signal.aborted) return;
      const [error, playback] = await api.v2.get(
        '/rooms/{id}/states',
        { id },
        { retry: 0, signal: request.signal },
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

  return { playbacks };
}
