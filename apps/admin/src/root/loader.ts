import type { LoaderFunctionArgs } from '@kasperrt/smolter/preact';
import type { SessionProfile } from '@vibes/models';
import { getThemeFromCookies } from '@vibes/shared/theme-cookie';
import { getServerApi } from '../http.server';
import { loader as loadSession } from '../utils/admin-session/loader';
import { isDeviceSettingsOpen } from '../utils/deviceSettings';

export interface RootLoaderData {
  admin: Awaited<ReturnType<typeof loadSession>>;
  sessionProfile: SessionProfile | null;
  debug: boolean;
  theme: 'light' | 'dark' | 'auto';
  cspNonce?: string;
}

export async function loader({ request, context }: LoaderFunctionArgs) {
  const cookieHeader = request.headers.get('cookie') ?? null;
  const theme = getThemeFromCookies(cookieHeader);
  const cspNonce = (context as { cspNonce?: string } | undefined)?.cspNonce;
  const sessionProfile = isDeviceSettingsOpen(new URL(request.url))
    ? getServerApi(request)
        .get('/sessions', null, {
          headers: { Cookie: cookieHeader ?? '' },
          signal: request.signal,
          retry: 0,
        })
        .then(([error, profile]) => (error ? null : profile))
    : null;
  const admin = await loadSession({
    request,
    params: {},
    signal: request.signal,
  });

  return {
    admin,
    sessionProfile: await sessionProfile,
    debug: process.env.VITE_DEBUG === 'true',
    theme,
    cspNonce,
  } satisfies RootLoaderData;
}
