import type { PublicRoomV3 } from '@vibes/models';
import { classNames } from '@vibes/shared';
import { describeRoomSuggestion } from '@vibes/shared/room-suggestions';
import { ArrowRightIcon } from '../icons';
export interface RoomSuggestions {
  listId: string;
  rooms: PublicRoomV3[];
  expanded: boolean;
  activeIndex: number;
  activeId?: string;
  optionId: (index: number) => string;
  setActiveIndex: (index: number) => void;
  select: (room: PublicRoomV3) => void;
  /** Handles arrow keys, Enter and Escape; returns whether it used the key. */
  onKeyDown: (event: KeyboardEvent) => boolean;
  onFocusIn: () => void;
  onFocusOut: (event: FocusEvent) => void;
}

interface RoomSuggestionListProps {
  suggestions: RoomSuggestions;
  /** `desktop` matches the Mac menus; `web` matches the landing field. */
  variant: 'web' | 'desktop';
  className?: string;
}

/**
 * Public rooms matching the typed name. It floats under its field (the parent
 * is `relative`), so opening it never moves the page.
 */
export function RoomSuggestionList({
  suggestions,
  variant,
  className,
}: RoomSuggestionListProps) {
  if (!suggestions.expanded) return null;
  const desktop = variant === 'desktop';

  return (
    <div
      id={suggestions.listId}
      role="listbox"
      aria-label="Public rooms"
      className={classNames(
        'border-theme absolute inset-x-0 top-full z-50 mt-1.5 overflow-hidden border p-1 shadow-xl',
        desktop
          ? 'bg-theme-elevated rounded-xl'
          : 'bg-theme-surface rounded-xl',
        className,
      )}
    >
      {suggestions.rooms.map((room, index) => {
        const active = index === suggestions.activeIndex;
        return (
          <button
            key={room.id}
            id={suggestions.optionId(index)}
            type="button"
            role="option"
            aria-selected={active}
            tabIndex={-1}
            // The field keeps focus, so the user can keep typing.
            onMouseDown={(event) => event.preventDefault()}
            onMouseMove={() => suggestions.setActiveIndex(index)}
            onClick={() => suggestions.select(room)}
            className={classNames(
              'flex w-full cursor-pointer items-center gap-2.5 rounded-lg text-left',
              desktop ? 'min-h-10 px-2.5 py-1.5' : 'min-h-12 px-3 py-2',
              active && 'bg-theme-hover',
            )}
          >
            <span
              aria-hidden="true"
              className={classNames(
                'size-2 shrink-0 rounded-full',
                room.isPlaying ? 'bg-green-500' : 'bg-theme-border',
              )}
            />
            <span className="min-w-0 flex-1">
              <span
                className={classNames(
                  'text-theme block truncate font-medium',
                  desktop ? 'text-ui' : 'text-sm',
                )}
              >
                {room.name}
              </span>
              <span
                className={classNames(
                  'text-theme-muted block truncate',
                  desktop ? 'text-caption' : 'text-xs',
                )}
              >
                {describeRoomSuggestion(room)}
              </span>
            </span>
            <span
              className={classNames(
                'text-theme-muted flex shrink-0 items-center gap-1',
                desktop ? 'text-caption' : 'text-xs',
                !active && 'opacity-0',
              )}
            >
              Join
              <ArrowRightIcon aria-hidden="true" className="size-3.5" />
            </span>
          </button>
        );
      })}
    </div>
  );
}
