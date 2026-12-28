import type { PlaylistItem } from '@vibes/models';
import { tvApi } from '@/lib/api';

interface CachedItem {
  item: PlaylistItem | null;
  receivedAt: number;
}

const pageSize = 12;
const concurrency = 4;
const cacheMs = 30_000;
const cache = new Map<string, CachedItem>();

export async function loadRoomPlaybacks(
  ids: readonly string[],
  signal: AbortSignal,
): Promise<Map<string, PlaylistItem | null>> {
  const playbacks = new Map<string, PlaylistItem | null>();
  const now = Date.now();
  const pending = [...new Set(ids)].slice(0, pageSize).filter((id) => {
    const cached = cache.get(id);
    if (cached && now - cached.receivedAt < cacheMs) {
      playbacks.set(id, cached.item);
      return false;
    }
    return Boolean(id);
  });

  const worker = async () => {
    for (let id = pending.shift(); id; id = pending.shift()) {
      if (signal.aborted) return;
      const [error, playback] = await tvApi.v2.get(
        '/rooms/{id}/states',
        { id },
        { retry: 0, signal },
      );
      if (signal.aborted || error || !playback) continue;
      const item = playback.currentPlaylistItem;
      playbacks.set(id, item);
      // Retain at most two pages for Back and Next on a long-lived TV.
      cache.delete(id);
      cache.set(id, { item, receivedAt: Date.now() });
      if (cache.size > pageSize * 2) {
        const oldest = cache.keys().next().value;
        if (oldest !== undefined) cache.delete(oldest);
      }
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(concurrency, pending.length) }, worker),
  );
  return playbacks;
}
