import type { PublicRoomV3 } from '@vibes/models';
import { classNames } from '@vibes/shared';
import { describeRoomSuggestion } from '@vibes/shared/room-suggestions';

interface TizenRoomSuggestionsProps {
  rooms: PublicRoomV3[];
  disabled: boolean;
  onSelect: (room: PublicRoomV3) => void;
}

/**
 * Public rooms matching the typed name. The list floats over the library under
 * the room entry; Down from the field reaches it with the remote.
 */
export function TizenRoomSuggestions({
  rooms,
  disabled,
  onSelect,
}: TizenRoomSuggestionsProps) {
  if (!rooms.length) return null;

  return (
    <div className="border-tv-border bg-tv-card absolute top-full right-0 left-0 z-30 mt-3 rounded-3xl border-2 p-2 shadow-2xl">
      {rooms.map((room) => (
        <button
          key={room.id}
          type="button"
          disabled={disabled}
          aria-label={`Join ${room.name}`}
          onClick={() => onSelect(room)}
          className="tv-space-x-4 focus:bg-tv-surface flex min-h-16 w-full items-center rounded-2xl border-2 border-transparent px-5 py-3 text-left outline-none"
        >
          <span
            aria-hidden="true"
            className={classNames(
              'inline-block size-3 shrink-0 rounded-full',
              room.isPlaying ? 'bg-green-500' : 'bg-tv-border',
            )}
          />
          <span className="block min-w-0 flex-1">
            <span className="block truncate text-2xl font-bold">
              {room.name}
            </span>
            <span className="text-tv-muted block truncate text-lg">
              {describeRoomSuggestion(room)}
            </span>
          </span>
          <span className="text-tv-muted text-lg font-bold">Join</span>
        </button>
      ))}
    </div>
  );
}
