import type { RoomCommandInput, RoomCommandResult } from '@vibes/models';
import { useRequestSignal } from '@vibes/shared/use-request';
import type { RoomCommand } from '@vibes/ui/web/room';
import { useCallback, useMemo, useState } from 'preact/hooks';
import { sendRoomCommand } from '../requests/room';

export function useRoomCommand(roomId: string): RoomCommand {
  const [, start] = useRequestSignal(roomId);
  const [pending, setPending] = useState(false);
  const [data, setData] = useState<RoomCommandResult>();
  const run = useCallback(
    async (input: RoomCommandInput) => {
      const signal = start();
      setPending(true);
      const result = await sendRoomCommand(roomId, input, signal);
      if (signal.aborted) return { error: new Error('Request cancelled') };
      setData(result);
      setPending(false);
      return { data: result };
    },
    [roomId, start],
  );
  return useMemo(() => ({ pending, data, run }), [pending, data, run]);
}
