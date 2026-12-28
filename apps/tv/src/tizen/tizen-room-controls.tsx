import { useFetcher } from '@kasperrt/smolter/preact';
import type { RoomV2 } from '@vibes/models';
import type { TizenSkipData } from './routes/_index/clientAction';

interface TizenRoomControlsProps {
  room: RoomV2;
  roomId: string;
  hasCurrentItem: boolean;
  onLeave: () => void;
}

export function TizenRoomControls({
  room,
  roomId,
  hasCurrentItem,
  onLeave,
}: TizenRoomControlsProps) {
  const fetcher = useFetcher<TizenSkipData>();
  const pending = fetcher.state !== 'idle';
  const isAdmin = Boolean(room.isAdmin);
  const isHost = Boolean(room.userId && room.hostId === room.userId);
  const allowed =
    (room.mode !== 'host' || isAdmin || isHost) &&
    (isAdmin || room.settings.skipAllowed);
  const result = fetcher.data?.result;
  const voted = Boolean(result?.voted || result?.alreadyVoted);
  let message = '';

  if (!allowed) message = 'Skipping is not allowed for this TV in this room.';

  if (result?.skipped) message = 'Skipped.';

  if (voted && !result?.skipped) {
    message = `Skip vote recorded (${result?.currentVotes}/${result?.requiredVotes}).`;
  }

  if (fetcher.data?.error) message = fetcher.data.error;

  return (
    <div className="w-full shrink-0">
      <div className="tv-space-x-3 flex items-center">
        <fetcher.Form className="flex-1" method="post">
          <input type="hidden" name="intent" value="skip" />
          <input type="hidden" name="value" value={roomId} />
          <button
            className="border-tv-border bg-tv-surface min-h-14 w-full rounded-full border-2 px-5 py-2 text-center text-lg whitespace-nowrap disabled:opacity-40"
            disabled={!hasCurrentItem || !allowed || pending || voted}
            type="submit"
          >
            {pending ? 'Skipping…' : 'Skip'}
          </button>
        </fetcher.Form>
        <button
          className="border-tv-border bg-tv-surface min-h-14 flex-1 rounded-full border-2 px-5 py-2 text-center text-lg whitespace-nowrap"
          onClick={onLeave}
          type="button"
        >
          Leave
        </button>
      </div>
      {message && (
        <p
          aria-live="polite"
          className="text-tv-muted mt-2 text-sm"
          role="status"
        >
          {message}
        </p>
      )}
    </div>
  );
}
