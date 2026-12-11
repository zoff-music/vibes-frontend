import { safeWrap, showToast } from '@vibes/shared';
import { useAutoRejoinStore } from '../stores/autoRejoinStore';
import { readRoomReminder } from './roomReminder';

const STARTING_KEY = 'zoff-desktop-starting';
/** A window that still runs this long after it opened has started fine. */
const STARTED_MS = 5_000;

interface DesktopStartInput {
  pathname: string;
  search: string;
  rejoin: boolean;
  roomId: string | null;
}

/**
 * The room a fresh desktop window opens in: the last one, with "Rejoin when
 * you come back" on, when the window would otherwise open on Library.
 */
export function rejoinPath({
  pathname,
  search,
  rejoin,
  roomId,
}: DesktopStartInput) {
  if (!rejoin || !roomId || pathname !== '/library' || search !== '') {
    return null;
  }
  return `/${encodeURIComponent(roomId)}`;
}

/**
 * Runs before the desktop app mounts and picks the page it opens on.
 * Rejoining by navigating after the first render raced the Library page that
 * was still opening and froze the window. If the last start never finished,
 * or the app asks for a safe start (`?safe`), it opens on Library instead.
 */
export function startDesktopWindow() {
  if (/ZoffFloating|ZoffTray/.test(navigator.userAgent)) return;

  const url = new URL(location.href);
  const safe = url.searchParams.has('safe');
  url.searchParams.delete('safe');
  const [, starting] = safeWrap(() => localStorage.getItem(STARTING_KEY));
  const [, rejoinSetting] = safeWrap(() =>
    localStorage.getItem('zoff-auto-rejoin'),
  );
  safeWrap(() => localStorage.setItem(STARTING_KEY, '1'));
  window.setTimeout(
    () => safeWrap(() => localStorage.removeItem(STARTING_KEY)),
    STARTED_MS,
  );
  // On by default on desktop, as Settings › Restore Defaults sets it.
  if (rejoinSetting === null) useAutoRejoinStore.getState().setEnabled(true);

  const path = rejoinPath({
    pathname: url.pathname,
    search: url.search,
    rejoin: useAutoRejoinStore.getState().enabled,
    roomId: readRoomReminder(),
  });
  if (path && safe) {
    showToast(
      'Zoff stopped responding, so it reopened in your Library.',
      'info',
    );
  } else if (path && starting === '1') {
    showToast(
      'Zoff did not finish opening last time, so it started in your Library.',
      'info',
    );
  }
  const next =
    path && !safe && starting !== '1'
      ? path
      : `${url.pathname}${url.search}${url.hash}`;
  if (next !== `${location.pathname}${location.search}${location.hash}`) {
    history.replaceState(history.state, '', next);
  }
}
