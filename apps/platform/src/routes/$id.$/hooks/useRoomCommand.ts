import { useFetcher } from '@kasperrt/smolter/preact';
import type { RoomCommandInput, RoomCommandResult } from '@vibes/models';
import type { RoomCommand } from '@vibes/ui/web/room';
import { useCallback, useMemo } from 'preact/hooks';

export function useRoomCommand(roomId: string): RoomCommand {
  const { data, state, submit } = useFetcher<RoomCommandResult>();
  const run = useCallback(
    async (input: RoomCommandInput) => {
      const { error } = await submit(
        { ...input },
        {
          action: `/${encodeURIComponent(roomId)}`,
          encType: 'application/json',
          method: 'post',
        },
      );
      return { error };
    },
    [submit, roomId],
  );
  return useMemo(
    () => ({ data, pending: state !== 'idle', run }),
    [data, state, run],
  );
}
