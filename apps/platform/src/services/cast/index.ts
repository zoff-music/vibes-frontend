import { isDesktopApp } from './constants';

// Keep Chrome's sender and its local emulator out of desktop rooms.
export const castManager = isDesktopApp()
  ? new (await import('./DesktopCastManager')).DesktopCastManager()
  : (await import('./CastManager')).castManager;
export type { LocalCastMessage } from './types';
