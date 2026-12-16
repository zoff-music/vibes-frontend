import { type LoaderFunctionArgs, redirect } from '@kasperrt/smolter/preact';
import { getHttpError } from '@vibes/api';
import type { ModerationLog } from '@vibes/models';
import { getServerApi } from '../../http.server';
import { logPageSize, logPageUrl } from './utils/page';

export interface AdminLogsLoaderData {
  moderationLog: ModerationLog;
}

export async function loader({
  request,
}: LoaderFunctionArgs): Promise<AdminLogsLoaderData | Response> {
  const from = Number(new URL(request.url).searchParams.get('from') ?? 0);
  const to = from + logPageSize - 1;
  if (!Number.isSafeInteger(from) || from < 0 || !Number.isSafeInteger(to)) {
    throw new Response('Invalid log range', { status: 400 });
  }
  const serverApi = getServerApi(request);
  const cookieHeader = request.headers.get('cookie');
  const headers = cookieHeader ? { Cookie: cookieHeader } : undefined;
  const [error, moderationLog] = await serverApi.get(
    '/admin/restrictions',
    { $search: { from, to } },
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

  if (from > 0 && from >= moderationLog.total) {
    const lastPage = Math.max(
      0,
      Math.ceil(moderationLog.total / logPageSize) - 1,
    );
    return redirect(logPageUrl(lastPage * logPageSize));
  }
  return { moderationLog };
}
