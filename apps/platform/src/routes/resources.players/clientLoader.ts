import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { api, readRoomSession } from '@vibes/api';
import { createRoomPageUrl } from '@vibes/ui/shared';

// A minimized player refreshes only its own session.
export async function clientLoader({ request }: ClientLoaderFunctionArgs) {
  const roomId = new URL(request.url).searchParams.get('room');
  if (!roomId) throw new Response('Room required', { status: 400 });
  const result = await readRoomSession(api, roomId, {
    signal: request.signal,
    fullQueue: true,
  });
  if (result.status === 'failed') throw result.response;
  if (result.status !== 'ready')
    throw new Response('Room no longer available', { status: 404 });
  return { ...result.session, pageUrl: createRoomPageUrl(request.url, roomId) };
}
