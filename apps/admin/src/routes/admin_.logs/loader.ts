import { type LoaderFunctionArgs, redirect } from '@kasperrt/smolter/preact';
import { getHttpError } from '@vibes/api';
import type { ModerationLog } from '@vibes/models';
import { getServerApi } from '../../http.server';

export interface AdminLogsLoaderData {
  moderationLog: ModerationLog;
}

export async function loader({
  request,
}: LoaderFunctionArgs): Promise<AdminLogsLoaderData | Response> {
  const serverApi = getServerApi(request);
  const cookieHeader = request.headers.get('cookie');
  const headers = cookieHeader ? { Cookie: cookieHeader } : undefined;
  const [error, moderationLog] = await serverApi.get(
    '/admin/restrictions',
    null,
    {
      signal: request.signal,
      headers,
    },
  );

  if (error || !moderationLog) {
    const status = error ? getHttpError(error)?.response.status : null;

    if (status === 401 || status === 403) {
      return redirect('/admin/login');
    }

    throw new Response('Admin logs temporarily unavailable', {
      status: 503,
      statusText: 'Admin logs temporarily unavailable',
    });
  }

  return { moderationLog };
}
