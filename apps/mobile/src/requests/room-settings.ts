import { createRoomLifecycleRequests, getHttpError } from '@vibes/api';
import type { RoomUpdateV2, RoomV2 } from '@vibes/models';
import type { RequestResult } from '@vibes/shared/requests';
import { mobileApi, type RoomTarget } from '@/lib/api';
import { deleteSecureValue, setSecureValue } from '@/lib/secure-storage';
import { getRoomAdminPasswordStorageKey } from '@/lib/storage-keys';
import { roomError } from './room-error';

function roomRequests({ controller }: RoomTarget) {
  return createRoomLifecycleRequests(controller ?? mobileApi);
}

export async function authenticateRoomAdmin(
  target: RoomTarget,
  password: string,
  signal: AbortSignal,
): Promise<RequestResult<{ room: RoomV2; warning: string }>> {
  const [error, session] = await roomRequests(target).joinRoom(
    target.id,
    password,
    { signal },
  );
  if (error || !session?.isAdmin || session.room.id !== target.id)
    return roomError(
      target.controller,
      error,
      'The admin password was not accepted.',
    );

  let warning = '';
  if (!target.controller && !signal.aborted) {
    const [storageError] = await setSecureValue(
      getRoomAdminPasswordStorageKey(target.id),
      password,
    );
    if (storageError)
      warning =
        'Admin access was granted, but the password could not be saved.';
  }
  return {
    data: { room: { ...session.room, isAdmin: true }, warning },
    error: '',
  };
}

export async function logOutRoomAdmin(
  target: RoomTarget,
  signal: AbortSignal,
): Promise<RequestResult<{ warning: string }>> {
  const [error] = await roomRequests(target).logOutRoomAdmin(target.id, {
    signal,
  });
  const status = error && getHttpError(error)?.response.status;
  if (error && (target.controller || (status !== 404 && status !== 405)))
    return roomError(
      target.controller,
      error,
      'Could not sign out as room admin.',
    );

  let warning = '';
  if (!target.controller && !signal.aborted) {
    const [storageError] = await deleteSecureValue(
      getRoomAdminPasswordStorageKey(target.id),
    );
    if (storageError)
      warning = 'Signed out, but the saved password could not be removed.';
  }
  return { data: { warning }, error: '' };
}

export async function updateRoomSettings(
  target: RoomTarget,
  update: RoomUpdateV2,
  signal: AbortSignal,
): Promise<RequestResult<RoomV2>> {
  const [error, room] = await roomRequests(target).updateRoom(
    target.id,
    update,
    { signal },
  );
  if (error || !room)
    return roomError(
      target.controller,
      error,
      'Could not update room settings.',
    );
  return { data: room, error: '' };
}
