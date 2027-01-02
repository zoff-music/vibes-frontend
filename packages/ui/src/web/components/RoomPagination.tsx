import { PUBLIC_ROOM_PAGE_SIZE } from '@vibes/shared/constants';
import { useRef } from 'preact/compat';
import { NavigationLink as Link } from './NavigationLink';

type RoomPaginationProps = {
  from: number;
  total: number;
  pending: boolean;
  onIntent?: (from: number) => void;
} & (
  | { href: (from: number) => string; resetScroll?: boolean }
  | { onPage: (from: number) => void }
);

const pageLinkClassName =
  'inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-theme bg-theme-surface px-5 py-2 text-sm text-theme transition-colors hover:border-secondary/60 hover:bg-theme-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-theme aria-disabled:cursor-wait aria-disabled:opacity-50';

export function RoomPagination({
  from,
  total,
  pending,
  onIntent,
  ...props
}: RoomPaginationProps) {
  const hovered = useRef<number | null>(null);

  const pages = Math.ceil(total / PUBLIC_ROOM_PAGE_SIZE);
  if (pages < 2) return null;

  const control = (label: 'Previous' | 'Next', target: number) => {
    if (target < 0 || target >= total) {
      return (
        <span className="text-theme-subtle px-5 py-2 text-sm">{label}</span>
      );
    }
    const prefetch = () => {
      if (!pending) onIntent?.(target);
    };
    const common = {
      className: pageLinkClassName,
      // WebKit can fire pointerenter again when Next changes under a still cursor.
      onPointerMove: () => {
        if (hovered.current === target) return;
        hovered.current = target;
        prefetch();
      },
      onPointerLeave: () => {
        hovered.current = null;
      },
      onFocus: prefetch,
      onTouchStart: prefetch,
      'aria-disabled': pending,
    };
    if ('href' in props) {
      return (
        <Link
          {...common}
          to={props.href(target)}
          prefetch="none"
          preventScrollReset={!props.resetScroll}
          rel={target < from ? 'prev' : 'next'}
          onClick={(event) => {
            if (pending) event.preventDefault();
          }}
        >
          {label}
        </Link>
      );
    }
    return (
      <button
        {...common}
        type="button"
        disabled={pending}
        onClick={() => props.onPage(target)}
      >
        {label}
      </button>
    );
  };

  return (
    <nav
      aria-label={
        'href' in props && !props.resetScroll
          ? 'Public room pages'
          : 'Room pages'
      }
      className="border-theme mt-7 flex items-center justify-between gap-3 border-t pt-6"
    >
      {control('Previous', from - PUBLIC_ROOM_PAGE_SIZE)}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="text-theme-muted relative min-w-24 text-center text-xs"
      >
        <span className="block">
          Page {Math.floor(from / PUBLIC_ROOM_PAGE_SIZE) + 1} of {pages}
        </span>
        {pending && (
          <span className="dark:text-secondary absolute inset-x-0 top-full mt-2 flex items-center justify-center gap-2 whitespace-nowrap text-cyan-800">
            <span
              aria-hidden="true"
              className="size-3 shrink-0 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin"
            />
            Loading rooms…
          </span>
        )}
      </div>
      {control('Next', from + PUBLIC_ROOM_PAGE_SIZE)}
    </nav>
  );
}
