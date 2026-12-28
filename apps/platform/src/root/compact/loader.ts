import type { LoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { parseColorScheme } from '@vibes/shared';
import { getThemeFromCookies } from '@vibes/shared/theme-cookie';
import { getServerApi } from '../../http.server';
import { isEmbedPath, isRemoteDeviceSettings } from '../../utils/platformPaths';

interface RootContext {
  cspNonce?: string;
}

// Neither surface participates in the local player session. A direct link
// to controller settings is the only page that needs the browser profile.
export async function loader({ request, context }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const embed = isEmbedPath(url.pathname);
  const cookie = request.headers.get('cookie');
  const profile = isRemoteDeviceSettings(url.pathname)
    ? await getServerApi(request).get('/sessions', null, {
        headers: { Cookie: cookie ?? '' },
        signal: request.signal,
        retry: 0,
      })
    : null;
  return {
    cspNonce: (context as RootContext | undefined)?.cspNonce,
    debug: process.env.VITE_DEBUG === 'true',
    theme: embed
      ? parseColorScheme(url.searchParams.get('theme'))
      : getThemeFromCookies(cookie),
    profile: profile?.[1] ?? null,
  };
}
