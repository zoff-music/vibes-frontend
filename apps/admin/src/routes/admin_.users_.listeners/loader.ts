import { type LoaderFunctionArgs, redirect } from '@kasperrt/smolter/preact';
import { getHttpError } from '@vibes/api';
import type { AdminListenerPage } from '@vibes/models';
import { getServerApi } from '../../http.server';
import { listenerPageSize, listenerPageUrl } from './utils/page';

export interface AdminListenersLoaderData {
  listeners: AdminListenerPage;
}

export async function loader({
  request,
}: LoaderFunctionArgs): Promise<AdminListenersLoaderData | Response> {
  const from = Number(new URL(request.url).searchParams.get('from') ?? 0);
  const to = from + listenerPageSize - 1;
  if (!Number.isSafeInteger(from) || from < 0 || !Number.isSafeInteger(to)) {
    throw new Response('Invalid listener range', { status: 400 });
  }
  const serverApi = getServerApi(request);
  const cookieHeader = request.headers.get('cookie');
  const headers = cookieHeader ? { Cookie: cookieHeader } : undefined;
  const [error, listeners] = await serverApi.get(
    '/admin/listeners',
    { $search: { from, to } },
    {
      signal: request.signal,
      headers,
    },
  );

  if (error || !listeners) {
    const status = error ? getHttpError(error)?.response.status : null;

    if (status === 401 || status === 403) {
      return redirect('/admin/login');
    }

    throw new Response('Active listeners temporarily unavailable', {
      status: 503,
      statusText: 'Active listeners temporarily unavailable',
    });
  }

  if (from > 0 && from >= listeners.total) {
    const lastPage = Math.max(
      0,
      Math.ceil(listeners.total / listenerPageSize) - 1,
    );
    return redirect(listenerPageUrl(lastPage * listenerPageSize));
  }
  return { listeners };
}
