import {
  type CreateMessageRequest,
  createMessageSchema,
  type RoomMessage,
} from '@vibes/models';
import type { RequestResult } from '@vibes/shared/requests';
import { safeParse } from 'valibot';
import { getRequestErrorMessage, mobileApi } from '@/lib/api';

export async function updateMessages(
  roomId: string,
  input: CreateMessageRequest,
  signal: AbortSignal,
): Promise<RequestResult<RoomMessage>> {
  const parsed = safeParse(createMessageSchema, input);

  if (!parsed.success)
    return { data: null, error: 'Use between 1 and 500 characters.' };

  const [error, data] = await mobileApi.post(
    '/rooms/{id}/messages',
    { id: roomId },
    parsed.output,
    { signal, retry: 0 },
  );

  return {
    data,
    error: error
      ? await getRequestErrorMessage(
          error,
          'Could not send your message. Try again.',
        )
      : '',
  };
}
