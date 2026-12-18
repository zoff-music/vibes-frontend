import { classNames } from '@vibes/shared';
import { settingsStyles } from '@vibes/ui/web';

// Shared desktop metrics: every sidebar row, menu item and toolbar control uses
// these so heights, radii, icon sizes and focus treatment stay identical.
export const {
  focusRing,
  sidebarRow,
  sidebarRowSelected,
  toolButton,
  sectionLabel,
  toolIdle,
} = settingsStyles;

export const menuItem = classNames(
  'flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-ui transition-colors hover:bg-theme-hover',
  focusRing,
);

export const menuSurface =
  'border-theme bg-theme-elevated absolute z-50 rounded-xl border p-1 shadow-xl';

export const toolButtonActive = 'bg-theme-hover text-theme dark:bg-white/10';

export const toolActive = 'text-pink-700 dark:text-primary-light';
