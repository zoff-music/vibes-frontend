import { type ModerationRequest, moderationRequestSchema } from '@vibes/models';
import type { MutationArgs, RequestResult } from '@vibes/shared/requests';
import { safeParse } from 'valibot';
import { getRequestErrorMessage, mobileApi } from '@/lib/api';

export async function moderateListener({
  input,
  params,
  signal,
}: MutationArgs<ModerationRequest>): Promise<RequestResult<ModerationRequest>> {
  const parsed = safeParse(moderationRequestSchema, input);

  if (!parsed.success)
    return { data: null, error: 'Choose a listener and moderation action.' };

  const [error, data] = await mobileApi.post(
    '/rooms/{id}/restrictions',
    { id: params.id },
    parsed.output,
    { signal, retry: 0 },
  );

  return {
    data,
    error: error
      ? await getRequestErrorMessage(error, 'Could not moderate this listener.')
      : '',
  };
}
