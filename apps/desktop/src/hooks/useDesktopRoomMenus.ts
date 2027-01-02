import type { RoomV2 } from '@vibes/models';
import type { RoomPanel } from '@vibes/ui/shared';
import { getRoomLabels } from '@vibes/ui/shared';
import { copyText } from '@vibes/ui/web';
import { useEffect, useRef } from 'preact/hooks';
import { useInspectorTab } from '../components/room/DesktopInspectorToggles';
import { useDesktopUiStore } from '../stores/desktopUiStore';
import { openShareMenu, popupMenu, separator } from '../utils/desktopBridge';

interface DesktopRoomMenusOptions {
  enabled: boolean;
  room: RoomV2;
  isAdmin: boolean;
  shareUrl: string;
  open: (panel: RoomPanel) => void;
  onOpenAdminLogin: () => void;
  onOpenPartyScreen: () => void;
}

/**
 * Native menus for the room toolbar (Share, More) and the room commands from
 * the menu bar. Lives in the room so it can reach the share link and panels.
 */
export function useDesktopRoomMenus(options: DesktopRoomMenusOptions) {
  const latest = useRef(options);
  latest.current = options;
  const { select } = useInspectorTab(options.room.id);
  const selectRef = useRef(select);
  selectRef.current = select;
  const { enabled } = options;

  useEffect(() => {
    if (!enabled) return;

    const onMenu = async (event: Event) => {
      const detail = (event as CustomEvent<{ menu: string; anchor: Element }>)
        .detail;
      const current = latest.current;
      const labels = getRoomLabels(current.room.roomType);

      if (detail.menu === 'share') {
        const chosen = await openShareMenu(current.shareUrl, detail.anchor, [
          separator,
          { id: 'page', label: 'QR Code & Embed…' },
          { id: 'party', label: labels.presentation },
        ]);
        if (chosen === 'page') current.open('share');
        if (chosen === 'party') current.onOpenPartyScreen();
        return;
      }

      if (detail.menu === 'more') {
        const inspectorOpen = useDesktopUiStore.getState().inspectorOpen;
        const chosen = await popupMenu(
          [
            {
              id: 'settings',
              label: 'Room Settings…',
              accelerator: 'Shift+CmdOrCtrl+,',
            },
            ...(current.isAdmin
              ? []
              : [
                  {
                    id: 'admin',
                    label: current.room.hasPassword
                      ? 'Log In as Admin…'
                      : 'Set Admin Password…',
                  },
                ]),
            separator,
            { id: 'add', label: `${labels.add}…`, accelerator: 'CmdOrCtrl+K' },
            { id: 'party', label: labels.presentation },
            separator,
            {
              id: 'inspector',
              label: inspectorOpen ? 'Hide Inspector' : 'Show Inspector',
              accelerator: 'Alt+CmdOrCtrl+0',
            },
            { id: 'browser', label: 'Open in Browser' },
          ],
          detail.anchor,
        );
        if (chosen === 'settings') current.open('settings');
        if (chosen === 'admin') current.onOpenAdminLogin();
        if (chosen === 'add') current.open('add');
        if (chosen === 'party') current.onOpenPartyScreen();
        if (chosen === 'inspector') {
          useDesktopUiStore.getState().toggleInspector();
        }
        if (chosen === 'browser') window.open(current.shareUrl, '_blank');
      }
    };

    const onCommand = (event: Event) => {
      const command = (event as CustomEvent).detail;
      const current = latest.current;
      if (command === 'share') current.open('share');
      if (command === 'copy-link') {
        void copyText(current.shareUrl, 'Link copied');
      }
      if (command === 'inspector-queue') selectRef.current('queue');
      if (command === 'inspector-chat') selectRef.current('chat');
      if (command === 'inspector-people') selectRef.current('people');
    };

    const handleMenu = (event: Event) => void onMenu(event);
    window.addEventListener('zoff-room-menu', handleMenu);
    window.addEventListener('zoff-command', onCommand);
    return () => {
      window.removeEventListener('zoff-room-menu', handleMenu);
      window.removeEventListener('zoff-command', onCommand);
    };
  }, [enabled]);
}
