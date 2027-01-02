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
  onIntent?: (roomType: RoomType | undefined) => void;
}

/**
 * The desktop toolbar's room type filter: crawlable links rather than a
 * dropdown, so every choice is one tap and visible at once.
 */
export function RoomTypeLinks({
  selected,
  href,
  onIntent,
}: RoomTypeLinksProps) {
  return (
    <nav
      aria-label="Room type"
      className="choice-group border-theme bg-theme-surface flex h-11 shrink-0 items-center gap-0.5 rounded-xl border p-1"
    >
      {roomTypes.map(([roomType, label]) => {
        const active = roomType === selected;
        const prefetch = () => {
          if (!active) onIntent?.(roomType);
        };
        return (
          <Link
            key={label}
            to={href(roomType)}
            prefetchData={!active && !onIntent}
            onPointerEnter={prefetch}
            onFocus={prefetch}
            onTouchStart={prefetch}
            replace
            preventScrollReset
            aria-current={active ? 'page' : false}
            className={classNames(
              'focus-visible:ring-secondary text-ui flex h-full min-w-11 flex-1 items-center justify-center rounded-lg px-3 font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none sm:flex-none md:text-xs',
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
