import {
  createRoomLifecycleRequests,
  createRoomPlaybackRequests,
  createRoomReadRequests,
  getHttpError,
} from '@vibes/api';
import type { RoomSnapshot, RoomV2 } from '@vibes/models';
import type { MutationArgs, RequestResult } from '@vibes/shared/requests';
import { getRequestErrorMessage, mobileApi } from '@/lib/api';
import {
  deleteSecureValue,
  getSecureValue,
  setSecureValue,
} from '@/lib/secure-storage';
import {
  getRoomAdminPasswordStorageKey,
  remoteStorageKey,
  remoteTokenStorageKey,
} from '@/lib/storage-keys';

type RoomSessionActionInput =
  | { intent: 'authenticate'; password: string }
  | { intent: 'logoutAdmin' }
  | { intent: 'open'; password?: string };

export type RoomSessionActionData =
  | { intent: 'joined'; snapshot: RoomSnapshot; warning: string }
  | { intent: 'roomUpdated'; room: RoomV2; warning: string }
  | { intent: 'success'; warning: string };

const lifecycleRequests = createRoomLifecycleRequests(mobileApi);
const playbackRequests = createRoomPlaybackRequests(mobileApi);
const readRequests = createRoomReadRequests(mobileApi);
const notFoundStatus = 404;

export async function updateRoomSession({
  input,
  params,
  signal,
}: MutationArgs<RoomSessionActionInput>): Promise<
  RequestResult<RoomSessionActionData>
> {
  const roomId = params.id;

  if (!roomId) return { data: null, error: 'A room is required.' };

  if (!isRoomSessionActionInput(input)) {
    return { data: null, error: 'The room session request was invalid.' };
  }

  if (input.intent === 'open') return openRoom(roomId, signal, input.password);

  if (input.intent === 'logoutAdmin') return logOut(roomId, signal);

  const [error, session] = await lifecycleRequests.joinRoom(
    roomId,
    input.password,
    { signal },
  );

  if (error || !session) {
    return requestFailure(error, 'The admin password was not accepted.');
  }

  const [storageError] = await setSecureValue(
    getRoomAdminPasswordStorageKey(roomId),
    input.password,
  );

  return {
    data: {
      intent: 'roomUpdated',
      room: session.room,
      warning: storageError
        ? 'Admin access was granted, but the password could not be saved.'
        : '',
    },
    error: '',
  };
}

async function logOut(
  roomId: string,
  signal: AbortSignal,
): Promise<RequestResult<RoomSessionActionData>> {
  const [error] = await lifecycleRequests.logOutRoomAdmin(roomId, { signal });
  const status = error ? getHttpError(error)?.response.status : null;

  if (error && status !== 404 && status !== 405) {
    return requestFailure(error, 'Could not sign out as room admin.');
  }

  const [storageError] = await deleteSecureValue(
    getRoomAdminPasswordStorageKey(roomId),
  );

  return {
    data: {
      intent: 'success',
      warning: storageError
        ? 'Signed out, but the saved password could not be removed.'
        : '',
    },
    error: '',
  };
}

async function openRoom(
  roomId: string,
  signal: AbortSignal,
  password = '',
): Promise<RequestResult<RoomSessionActionData>> {
  const [roomError, existingRoom] = await readRequests.resolveRoom(roomId, {
    signal,
  });

  if (roomError || !existingRoom) {
    if (
      roomError &&
      getHttpError(roomError)?.response.status === notFoundStatus
    ) {
      return { data: null, error: 'ROOM_NOT_FOUND' };
    }

    return requestFailure(roomError, 'Could not open that room.');
  }

  roomId = existingRoom.id;

  const [, storedPassword] = await getSecureValue(
    getRoomAdminPasswordStorageKey(roomId),
  );
  const adminPassword = password || storedPassword || '';
  let warning = '';
  let authenticated = false;

  if (!existingRoom.hasPassword && storedPassword) {
    const [deleteError] = await deleteSecureValue(
      getRoomAdminPasswordStorageKey(roomId),
    );

    if (deleteError) {
      warning =
        'Room opened, but its old saved admin password could not be removed.';
    }
  }

  if (existingRoom.hasPassword && adminPassword) {
    const [error] = await lifecycleRequests.joinRoom(roomId, adminPassword, {
      signal,
    });

    if (error && password) {
      return requestFailure(
        error,
        'Could not authenticate with that admin password.',
      );
    }

    const status = error ? getHttpError(error)?.response.status : null;
    const rejected = status === 401 || status === 403;

    if (error && !rejected) {
      if (signal.aborted)
        return requestFailure(error, 'Room opening was cancelled.');

      warning =
        'Room opened, but admin access could not be restored. Try again in room settings.';
    } else if (error) {
      warning = 'Room opened, but the saved admin password was not accepted.';
      const [deleteError] = await deleteSecureValue(
        getRoomAdminPasswordStorageKey(roomId),
      );

      if (deleteError) {
        warning = 'Room opened, but the rejected saved password remains.';
      }
    } else {
      authenticated = true;
      const [saveError] = await setSecureValue(
        getRoomAdminPasswordStorageKey(roomId),
        adminPassword,
      );

      if (saveError) {
        warning = 'Room opened, but the admin password could not be saved.';
      }
    }
  }

  const [roomResult, playlistItemsResult, playbackResult] = await Promise.all([
    authenticated
      ? readRequests.fetchRoom(roomId, { signal })
      : Promise.resolve([null, existingRoom] as const),
    readRequests.fetchPlaylistItems(roomId, { signal }),
    playbackRequests.fetchPlayback(roomId, { signal }),
  ]);
  const error = roomResult[0] ?? playlistItemsResult[0] ?? playbackResult[0];

  if (
    error ||
    !roomResult[1] ||
    !playlistItemsResult[1] ||
    !playbackResult[1]
  ) {
    const status = error ? getHttpError(error)?.response.status : null;

    return {
      data: null,
      error:
        status === notFoundStatus
          ? 'ROOM_NOT_FOUND'
          : await getRequestErrorMessage(
              error,
              'Could not open that room. Check the room name and try again.',
            ),
    };
  }

  const snapshot: RoomSnapshot = {
    playback: playbackResult[1],
    room: roomResult[1],
    playlistItems: playlistItemsResult[1],
  };
  const credentialResults = await Promise.all([
    deleteSecureValue(remoteStorageKey),
    deleteSecureValue(remoteTokenStorageKey),
  ]);

  if (credentialResults[0][0] || credentialResults[1][0]) {
    warning = 'Room opened, but the previous remote session remains saved.';
  }

  return {
    data: {
      intent: 'joined',
      snapshot: {
        ...snapshot,
        room:
          snapshot.room.hasPassword && authenticated
            ? { ...snapshot.room, isAdmin: true }
            : snapshot.room,
      },
      warning,
    },
    error: '',
  };
}

async function requestFailure(
  error: Error | null,
  fallback: string,
): Promise<RequestResult<RoomSessionActionData>> {
  return { data: null, error: await getRequestErrorMessage(error, fallback) };
}

function isRoomSessionActionInput(
  input: unknown,
): input is RoomSessionActionInput {
  if (!input || typeof input !== 'object' || !('intent' in input)) return false;

  return ['authenticate', 'logoutAdmin', 'open'].includes(String(input.intent));
}
