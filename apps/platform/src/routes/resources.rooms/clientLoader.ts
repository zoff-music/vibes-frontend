import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { api } from '@vibes/api';
import { readRecentRooms } from '../../utils/recentRooms';
import {
  type RoomDiscoveryData,
  selectRoomDiscoveryTab,
} from '../../utils/roomDiscovery';

export async function clientLoader({
  request,
  params,
}: ClientLoaderFunctionArgs): Promise<RoomDiscoveryData> {
  const search = new URL(request.url).searchParams;
  const selected = search.get('tab');
  const roomType =
    params.experience === 'watch' || search.get('type') === 'WATCH'
      ? 'WATCH'
      : 'MUSIC';
  const cookie = document.cookie;
  const history = [
    ...readRecentRooms(cookie, 'MUSIC').map((room) => ({
      ...room,
      roomType: 'MUSIC' as const,
    })),
    ...readRecentRooms(cookie, 'WATCH').map((room) => ({
      ...room,
      roomType: 'WATCH' as const,
    })),
  ];
  const options = { retry: 0, signal: request.signal };
  const publicRequest =
    selected !== 'recent'
      ? api.v3
          .get(
            '/rooms/public',
            { $search: { live: false, from: 0, to: 5 } },
            options,
          )
          .then(([error, result]) =>
            error
              ? null
              : result.rooms.filter((room) => room.playlistItemCount > 0),
          )
      : Promise.resolve(null);
  const recentRequest =
    selected !== 'public' && history.length
      ? api.v3
          .get(
            '/rooms',
            {
              $search: {
                ids: history.map((room) => room.id).join(','),
                from: 0,
                to: 5,
              },
            },
            options,
          )
          .then(([error, result]) => (error ? null : result.rooms))
      : Promise.resolve([]);
  const [publicRooms, recentRooms] = await Promise.all([
    publicRequest,
    recentRequest,
  ]);
  const tab =
    selected === 'public' || selected === 'recent'
      ? selected
      : selectRoomDiscoveryTab(
          cookie,
          history.length > 0,
          Boolean(publicRooms?.length),
          roomType,
        );
  return { tab, history, publicRooms, recentRooms };
}
