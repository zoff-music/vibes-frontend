import { classNames } from '@vibes/shared';

export interface LibraryTab<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface LibraryTabsProps<T extends string> {
  label: string;
  tabs: readonly LibraryTab<T>[];
  selected: T;
  onSelect: (id: T) => void;
  /** Span the full row at every width instead of sizing to the labels on md+. */
  fill?: boolean;
}

/**
 * The desktop app's library sections (Discover, Recent, Favourites, My Rooms)
 * in its segmented control, since web has no sidebar to hold them.
 */
export function LibraryTabs<T extends string>({
  label,
  tabs,
  selected,
  onSelect,
  fill = false,
}: LibraryTabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={classNames(
        'border-theme bg-theme-surface flex h-10 max-w-full min-w-0 [scrollbar-width:none] items-center gap-0.5 overflow-x-auto rounded-xl border p-1',
        fill && 'w-full',
      )}
    >
      {tabs.map((tab) => {
        const active = tab.id === selected;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(tab.id)}
            className={classNames(
              // Share a full-width row evenly; size to the label when inline.
              'focus-visible:ring-secondary flex h-full flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset',
              !fill && 'md:flex-none',
              active && 'bg-theme-elevated text-theme shadow-xs',
              !active && 'text-theme-muted hover:text-theme',
            )}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className="text-theme-subtle tabular-nums">
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
