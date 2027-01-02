import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { apiV3, getRoomSummaries } from '@vibes/api';
import {
  roomLibraryPage,
  roomPageOffset,
  savedRooms,
  useRoomLibraryStore,
} from '@vibes/shared/room-library';

export async function clientLoader({ request }: ClientLoaderFunctionArgs) {
  const search = new URL(request.url).searchParams;
  const tab = search.get('tab');
  const type = search.get('type');
  const roomType = type === 'MUSIC' || type === 'WATCH' ? type : undefined;
  const query = search.get('q') ?? '';
  if (tab !== 'recent' && tab !== 'favourites' && tab !== 'mine') {
    return {
      tab,
      roomType,
      query,
      from: 0,
      entries: [],
      rooms: [],
      failed: true,
    };
  }
  const page = roomLibraryPage(
    { entries: savedRooms(useRoomLibraryStore.getState().rooms) },
    {
      tab,
      roomType,
      from: roomPageOffset(search.get('from')),
      preview: search.get('preview') === '1',
      query,
    },
  );
  const details = await getRoomSummaries(apiV3, page.entries, request.signal);
  return {
    tab,
    roomType,
    query,
    from: page.from,
    entries: page.entries,
    ...details,
  };
}
