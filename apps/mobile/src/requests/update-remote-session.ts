import type { MutationArgs, RequestResult } from '@vibes/shared/requests';
import { deleteSecureValue, setSecureValue } from '@/lib/secure-storage';
import { remoteStorageKey, remoteTokenStorageKey } from '@/lib/storage-keys';

type RemoteSessionActionInput =
  | { intent: 'clear' }
  | { controllerToken: string; intent: 'save'; remoteId: string };

export async function updateRemoteSession({
  input,
}: MutationArgs<RemoteSessionActionInput>): Promise<RequestResult<boolean>> {
  if (!isRemoteSessionActionInput(input)) {
    return { data: null, error: 'The remote session was invalid.' };
  }

  const results =
    input.intent === 'clear'
      ? await Promise.all([
          deleteSecureValue(remoteStorageKey),
          deleteSecureValue(remoteTokenStorageKey),
        ])
      : await Promise.all([
          setSecureValue(remoteStorageKey, input.remoteId),
          setSecureValue(remoteTokenStorageKey, input.controllerToken),
        ]);

  return results.some(([error]) => Boolean(error))
    ? { data: null, error: 'Could not save the remote session.' }
    : { data: true, error: '' };
}

function isRemoteSessionActionInput(
  input: unknown,
): input is RemoteSessionActionInput {
  if (!input || typeof input !== 'object' || !('intent' in input)) return false;

  if (input.intent === 'clear') return true;

  return (
    input.intent === 'save' &&
    'remoteId' in input &&
    typeof input.remoteId === 'string' &&
    input.remoteId.trim() !== '' &&
    'controllerToken' in input &&
    typeof input.controllerToken === 'string' &&
    input.controllerToken.trim() !== ''
  );
}
