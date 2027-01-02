import { createRemoteRequests, getHttpError } from '@vibes/api';
import type { RemoteSessionV2 } from '@vibes/models';
import type { RequestResult } from '@vibes/shared/requests';
import { getRemoteRequestErrorMessage, mobileApi } from '@/lib/api';

type PairingInput = { pairingCode: string } | { pairingToken: string };
const requests = createRemoteRequests(mobileApi);

export async function pairController(
  remoteId: string,
  input: PairingInput,
  signal: AbortSignal,
): Promise<RequestResult<RemoteSessionV2>> {
  const [error, session] = await requests.pairRemote(remoteId, input, {
    signal,
  });

  if (error || !session) {
    const status = error ? getHttpError(error)?.response.status : null;

    if (status === 401 || status === 403 || status === 410) {
      return {
        data: null,
        error:
          'This pairing code has expired or was already used. Open remote control on the player and generate a new code.',
      };
    }

    return {
      data: null,
      error: await getRemoteRequestErrorMessage(
        error,
        'Could not pair this remote. Check the pairing details.',
      ),
    };
  }

  if (
    !session.controllerToken.trim() ||
    (session.id && session.id !== remoteId)
  )
    return {
      data: null,
      error: 'Invalid pairing response. Please pair again.',
    };

  return { data: session, error: '' };
}
