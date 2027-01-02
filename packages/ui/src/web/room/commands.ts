import type { RoomCommandInput, RoomCommandResult } from '@vibes/models';

export interface RoomCommand {
  data?: RoomCommandResult;
  pending: boolean;
  run: (
    input: RoomCommandInput,
  ) => Promise<{ data?: RoomCommandResult; error?: Error }>;
}
