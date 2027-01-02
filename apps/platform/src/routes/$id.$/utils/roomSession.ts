import { redirect } from '@kasperrt/smolter/preact';
import type { readRoomSession } from '@vibes/api';
import type { RoomSessionData } from '@vibes/models';
import { createRoomPageUrl } from '@vibes/ui/shared';

export function roomSessionResponse(
  url: string,
  roomId: string,
  result: Awaited<ReturnType<typeof readRoomSession>>,
): RoomSessionData | Response {
  if (result.status === 'failed') throw result.response;
  if (result.status === 'resolved') {
    const canonicalUrl = new URL(url);
    canonicalUrl.pathname = `/${encodeURIComponent(result.id)}`;
    return redirect(canonicalUrl.toString());
  }
  if (result.status === 'missing') {
    const createUrl = new URL('/rooms/create', url);
    createUrl.searchParams.set('name', roomId);
    if (new URL(url).searchParams.get('type') === 'watch') {
      createUrl.searchParams.set('type', 'watch');
    }
    return redirect(createUrl.toString());
  }
  return { ...result.session, pageUrl: createRoomPageUrl(url, roomId) };
}
