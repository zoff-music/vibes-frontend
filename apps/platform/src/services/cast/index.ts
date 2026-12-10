import { castManager as googleCastManager } from './CastManager';
import { isDesktopApp } from './constants';
import { DesktopCastManager } from './DesktopCastManager';

/** Chrome's Cast SDK on the web; the native Cast sender in the desktop app. */
export const castManager = isDesktopApp()
  ? new DesktopCastManager()
  : googleCastManager;
export type { LocalCastMessage } from './types';
