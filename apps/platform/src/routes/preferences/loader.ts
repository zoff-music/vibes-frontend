import { type LoaderFunctionArgs, redirect } from '@kasperrt/smolter/preact';
import { createProvidersRequest } from '@vibes/api';
import { getServerApi } from '../../http.server';
import {
  type PreferencesLoaderData,
  roomProviders,
  settingsRoomId,
} from './utils/settingsRoom';

// Settings as a page is the desktop app's; the web keeps its settings dialog.
export async function loader({
  request,
}: LoaderFunctionArgs): Promise<PreferencesLoaderData> {
  const desktop =
    process.env.ZOFF_DESKTOP === 'true' ||
    /ZoffDesktop/.test(request.headers.get('user-agent') ?? '');
  if (!desktop) throw redirect('/settings/device');

  const roomId = settingsRoomId(request.url);
  if (!roomId) return { room: null, providers: [] };

  const serverApi = getServerApi(request);
  const cookie = request.headers.get('cookie') ?? undefined;
  const [[roomErr, room], [, providers]] = await Promise.all([
    serverApi.v2.get(
      '/rooms/{id}',
      { id: roomId },
      {
        ...(cookie && { headers: { Cookie: cookie } }),
        signal: request.signal,
      },
    ),
    createProvidersRequest(serverApi)({ signal: request.signal }),
  ]);
  if (roomErr || !room) return { room: null, providers: [] };
  return { room, providers: roomProviders(room, providers) };
}
