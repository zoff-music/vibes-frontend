import { api, getProviders } from '@vibes/api';
import { roomProviders, type SettingsRoom } from '../utils/settingsRoom';

export async function readSettingsRoom(
  roomId: string | null,
  signal: AbortSignal,
): Promise<SettingsRoom> {
  if (!roomId) return { room: null, providers: [] };

  const options = { signal };
  const [[roomErr, room], [, providers]] = await Promise.all([
    api.v2.get('/rooms/{id}', { id: roomId }, options),
    getProviders(options),
  ]);
  if (roomErr || !room) return { room: null, providers: [] };
  return { room, providers: roomProviders(room, providers) };
}
