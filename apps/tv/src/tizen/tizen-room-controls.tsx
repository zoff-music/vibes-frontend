import type { RoomV2, SkipPlaylistItemResponse } from '@vibes/models';
import { useRequest } from '@vibes/shared/use-request';
import { useState } from 'preact/hooks';
import { skipRoomItem } from '@/requests/skip-room-item';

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
  const [, skip] = useRequest(skipRoomItem, roomId);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<SkipPlaylistItemResponse | null>(null);
  const [error, setError] = useState('');
  const isAdmin = Boolean(room.isAdmin);
  const isHost = Boolean(room.userId && room.hostId === room.userId);
  const allowed =
    (room.mode !== 'host' || isAdmin || isHost) &&
    (isAdmin || room.settings.skipAllowed);
  const voted = Boolean(result?.voted || result?.alreadyVoted);
  let message = '';

  if (!allowed) message = 'Skipping is not allowed for this TV in this room.';

  if (result?.skipped) message = 'Skipped.';

  if (voted && !result?.skipped) {
    message = `Skip vote recorded (${result?.currentVotes}/${result?.requiredVotes}).`;
  }

  if (error) message = error;
  const disabled = !hasCurrentItem || !allowed || pending || voted;
  const onSkip = async () => {
    if (disabled) return;
    setError('');
    setPending(true);
    const response = await skip(roomId);
    if (!response) return;
    setPending(false);
    setResult(response.data);
    setError(response.error);
  };

  return (
    <div className="w-full shrink-0">
      <div className="tv-space-x-3 flex items-center">
        <button
          className="border-tv-border bg-tv-surface min-h-14 flex-1 rounded-full border-2 px-5 py-2 text-center text-lg whitespace-nowrap disabled:opacity-40"
          disabled={disabled}
          onClick={onSkip}
          type="button"
        >
          {pending ? 'Skipping…' : 'Skip'}
        </button>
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
