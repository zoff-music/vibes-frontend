import { Link } from '@kasperrt/smolter/preact';
import type { RoomType } from '@vibes/models';
import { classNames } from '@vibes/shared';

const roomTypes: readonly [RoomType | undefined, string][] = [
  [undefined, 'All'],
  ['MUSIC', 'Music'],
  ['WATCH', 'Watch'],
];

interface RoomTypeLinksProps {
  selected: RoomType | undefined;
  href: (roomType: RoomType | undefined) => string;
  /** Offer "All"; off where a room must be one type, such as creating one. */
  includeAll?: boolean;
}

/**
 * The desktop toolbar's room type filter: crawlable links rather than a
 * dropdown, so every choice is one tap and visible at once.
 */
export function RoomTypeLinks({
  selected,
  href,
  includeAll = true,
}: RoomTypeLinksProps) {
  return (
    <nav
      aria-label="Room type"
      className="border-theme bg-theme-surface flex h-10 shrink-0 items-center gap-0.5 rounded-xl border p-1"
    >
      {roomTypes
        .filter(([roomType]) => includeAll || roomType !== undefined)
        .map(([roomType, label]) => {
          const active = roomType === selected;
          return (
            <Link
              key={label}
              to={href(roomType)}
              replace
              preventScrollReset
              aria-current={active ? 'page' : false}
              className={classNames(
                'focus-visible:ring-secondary flex h-full items-center rounded-lg px-3 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none',
                active && 'bg-theme-elevated text-theme shadow-xs',
                !active && 'text-theme-muted hover:text-theme',
              )}
            >
              {label}
            </Link>
          );
        })}
    </nav>
  );
}
