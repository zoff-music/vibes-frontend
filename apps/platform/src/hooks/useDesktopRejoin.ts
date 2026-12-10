import { useNavigate } from '@kasperrt/smolter/preact';
import { useEffect, useRef } from 'preact/compat';
import { useAutoRejoinStore } from '../stores/autoRejoinStore';
import { usePersistentPlayerStore } from '../stores/persistentPlayerStore';
import { getPreviousPath } from '../utils/navigationHistory';
import { readRoomReminder } from '../utils/roomReminder';

/**
 * Desktop opens on Library, not the web home page that offers a return. With
 * "Rejoin when you come back" on, a fresh main window (relaunch, or reopening
 * from the Dock after closing it) goes straight back to the last room.
 */
export function useDesktopRejoin(pathname: string) {
  const navigate = useNavigate();
  const attempted = useRef(false);

  useEffect(() => {
    if (attempted.current) return;
    attempted.current = true;

    if (pathname !== '/library' || getPreviousPath()) return;
    if (/ZoffFloating/.test(navigator.userAgent)) return;
    if (!useAutoRejoinStore.getState().enabled) return;
    if (usePersistentPlayerStore.getState().activeRoomId) return;

    const roomId = readRoomReminder();
    if (!roomId) return;

    void navigate(`/${encodeURIComponent(roomId)}`, { replace: true });
  }, [navigate, pathname]);
}
