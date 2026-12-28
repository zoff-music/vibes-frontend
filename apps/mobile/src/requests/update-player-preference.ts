import type { MutationArgs, RequestResult } from '@vibes/shared/requests';
import { setSecureValue } from '@/lib/secure-storage';
import { playerPreferenceStorageKey } from '@/lib/storage-keys';

export interface PlayerPreferenceActionData {
  enabled: boolean;
  warning: string;
}

export async function updatePlayerPreference({
  input,
}: MutationArgs<{ enabled: boolean }>): Promise<
  RequestResult<PlayerPreferenceActionData>
> {
  if (
    !input ||
    typeof input !== 'object' ||
    typeof input.enabled !== 'boolean'
  ) {
    return { data: null, error: 'The player preference was invalid.' };
  }

  const { enabled } = input;
  const [error] = await setSecureValue(
    playerPreferenceStorageKey,
    enabled ? 'true' : 'false',
  );

  return {
    data: {
      enabled,
      warning: error
        ? 'Player preference changed for this session, but could not be saved.'
        : '',
    },
    error: '',
  };
}
