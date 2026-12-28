import type { ClientActionFunctionArgs } from '@kasperrt/smolter/preact';
import {
  createApiClient,
  getAPIErrorMessage,
  getRateLimitMessage,
  getRoomAnalyticsPath,
  plausibleClient,
} from '@vibes/api';
import type { ActivityIntent } from '@vibes/models';
import { safeWrapAsync } from '@vibes/shared';

export interface CastActionData {
  error?: string;
  intent: 'reportPlaybackFailure' | ActivityIntent;
  ok: boolean;
}

export async function clientAction({
  request,
}: ClientActionFunctionArgs): Promise<CastActionData> {
  const [formError, formData] = await safeWrapAsync(request.formData());

  if (formError || !formData) {
    return {
      error: 'The playback problem could not be reported.',
      intent: 'reportPlaybackFailure',
      ok: false,
    };
  }

  const castToken = formData.get('castToken');
  const roomId = formData.get('roomId');
  const intent = formData.get('intent');
  if (intent === 'trackPageview' || intent === 'trackPlayback') {
    if (typeof roomId !== 'string' || (intent === 'trackPlayback' && !roomId)) {
      return { intent, ok: false };
    }

    await plausibleClient[intent]({
      path: roomId ? getRoomAnalyticsPath(roomId) : '/casting/receiver',
      surface: 'cast',
      app_platform: 'google-cast',
      device_class: 'tv',
    });
    return { intent, ok: true };
  }

  const playlistItemId = formData.get('playlistItemId');

  if (
    typeof castToken !== 'string' ||
    typeof roomId !== 'string' ||
    typeof playlistItemId !== 'string'
  ) {
    return {
      error: 'The playback problem could not be reported.',
      intent: 'reportPlaybackFailure',
      ok: false,
    };
  }

  const client = createApiClient({ Authorization: `Bearer ${castToken}` });
  const [requestError] = await client.v2.post(
    '/rooms/{id}/failures',
    { id: roomId },
    { playlistItemId },
    { signal: request.signal },
  );

  if (requestError) {
    const apiError = await getAPIErrorMessage(requestError);

    return {
      error:
        getRateLimitMessage(requestError) ??
        apiError ??
        'The playback problem could not be reported.',
      intent: 'reportPlaybackFailure',
      ok: false,
    };
  }

  return { intent: 'reportPlaybackFailure', ok: true };
}
