import { classNames } from '@vibes/shared';

// Shared desktop metrics: every sidebar row, menu item and toolbar control uses
// these so heights, radii, icon sizes and focus treatment stay identical.
export const focusRing =
  'focus-visible:ring-secondary focus-visible:ring-2 focus-visible:outline-none';

export const sidebarRow = classNames(
  'flex h-8 w-full min-w-0 items-center gap-2.5 rounded-md px-2.5 text-left text-ui transition-colors hover:bg-theme-hover',
  focusRing,
);

export const sidebarRowSelected =
  'bg-primary/14 text-theme font-medium dark:bg-primary/20';

export const menuItem = classNames(
  'flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-ui transition-colors hover:bg-theme-hover',
  focusRing,
);

export const menuSurface =
  'border-theme bg-theme-elevated absolute z-50 rounded-xl border p-1 shadow-xl';

export const toolButton = classNames(
  'desktop-tool inline-flex size-8 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-theme-hover disabled:opacity-35 disabled:pointer-events-none',
  focusRing,
);

export const toolButtonActive = 'bg-theme-hover text-theme dark:bg-white/10';

export const sectionLabel =
  'text-theme-subtle px-2.5 pb-1.5 text-caption font-semibold tracking-wider uppercase';

export const toolIdle = 'text-theme-muted hover:text-theme';

export const toolActive = 'text-pink-700 dark:text-primary-light';
