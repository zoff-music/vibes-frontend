import { type LoaderFunctionArgs, redirect } from '@kasperrt/smolter/preact';
import { getHttpError } from '@vibes/api';
import type {
  AdminListenerUsage,
  AdminMessageUsage,
  AdminSearchUsage,
  StatsV2,
} from '@vibes/models';
import { getServerApi } from '../../http.server';

export interface AdminOverviewLoaderData {
  listenerUsage: AdminListenerUsage;
  messageUsage: AdminMessageUsage;
  searchUsage: AdminSearchUsage;
  musicStats: StatsV2;
  watchStats: StatsV2;
}

export async function loader({
  request,
}: LoaderFunctionArgs): Promise<AdminOverviewLoaderData | Response> {
  const serverApi = getServerApi(request);
  const cookieHeader = request.headers.get('cookie');
  const headers = cookieHeader ? { Cookie: cookieHeader } : undefined;
  const [
    searchResult,
    listenerResult,
    musicResult,
    watchResult,
    messageResult,
  ] = await Promise.all([
    serverApi.get('/admin/searches/usage', null, {
      signal: request.signal,
      headers,
    }),
    serverApi.get('/admin/listeners/usage', null, {
      signal: request.signal,
      headers,
    }),
    serverApi.v2.get(
      '/stats',
      { $search: { roomType: 'MUSIC' } },
      { signal: request.signal },
    ),
    serverApi.v2.get(
      '/stats',
      { $search: { roomType: 'WATCH' } },
      { signal: request.signal },
    ),
    serverApi.get(
      '/admin/messages/usage',
      { $search: {} },
      { signal: request.signal, headers },
    ),
  ]);
  const [messageError, messageUsage] = messageResult;
  const [searchError, searchUsage] = searchResult;
  const [listenerError, listenerUsage] = listenerResult;
  const [musicError, musicStats] = musicResult;
  const [watchError, watchStats] = watchResult;

  if (
    messageError ||
    !messageUsage ||
    searchError ||
    listenerError ||
    musicError ||
    watchError ||
    !searchUsage ||
    !listenerUsage ||
    !musicStats ||
    !watchStats
  ) {
    if (
      isAuthorizationError(messageError) ||
      isAuthorizationError(searchError) ||
      isAuthorizationError(listenerError)
    ) {
      return redirect('/admin/login');
    }

    throw new Response('Admin overview temporarily unavailable', {
      status: 503,
      statusText: 'Admin overview temporarily unavailable',
    });
  }

  return {
    messageUsage,
    listenerUsage,
    searchUsage,
    musicStats,
    watchStats,
  };
}

function isAuthorizationError(error: Error | null) {
  const status = error ? getHttpError(error)?.response.status : null;

  return status === 401 || status === 403;
}
