import { classNames } from '@vibes/shared';

/** Where the room player renders; each layout owns its surface classes. */
export type PlayerLayout =
  | 'web'
  | 'web-mini'
  | 'desktop'
  | 'desktop-mini'
  | 'desktop-pip'
  | 'floating';

interface PlayerLayoutInput {
  desktop: boolean;
  minimized: boolean;
  pip: boolean;
  floating: boolean;
}

export function playerLayout({
  desktop,
  minimized,
  pip,
  floating,
}: PlayerLayoutInput): PlayerLayout {
  if (floating) return 'floating';
  if (!desktop) return minimized ? 'web-mini' : 'web';
  if (minimized) return 'desktop-mini';
  return pip ? 'desktop-pip' : 'desktop';
}

const webSurface =
  'flex min-w-0 shrink-0 origin-top-left flex-col gap-6 lg:col-span-3 lg:h-full lg:min-h-0';
const webViewport =
  'min-h-player-min rounded-player sm:min-h-player-sm-min lg:aspect-auto lg:min-h-[202px] lg:flex-1';
const desktopViewport = 'min-h-[202px] flex-1 rounded-xl shadow-sm';

/** Outer wrapper around the player and its controls. */
export const playerSurfaceClass: Record<PlayerLayout, string> = {
  web: webSurface,
  'web-mini': classNames(webSurface, '!block'),
  desktop: 'contents',
  'desktop-mini': 'contents',
  'desktop-pip': 'contents',
  floating: 'flex h-full min-h-0 w-full flex-col',
};

/** Stage cell that holds the viewport. */
export const playerStageClass: Record<PlayerLayout, string> = {
  web: 'contents',
  'web-mini': 'contents',
  desktop: 'col-start-1 row-start-1 flex min-h-0 min-w-0 flex-col p-4 lg:p-5',
  'desktop-mini': 'flex min-h-0 min-w-0 flex-col',
  'desktop-pip': 'desktop-pip',
  floating: 'flex min-h-0 min-w-0 flex-1 flex-col',
};

/** Provider viewport sizing; every layout keeps at least 200x200. */
export const playerViewportClass: Record<PlayerLayout, string> = {
  web: webViewport,
  'web-mini': classNames(
    webViewport,
    '!aspect-video !min-h-[202px] !rounded-2xl',
  ),
  desktop: desktopViewport,
  'desktop-mini': '!aspect-video !min-h-video-min !rounded-lg',
  'desktop-pip': desktopViewport,
  floating: 'min-h-video-min flex-1 !border-0',
};
