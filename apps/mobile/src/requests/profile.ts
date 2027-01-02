import { createSessionProfileRequests } from '@vibes/api';
import {
  type SessionProfile,
  type UpdateSessionProfileRequest,
  updateSessionProfileRequestSchema,
} from '@vibes/models';
import type { RequestResult } from '@vibes/shared/requests';
import { safeParse } from 'valibot';
import { getRequestErrorMessage, mobileApi } from '@/lib/api';

const requests = createSessionProfileRequests(mobileApi);

export async function updateProfile(
  input: UpdateSessionProfileRequest,
  signal: AbortSignal,
): Promise<RequestResult<SessionProfile>> {
  if (!input.name.trim()) {
    return { data: null, error: 'Enter a name.' };
  }

  const parsed = safeParse(updateSessionProfileRequestSchema, input);

  if (!parsed.success) {
    return {
      data: null,
      error: parsed.issues[0]?.message ?? 'Enter a valid name.',
    };
  }

  const [error, profile] = await requests.updateSessionProfile(parsed.output, {
    signal,
  });

  if (error || !profile) {
    return {
      data: null,
      error: await getRequestErrorMessage(error, 'Could not save your name.'),
    };
  }

  return { data: profile, error: '' };
}

export async function loadProfile(
  signal: AbortSignal,
): Promise<RequestResult<SessionProfile>> {
  const [error, profile] = await requests.fetchSessionProfile({ signal });

  if (error || !profile) {
    return {
      data: null,
      error: await getRequestErrorMessage(error, 'Could not load your name.'),
    };
  }

  return { data: profile, error: '' };
}
