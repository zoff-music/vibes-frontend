import { getAPIErrorMessage, getRateLimitMessage } from '@vibes/api';
import type { RoomType } from '@vibes/models';
import {
  type PendingGeneration,
  savePendingGeneration,
} from './pendingGeneration';

/** Remembers a started generation so its progress survives reloads. */
export function rememberGeneration(
  id: string,
  prompt: string,
  roomType: RoomType,
): PendingGeneration {
  const pending: PendingGeneration = {
    id,
    prompt,
    roomType,
    createdAt: Date.now(),
  };
  savePendingGeneration(roomType, pending);

  return pending;
}

export async function generationErrorMessage(error: Error) {
  return (
    (await getAPIErrorMessage(error)) ??
    getRateLimitMessage(error) ??
    'Could not generate your room. Please try again.'
  );
}

export function generationUrl({ id, roomType }: PendingGeneration) {
  return `/rooms/generations?id=${id}&type=${roomType.toLowerCase()}`;
}
