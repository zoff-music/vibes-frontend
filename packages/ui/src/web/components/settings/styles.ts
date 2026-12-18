import { classNames } from '@vibes/shared';

export const focusRing =
  'focus-visible:ring-secondary focus-visible:ring-2 focus-visible:outline-none';

export const sidebarRow = classNames(
  'flex h-8 w-full min-w-0 items-center gap-2.5 rounded-md px-2.5 text-left text-ui transition-colors hover:bg-theme-hover',
  focusRing,
);

export const sidebarRowSelected =
  'bg-primary/14 text-theme font-medium dark:bg-primary/20';

export const toolButton = classNames(
  'desktop-tool inline-flex size-8 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-theme-hover disabled:opacity-35 disabled:pointer-events-none',
  focusRing,
);

export const sectionLabel =
  'text-theme-subtle px-2.5 pb-1.5 text-caption font-semibold tracking-wider uppercase';

export const toolIdle = 'text-theme-muted hover:text-theme';
