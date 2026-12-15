import type { ClientLoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { api } from '@vibes/api';

export async function clientLoader({ request }: ClientLoaderFunctionArgs) {
  const [error, stats] = await api.v2.get(
    '/stats',
    { $search: {} },
    {
      retry: 0,
      signal: request.signal,
      cacheRequest: true,
      cacheTimeToLive: 10_000,
    },
  );

  return { stats: error ? null : stats };
}
