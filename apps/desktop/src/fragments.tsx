import { ArtworkRevealScript, ThemeScript } from '@vibes/ui/web';
import { renderToString } from 'preact-render-to-string';
import { TrayPlayer } from './components/TrayPlayer';
import type { DesktopFragments } from './shell';

export const fragments: DesktopFragments = {
  artwork: renderToString(<ArtworkRevealScript />),
  theme: renderToString(<ThemeScript />),
  tray: renderToString(<TrayPlayer />),
};
