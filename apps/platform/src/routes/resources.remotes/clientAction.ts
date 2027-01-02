import type { ClientActionFunctionArgs } from '@kasperrt/smolter/preact';
import { api, getAPIErrorMessage, getRateLimitMessage } from '@vibes/api';
import { type RemoteResult, remotePlayback } from '@vibes/ui/web';

export async function clientAction({
  request,
}: ClientActionFunctionArgs): Promise<RemoteResult> {
  const formData = await request.formData();
  const intent = formData.get('intent');
  const remoteId = String(formData.get('remoteId') ?? '');
  const roomId = String(formData.get('roomId') ?? '');

  const playbackUpdate = remotePlayback(
    roomId,
    formData.get('partyMode') === 'true',
  );

  if (intent === 'enable') {
    const [error, pairing] = await api.v2.post(
      '/remotes',
      null,
      playbackUpdate,
      { signal: request.signal },
    );

    if (error || !pairing) {
      return createErrorData('enable', error);
    }

    return { intent: 'enable', pairing };
  }

  if (intent === 'update') {
    if (!remoteId) {
      return { error: 'Remote ID is required', intent: 'update' };
    }

    const [error] = await api.v2.patch(
      '/remotes/{id}',
      { id: remoteId },
      playbackUpdate,
      { signal: request.signal },
    );

    if (error) return createErrorData('update', error);

    return { intent: 'update' };
  }

  if (intent === 'delete') {
    if (!remoteId) {
      return { error: 'Remote ID is required', intent: 'delete' };
    }

    const [error] = await api.delete(
      '/remotes/{id}',
      { id: remoteId },
      { signal: request.signal },
    );

    if (error) {
      return createErrorData('delete', error);
    }

    return { intent: 'delete' };
  }

  return { error: 'Unknown remote control action', intent: 'unknown' };
}

async function createErrorData(
  intent: Exclude<RemoteResult['intent'], 'unknown'>,
  error: Error | null,
) {
  return {
    error:
      (error && getRateLimitMessage(error)) ??
      (error ? await getAPIErrorMessage(error) : null) ??
      'The remote control request failed',
    intent,
  } satisfies RemoteResult;
}
