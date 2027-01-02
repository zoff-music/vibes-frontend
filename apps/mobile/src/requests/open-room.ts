import {
  createRoomLifecycleRequests,
  createRoomReadRequests,
  getHttpError,
} from '@vibes/api';
import type { RoomSnapshot } from '@vibes/models';
import { getRequestErrorMessage, mobileApi } from '@/lib/api';
import {
  deleteSecureValue,
  getSecureValue,
  setSecureValue,
} from '@/lib/secure-storage';
import { getRoomAdminPasswordStorageKey } from '@/lib/storage-keys';
import { loadRoom } from './load-room';

type OpenRoomResult =
  | { status: 'joined'; snapshot: RoomSnapshot; warning: string }
  | { status: 'notFound' }
  | { status: 'error'; message: string };

const cancelled = {
  status: 'error',
  message: 'Room opening was cancelled.',
} as const;
const lifecycleRequests = createRoomLifecycleRequests(mobileApi);
const readRequests = createRoomReadRequests(mobileApi);

export async function openRoom(
  name: string,
  password: string,
  signal: AbortSignal,
): Promise<OpenRoomResult> {
  const [roomError, existingRoom] = await readRequests.resolveRoom(name, {
    signal,
  });
  if (signal.aborted) return cancelled;
  if (roomError || !existingRoom) {
    if (roomError && getHttpError(roomError)?.response.status === 404)
      return { status: 'notFound' };
    return {
      status: 'error',
      message: await getRequestErrorMessage(
        roomError,
        'Could not open that room.',
      ),
    };
  }

  const roomId = existingRoom.id;
  const key = getRoomAdminPasswordStorageKey(roomId);
  const storedPassword =
    existingRoom.hasPassword && password
      ? null
      : (await getSecureValue(key))[1];
  if (signal.aborted) return cancelled;
  const adminPassword = password || storedPassword;
  let warning = '';
  let resolved = existingRoom;

  if (!existingRoom.hasPassword && storedPassword) {
    const [deleteError] = await deleteSecureValue(key);

    if (deleteError) {
      warning =
        'Room opened, but its old saved admin password could not be removed.';
    }
  }

  if (existingRoom.hasPassword && adminPassword) {
    const [error, session] = await lifecycleRequests.joinRoom(
      roomId,
      adminPassword,
      {
        signal,
      },
    );

    if (signal.aborted) return cancelled;
    if (session?.isAdmin && session.room.id === roomId) {
      resolved = { ...session.room, isAdmin: session.isAdmin };
      if (password) {
        const [saveError] = await setSecureValue(key, password);
        if (saveError)
          warning = 'Room opened, but the admin password could not be saved.';
      }
    } else if (password) {
      return {
        status: 'error',
        message: await getRequestErrorMessage(
          error,
          'Could not authenticate with that admin password.',
        ),
      };
    } else {
      const status = error && getHttpError(error)?.response.status;
      const rejected =
        status === 401 ||
        status === 403 ||
        (session?.room.id === roomId && !session.isAdmin);
      if (rejected) {
        const [deleteError] = await deleteSecureValue(key);
        warning = deleteError
          ? 'Room opened, but the rejected saved password remains.'
          : 'Room opened, but the saved admin password was not accepted.';
      } else {
        warning =
          'Room opened, but admin access could not be restored. Try again in room settings.';
      }
    }
  }

  if (signal.aborted) return cancelled;
  const { data, error } = await loadRoom(roomId, signal, { resolved });
  if (signal.aborted) return cancelled;
  if (!data) return { status: 'error', message: error };
  return { status: 'joined', snapshot: data, warning };
}
