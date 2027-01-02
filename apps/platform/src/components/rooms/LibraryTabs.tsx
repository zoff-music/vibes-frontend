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
  onIntent?: (id: T) => void;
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
  onIntent,
}: LibraryTabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="choice-group border-theme bg-theme-surface flex h-11 max-w-full min-w-0 shrink-0 [scrollbar-width:none] items-center gap-0.5 overflow-x-auto rounded-xl border p-1"
    >
      {tabs.map((tab, index) => {
        const active = tab.id === selected;
        const prefetch = () => {
          if (!active) onIntent?.(tab.id);
        };
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onPointerEnter={prefetch}
            onFocus={prefetch}
            onTouchStart={prefetch}
            onKeyDown={(event) => {
              const destinations: Record<string, number> = {
                ArrowLeft: (index + tabs.length - 1) % tabs.length,
                ArrowRight: (index + 1) % tabs.length,
                Home: 0,
                End: tabs.length - 1,
              };
              const next = destinations[event.key];
              const nextTab = tabs[next];
              if (!nextTab) return;
              event.preventDefault();
              event.currentTarget.parentElement
                ?.querySelectorAll('button')
                [next]?.focus();
              onSelect(nextTab.id);
            }}
            onClick={() => onSelect(tab.id)}
            className={classNames(
              // Share a full-width row evenly; size to the label when inline.
              'focus-visible:ring-secondary text-ui flex h-full min-w-11 grow cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset max-[360px]:px-1 sm:px-3 md:flex-none md:text-xs',
              active &&
                'bg-theme-elevated text-theme dark:bg-primary/20 shadow-xs',
              !active && 'text-theme-muted hover:text-theme',
            )}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className="text-theme-muted sr-only tabular-nums sm:not-sr-only">
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
