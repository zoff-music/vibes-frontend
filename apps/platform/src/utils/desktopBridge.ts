import { safeWrap, safeWrapAsync, showToast } from '@vibes/shared';

/** Mirrors `NativeMenuItem` in apps/desktop/src/bridge.ts. */
export interface NativeMenuItem {
  id?: string;
  label?: string;
  type?: 'normal' | 'separator' | 'checkbox' | 'radio' | 'share';
  checked?: boolean;
  enabled?: boolean;
  /** Displayed only; the page handles the key itself. */
  accelerator?: string;
  /** `type: 'share'` only: an https URL for the macOS Share submenu. */
  url?: string;
  submenu?: NativeMenuItem[];
}

export interface DesktopSettings {
  defaultPlayer: boolean;
  openAtLogin: boolean;
  mediaKeysTrusted: boolean;
  trayIcon: boolean;
}

export interface DesktopNowPlaying {
  roomId: string | null;
  roomName: string | null;
  title: string | null;
  /** Channel or artist, when the provider reports one. */
  publisher: string | null;
  thumbnailUrl: string | null;
  durationMs: number;
  /** Position at `positionAt` (epoch ms); the tray extrapolates while playing. */
  positionMs: number;
  positionAt: number;
  volume: number;
  isPlaying: boolean;
  canPlay: boolean;
  canSkip: boolean;
}

/** Commands the tray sends to whichever window is playing. */
export type DesktopPlaybackCommand =
  | 'play-pause'
  | 'next'
  | 'open'
  | `volume:${number}`;

export interface DesktopUpdateState {
  status:
    | 'idle'
    | 'checking'
    | 'available'
    | 'downloading'
    | 'installing'
    | 'error'
    | 'disabled';
  version: string | null;
  progress: number | null;
  message: string;
  notes: string | null;
}

/** A Google Cast device found on the local network. */
export interface DesktopCastDevice {
  id: string;
  name: string;
  model: string;
}

export interface DesktopCastSession {
  sessionId: string;
  deviceId: string;
  deviceName: string;
}

/** Streamed for one Cast session: receiver messages, then a final close. */
export type DesktopCastEvent =
  | { type: 'message'; data: string }
  | { type: 'closed'; reason: string };

/**
 * Native Google Cast sender. It launches the same Zoff custom receiver that
 * Chrome and the mobile apps use.
 */
export interface DesktopCast {
  devices: () => Promise<DesktopCastDevice[]>;
  connect: (
    deviceId: string,
    onEvent: (event: DesktopCastEvent) => void,
  ) => Promise<DesktopCastSession>;
  /** A JSON message for the receiver's `urn:x-cast:com.vibez.cast` channel. */
  send: (message: string) => Promise<void>;
  disconnect: () => Promise<void>;
}

/** The Windows main window is the only surface that replaces the system frame. */
export interface WindowsTitleBar {
  install: () => Promise<void>;
  popup: (at: { x: number; y: number }) => Promise<void>;
  minimize: () => Promise<void>;
  isMaximized: () => Promise<boolean>;
  toggleMaximize: () => Promise<void>;
  close: () => Promise<void>;
}

interface ZoffDesktopBridge {
  readonly platform: string;
  readonly titleBar?: WindowsTitleBar;
  updateState: () => DesktopUpdateState;
  checkUpdate: () => Promise<void>;
  installUpdate: () => Promise<void>;
  readonly version: string;
  /** This version's CHANGELOG.md notes. */
  readonly releaseNotes: string;
  menu: (
    items: NativeMenuItem[],
    at?: { x: number; y: number },
  ) => Promise<string | null>;
  settings: () => Promise<DesktopSettings | null>;
  updateSettings: (
    patch: Partial<Omit<DesktopSettings, 'mediaKeysTrusted'>>,
  ) => Promise<DesktopSettings | null>;
  openAccessibilitySettings: () => Promise<void>;
  nowPlaying: (state: DesktopNowPlaying) => void;
  /** Tray window only: the playing window's latest state. */
  trayState?: () => Promise<DesktopNowPlaying | null>;
  /** Tray window only: control the playing window or open the main window. */
  trayCommand?: (command: DesktopPlaybackCommand) => Promise<void>;
  /** Tray window only: fit the popover window to its content. */
  trayResize?: (height: number) => Promise<void>;
  /**
   * open: pop the room's player out into the floating window.
   * close: close the floating window. return: from the floating window, bring
   * the main window back to its room.
   */
  floating: (
    action: 'open' | 'close' | 'return',
    roomId?: string,
  ) => Promise<void>;
  /**
   * Cinema mode: true takes the window fullscreen; false leaves fullscreen
   * only if cinema mode entered it.
   */
  cinema: (on: boolean) => Promise<void>;
  readonly cast?: DesktopCast;
}

declare global {
  interface Window {
    zoffDesktop?: ZoffDesktopBridge;
  }
}

/** The native desktop bridge; absent on the web and during SSR. */
export function desktopBridge(): ZoffDesktopBridge | null {
  return typeof window === 'undefined' ? null : (window.zoffDesktop ?? null);
}

/** Translate the compact key labels used throughout the desktop controls. */
export function desktopShortcut(keys: string): string {
  if (!desktopBridge()?.platform.startsWith('Win')) return keys;
  return Array.from(keys, (key) => {
    if (key === '⌘') return 'Ctrl';
    if (key === '⌥') return 'Alt';
    if (key === '⇧') return 'Shift';
    return key;
  }).join('+');
}

export const separator: NativeMenuItem = { type: 'separator' };

/**
 * Pops up a native menu under `anchor` (or at the pointer for context menus)
 * and resolves with the chosen item id.
 */
export async function popupMenu(
  items: NativeMenuItem[],
  anchor?: Element | { x: number; y: number } | null,
): Promise<string | null> {
  const bridge = desktopBridge();
  if (!bridge) return null;

  let at: { x: number; y: number } | undefined;
  if (anchor instanceof Element) {
    const rect = anchor.getBoundingClientRect();
    at = { x: rect.left, y: rect.bottom + 4 };
  } else if (anchor) {
    at = anchor;
  }

  const [, chosen] = await safeWrapAsync(bridge.menu(items, at));
  return chosen ?? null;
}

const PUBLIC_ORIGIN = 'https://zoff.me';

/**
 * The desktop app serves Zoff from localhost; links people share must point at
 * the public site instead.
 */
export function publicUrl(href: string): string {
  if (!desktopBridge()) return href;
  const [, url] = safeWrap(() => new URL(href));
  if (!url) return href;
  if (url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') return href;

  return `${PUBLIC_ORIGIN}${url.pathname}${url.search}${url.hash}`;
}

export async function copyText(text: string, message: string) {
  const [err] = await safeWrapAsync(navigator.clipboard.writeText(text));
  showToast(
    err ? 'Could not copy. Try again.' : message,
    err ? 'error' : 'success',
  );
}

/** The macOS Share menu (Messages, Mail, AirDrop…) for a link. */
export async function openShareMenu(
  url: string,
  anchor?: Element | null,
  extra: NativeMenuItem[] = [],
) {
  const chosen = await popupMenu(
    [
      { id: 'copy', label: 'Copy Link', accelerator: 'Shift+CmdOrCtrl+C' },
      { type: 'share', label: 'Share', url },
      ...extra,
    ],
    anchor,
  );
  if (chosen === 'copy') await copyText(url, 'Link copied');
  return chosen;
}
