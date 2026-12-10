import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import type { PlaybackStateV2 } from '@vibes/models';
import { tizenApi } from '@/tizen/api';

export interface TizenRoomPlaybackEntry {
  playback: PlaybackStateV2;
  receivedAt: number;
}

export interface TizenPlaybacksData {
  playbacks: Record<string, TizenRoomPlaybackEntry>;
}

const maxRooms = 18;
const concurrency = 4;
const cacheMs = 30_000;
const cache = new Map<string, TizenRoomPlaybackEntry>();

export async function clientLoader({
  request,
}: ClientLoaderFunctionArgs): Promise<TizenPlaybacksData> {
  const params = new URL(request.url).searchParams;
  const fresh = params.get('fresh') === '1';
  const ids = [
    ...new Set((params.get('ids') ?? '').split(',').filter(Boolean)),
  ].slice(0, maxRooms);
  const playbacks: Record<string, TizenRoomPlaybackEntry> = {};
  const now = Date.now();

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
      const [error, playback] = await tizenApi.v2.get(
        '/rooms/{id}/states',
        { id },
        { retry: 0, signal: request.signal },
      );
      if (error || !playback) continue;
      const entry = { playback, receivedAt: Date.now() };
      cache.set(id, entry);
      playbacks[id] = entry;
    }
  };

  await Promise.all(Array.from({ length: concurrency }, worker));

  return { playbacks };
}
