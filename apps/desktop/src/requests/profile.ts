import {
  api,
  createSessionProfileRequests,
  getRequestErrorMessage,
} from '@vibes/api';
import type { SessionProfile } from '@vibes/models';
import { updateSessionProfileRequestSchema } from '@vibes/models';
import { safeParse } from 'valibot';

const requests = createSessionProfileRequests(api);

export async function requestProfile(
  signal: AbortSignal,
  name?: string,
): Promise<{ profile?: SessionProfile; error?: string }> {
  if (name === undefined) {
    const [error, profile] = await requests.fetchSessionProfile({ signal });
    if (error || !profile)
      return {
        error: await getRequestErrorMessage(error, 'Could not load your name.'),
      };
    return { profile };
  }
  const parsed = safeParse(updateSessionProfileRequestSchema, { name });
  if (!parsed.success)
    return { error: parsed.issues[0]?.message ?? 'Enter a valid name.' };
  const [error, profile] = await requests.updateSessionProfile(parsed.output, {
    signal,
  });
  if (error || !profile)
    return {
      error: await getRequestErrorMessage(error, 'Could not save your name.'),
    };
  return { profile };
}
