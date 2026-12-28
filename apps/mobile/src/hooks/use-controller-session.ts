import { useMutation } from '@vibes/shared/use-request';
import { useCallback, useMemo, useState } from 'react';
import { useInitialData } from '@/providers/initial-data-provider';
import type { StoredRemoteSession } from '@/requests/load-remote-session';
import { updateRemoteSession } from '@/requests/update-remote-session';

export interface ControllerRemoteSession extends StoredRemoteSession {
  roomId: string;
}

export interface ControllerSessionActions {
  activateControllerRemote: (
    remoteId: string,
    controllerToken: string,
    roomId: string,
  ) => Promise<void>;
  clearControllerRemote: () => Promise<void>;
}

interface ControllerSessionOptions {
  leaveRoom: () => void;
  setError: (message: string) => void;
}

export function useControllerSession({
  leaveRoom,
  setError,
}: ControllerSessionOptions) {
  const { remoteSession } = useInitialData();
  const [, submit] = useMutation(updateRemoteSession);
  const [controllerRemote, setControllerRemote] =
    useState<ControllerRemoteSession | null>(() =>
      remoteSession ? { ...remoteSession, roomId: '' } : null,
    );

  // Joining a room already clears the stored remote as part of the request.
  const resetController = useCallback(() => setControllerRemote(null), []);
  const clearControllerRemote = useCallback(async () => {
    resetController();
    const result = await submit({ intent: 'clear' });
    if (result.error) setError(result.error);
  }, [resetController, setError, submit]);

  const activateControllerRemote = useCallback(
    async (remoteId: string, controllerToken: string, roomId: string) => {
      leaveRoom();
      setControllerRemote({ controllerToken, id: remoteId, roomId });
      const result = await submit({
        controllerToken,
        intent: 'save',
        remoteId,
      });
      if (result.error) setError(result.error);
    },
    [leaveRoom, setError, submit],
  );

  const controllerActions = useMemo<ControllerSessionActions>(
    () => ({ activateControllerRemote, clearControllerRemote }),
    [activateControllerRemote, clearControllerRemote],
  );

  return { controllerRemote, controllerActions, resetController };
}
