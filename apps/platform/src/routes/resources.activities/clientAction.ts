import type { ClientActionFunctionArgs } from '@kasperrt/smolter/preact';
import { getRoomAnalyticsPath, plausibleClient } from '@vibes/api';
import { safeWrapAsync } from '@vibes/shared';

export async function clientAction({ request }: ClientActionFunctionArgs) {
  const [error, form] = await safeWrapAsync(request.formData());
  if (error || !form) return { intent: 'activity', ok: false };

  const intent = form.get('intent');
  const surface = form.get('surface');
  const roomId = form.get('roomId');
  if (
    (intent !== 'trackPageview' && intent !== 'trackPlayback') ||
    (surface !== 'remote' && surface !== 'embed') ||
    typeof roomId !== 'string' ||
    (surface === 'embed' && !roomId) ||
    (surface === 'remote' && intent !== 'trackPageview')
  ) {
    return { intent: 'activity', ok: false };
  }

  await plausibleClient[intent]({
    surface,
    path: roomId ? getRoomAnalyticsPath(roomId) : '/remotes',
    app_platform: 'browser',
    ...(surface === 'embed' && {
      embed_context: window.self === window.top ? 'standalone' : 'iframe',
    }),
  });
  return { intent, ok: true };
}
