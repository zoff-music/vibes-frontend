import type { ApiClient } from '@vibes/api';
import { useCallback, useMemo, useRef, useState } from 'react';
import { createRemoteApi } from '@/lib/api';
import { storeRemoteSession } from '@/lib/remote-storage';
import type { StoredRemoteSession } from '@/lib/startup-preferences';
import { useStartupPreferences } from '@/providers/startup-preferences';

export interface ControllerRemoteSession {
  id: string;
  client: ApiClient;
  roomId: string;
}

export interface ControllerSessionActions {
  activateControllerRemote: (
    remoteId: string,
    controllerToken: string,
    roomId: string,
  ) => Promise<void>;
  clearControllerRemote: () => Promise<void>;
  setControllerRoom: (remoteId: string, roomId: string) => void;
}

interface ControllerSessionOptions {
  leaveRoom: () => void;
  setError: (message: string) => void;
}

export function useControllerSession({
  leaveRoom,
  setError,
}: ControllerSessionOptions) {
  const { remoteSession } = useStartupPreferences();
  const [controllerRemote, setControllerRemote] =
    useState<ControllerRemoteSession | null>(() =>
      remoteSession
        ? {
            id: remoteSession.id,
            client: createRemoteApi(
              remoteSession.id,
              remoteSession.controllerToken,
            ),
            roomId: '',
          }
        : null,
    );

  // Only pairing changes credentials. A room change on the paired device
  // updates local state without writing SecureStore or restarting its read.
  const setControllerRoom = useCallback((id: string, roomId: string) => {
    setControllerRemote((current) =>
      current?.id === id && current.roomId !== roomId
        ? { ...current, roomId }
        : current,
    );
  }, []);

  const hasCredentials = useRef(Boolean(remoteSession));
  const pending = useRef<Promise<void>>(Promise.resolve());
  const persist = useCallback(
    (session: StoredRemoteSession | null) => {
      const write = pending.current.then(async () => {
        const warning = await storeRemoteSession(session);
        if (pending.current !== write) return;
        if (warning) {
          if (!session) hasCredentials.current = true;
          setError(warning);
        }
      });
      pending.current = write;
      return write;
    },
    [setError],
  );

  const clearControllerRemote = useCallback(async () => {
    setControllerRemote(null);
    if (!hasCredentials.current) return;
    hasCredentials.current = false;
    await persist(null);
  }, [persist]);

  const activateControllerRemote = useCallback(
    async (id: string, controllerToken: string, roomId: string) => {
      leaveRoom();
      hasCredentials.current = true;
      setControllerRemote({
        client: createRemoteApi(id, controllerToken),
        id,
        roomId,
      });
      await persist({ controllerToken, id });
    },
    [leaveRoom, persist],
  );

  const controllerActions = useMemo<ControllerSessionActions>(
    () => ({
      activateControllerRemote,
      clearControllerRemote,
      setControllerRoom,
    }),
    [activateControllerRemote, clearControllerRemote, setControllerRoom],
  );

  return [controllerRemote, controllerActions] as const;
}
