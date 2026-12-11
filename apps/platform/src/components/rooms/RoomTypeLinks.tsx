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
}

/**
 * The desktop toolbar's room type filter: crawlable links rather than a
 * dropdown, so every choice is one tap and visible at once.
 */
export function RoomTypeLinks({ selected, href }: RoomTypeLinksProps) {
  return (
    <nav
      aria-label="Room type"
      className="border-theme bg-theme-surface flex h-11 shrink-0 items-center gap-0.5 rounded-xl border p-1"
    >
      {roomTypes.map(([roomType, label]) => {
        const active = roomType === selected;
        return (
          <Link
            key={label}
            to={href(roomType)}
            replace
            preventScrollReset
            aria-current={active ? 'page' : false}
            className={classNames(
              'focus-visible:ring-secondary flex h-full flex-1 items-center justify-center sm:flex-none rounded-lg px-3 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none',
              active &&
                'bg-theme-elevated text-theme dark:bg-primary/20 shadow-xs',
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
