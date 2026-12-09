import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { api } from '@vibes/api';
import {
  loadError,
  publicRoomSearch,
  readLibrarySearch,
} from '../../utils/librarySearch';

export async function clientLoader({ request }: ClientLoaderFunctionArgs) {
  const search = readLibrarySearch(request.url);
  if (search.tab !== 'discover') return { rooms: [], error: null };

  const [error, result] = await api.v3.get(
    '/rooms/public',
    { $search: publicRoomSearch(search) },
    { retry: 0, signal: request.signal },
  );

  return { rooms: result?.rooms ?? [], error: error ? loadError : null };
}
