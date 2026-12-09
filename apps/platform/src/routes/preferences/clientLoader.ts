import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { api, getProviders } from '@vibes/api';
import {
  type PreferencesLoaderData,
  roomProviders,
  settingsRoomId,
} from './utils/settingsRoom';

export async function clientLoader({
  request,
}: ClientLoaderFunctionArgs): Promise<PreferencesLoaderData> {
  const roomId = settingsRoomId(request.url);
  if (!roomId) return { room: null, providers: [] };

  const options = { signal: request.signal };
  const [[roomErr, room], [, providers]] = await Promise.all([
    api.v2.get('/rooms/{id}', { id: roomId }, options),
    getProviders(options),
  ]);
  if (roomErr || !room) return { room: null, providers: [] };
  return { room, providers: roomProviders(room, providers) };
}
