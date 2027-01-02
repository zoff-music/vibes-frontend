import { type LoaderFunctionArgs, redirect } from '@kasperrt/smolter/preact';
import { readRoomSession } from '@vibes/api';
import type { RoomSessionData } from '@vibes/models';
import { getServerApi } from '../../http.server';
import { redirectRetiredGuide } from './utils/retiredGuides';
import { roomPanel } from './utils/roomPanel';
import { roomSessionResponse } from './utils/roomSession';

export async function loader({
  request,
  params,
}: LoaderFunctionArgs): Promise<RoomSessionData | Response> {
  const roomId = params.id;
  redirectRetiredGuide(request, roomId);
  roomPanel(params['*']);

  if (!roomId) {
    return redirect('/rooms/create');
  }

  const serverApi = getServerApi(request);
  const cookieHeader = request.headers.get('cookie') ?? undefined;
  const requestHeaders = cookieHeader ? { Cookie: cookieHeader } : undefined;
  const options = { headers: requestHeaders, signal: request.signal };
  const result = await readRoomSession(serverApi, roomId, options);
  return roomSessionResponse(request.url, roomId, result);
}
