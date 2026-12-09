import type { LoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { getServerApiV3 } from '../../http.server';
import {
  loadError,
  publicRoomSearch,
  readLibrarySearch,
} from '../../utils/librarySearch';

export async function loader({ request }: LoaderFunctionArgs) {
  const search = readLibrarySearch(request.url);
  if (search.tab !== 'discover') return { rooms: [], error: null };

  const [error, result] = await getServerApiV3(request).get(
    '/rooms/public',
    { $search: publicRoomSearch(search) },
    { retry: 0, signal: request.signal },
  );

  return { rooms: result?.rooms ?? [], error: error ? loadError : null };
}
