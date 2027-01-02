import {
  type ClientLoaderFunctionArgs,
  redirect,
} from '@kasperrt/smolter/preact';
import { api, readRoomSession } from '@vibes/api';
import type { RoomSessionData } from '@vibes/models';
import { loadWebRoomView } from '../../utils/warmRoomEntry';
import { redirectRetiredGuide } from './utils/retiredGuides';
import {
  getRetainedRoomData,
  loadRoomPanel,
  roomPanel,
} from './utils/roomPanel';
import { roomSessionResponse } from './utils/roomSession';

export async function clientLoader({
  request,
  params,
  reason,
}: ClientLoaderFunctionArgs): Promise<RoomSessionData | Response> {
  const roomId = params.id;
  redirectRetiredGuide(request, roomId);

  if (!roomId) {
    return redirect('/rooms/create');
  }

  // Validate before starting requests. Fetch the session and its code together
  // so cold entry only waits for the slower of the two.
  const panel = roomPanel(params['*']);
  const view = Promise.all([loadWebRoomView(), loadRoomPanel(panel)]);
  const retained = getRetainedRoomData(roomId);

  if (retained && (reason === 'navigation' || reason === 'prefetch')) {
    await view;
    return retained;
  }

  const [result] = await Promise.all([
    readRoomSession(api, roomId, {
      signal: request.signal,
      fullQueue: reason === 'revalidation' || reason === 'action',
    }),
    view,
  ]);
  return roomSessionResponse(request.url, roomId, result);
}
