import type { LoaderFunctionArgs } from '@kasperrt/smolter/preact';

import { getThemeFromCookies } from '@vibes/serve/theme';
import { getServerApi } from '../http.server';

export async function loader({ request }: LoaderFunctionArgs) {
  const profileResult = new URL(request.url).pathname.endsWith(
    '/settings/device',
  )
    ? await getServerApi(request).get('/sessions', null, {
        headers: { Cookie: request.headers.get('cookie') ?? '' },
        signal: request.signal,
        retry: 0,
      })
    : null;
  return {
    profile: profileResult?.[1] ?? null,
    debug: process.env.VITE_DEBUG === 'true',
    theme: getThemeFromCookies(request.headers.get('cookie')),
  };
}
