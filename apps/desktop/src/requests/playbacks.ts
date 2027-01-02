import { api } from '@vibes/api';
import type { RoomPlayback } from '../utils/roomPlayback';

// Quick Look reads a single playback anchor without joining the room.
export async function readPreview(
  id: string,
  signal: AbortSignal,
): Promise<RoomPlayback | null> {
  const [error, playback] = await api.v2.get(
    '/rooms/{id}/states',
    { id },
    { signal, retry: 0 },
  );
  if (error || !playback) return null;
  return { playback, receivedAt: Date.now() };
}
