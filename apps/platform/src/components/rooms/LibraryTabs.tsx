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
}

/**
 * Text tabs that sit on their section's rule, like the desktop sidebar's
 * library sections. They scroll sideways on narrow screens instead of wrapping.
 */
export function LibraryTabs<T extends string>({
  label,
  tabs,
  selected,
  onSelect,
}: LibraryTabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="-mb-px flex min-w-0 [scrollbar-width:none] gap-5 overflow-x-auto sm:gap-6"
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
              'focus-visible:ring-secondary inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-t-md border-b-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset',
              active && 'border-primary text-theme',
              !active && 'text-theme-muted hover:text-theme border-transparent',
            )}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className="text-theme-subtle text-xs tabular-nums">
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
