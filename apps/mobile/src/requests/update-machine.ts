import { createRemoteRequests } from '@vibes/api';
import type { RemotePairingV2, RemoteUpdateRequestV2 } from '@vibes/models';
import type { MutationArgs, RequestResult } from '@vibes/shared/requests';
import { getRequestErrorMessage, mobileApi } from '@/lib/api';

type MachineRemoteInput =
  | { intent: 'disable'; remoteId: string }
  | { intent: 'enable'; request: RemoteUpdateRequestV2 };

export type MachineRemoteResult =
  { intent: 'disabled' } | { intent: 'enabled'; pairing: RemotePairingV2 };

const requests = createRemoteRequests(mobileApi);

export async function updateMachine({
  input,
  signal,
}: MutationArgs<MachineRemoteInput>): Promise<
  RequestResult<MachineRemoteResult>
> {
  if (!isMachineRemoteInput(input)) {
    return { data: null, error: 'The remote request was invalid.' };
  }

  if (input.intent === 'disable') {
    const [error] = await requests.deleteRemote(input.remoteId, { signal });

    if (error) {
      return failure(error, 'Could not disable remote control.');
    }

    return { data: { intent: 'disabled' }, error: '' };
  }

  const [error, pairing] = await requests.createRemote(input.request, {
    signal,
  });

  if (error || !pairing) {
    return failure(error, 'Could not enable remote control.');
  }

  return { data: { intent: 'enabled', pairing }, error: '' };
}

async function failure(
  error: Error | null,
  fallback: string,
): Promise<RequestResult<MachineRemoteResult>> {
  return { data: null, error: await getRequestErrorMessage(error, fallback) };
}

function isMachineRemoteInput(input: unknown): input is MachineRemoteInput {
  if (!input || typeof input !== 'object' || !('intent' in input)) return false;

  return input.intent === 'disable' || input.intent === 'enable';
}
