import { type LoaderFunctionArgs, redirect } from '@kasperrt/smolter/preact';
import { getHttpError } from '@vibes/api';
import type { AdminChangelogReactionResult } from '@vibes/models';
import { getServerApi } from '../../http.server';
import { reactionPageSize, reactionPageUrl } from './utils/page';

export interface AdminReactionsLoaderData {
  result: AdminChangelogReactionResult;
  platform: '' | 'desktop' | 'mobile';
  q: string;
}

export async function loader({
  request,
}: LoaderFunctionArgs): Promise<AdminReactionsLoaderData | Response> {
  const params = new URL(request.url).searchParams;
  const platform = params.get('platform') ?? '';
  const q = (params.get('q') ?? '').trim();
  const from = Number(params.get('from') ?? 0);
  const to = from + reactionPageSize - 1;
  if (
    (platform !== '' && platform !== 'desktop' && platform !== 'mobile') ||
    new TextEncoder().encode(q).length > 32 ||
    !Number.isSafeInteger(from) ||
    from < 0 ||
    !Number.isSafeInteger(to)
  ) {
    throw new Response('Invalid reaction filters', { status: 400 });
  }

  const cookie = request.headers.get('cookie');
  const [error, result] = await getServerApi(request).get(
    '/admin/changelogs/reactions',
    { $search: { ...(platform && { platform }), ...(q && { q }), from, to } },
    { signal: request.signal, ...(cookie && { headers: { Cookie: cookie } }) },
  );
  if (error || !result) {
    const status = error && getHttpError(error)?.response.status;
    if (status === 401 || status === 403) return redirect('/admin/login');
    throw new Response('Admin reactions temporarily unavailable', {
      status: 503,
    });
  }
  if (from > 0 && from >= result.total) {
    const lastPage = Math.max(
      0,
      Math.ceil(result.total / reactionPageSize) - 1,
    );
    return redirect(reactionPageUrl(platform, q, lastPage * reactionPageSize));
  }
  return { result, platform, q };
}
