import type { ApiClient } from '@vibes/api';
import {
  getRemoteRequestErrorMessage,
  getRequestErrorMessage,
} from '@/lib/api';

export async function roomError(
  controller: ApiClient | undefined,
  error: Error | null,
  fallback: string,
) {
  const message = controller
    ? getRemoteRequestErrorMessage
    : getRequestErrorMessage;
  return { data: null, error: await message(error, fallback) };
}
