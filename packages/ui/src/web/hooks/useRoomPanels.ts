import { useCallback } from 'preact/hooks';
import type { RoomPanel } from '../../shared/roomPanel';

export function useRoomPanels(
  roomId: string,
  path: string,
  urlString: string,
  panel: RoomPanel,
  replace: (href: string) => void,
  minimized = false,
) {
  const chatOpen =
    !minimized && (path === 'chat' || Boolean(path?.startsWith('chat/')));
  const peopleOpen =
    !minimized && (path === 'people' || Boolean(path?.startsWith('people/')));
  const href = useCallback(
    (next: RoomPanel, preserveView = true) => {
      const url = new URL(urlString);
      let prefix = '';
      if (preserveView && next !== 'chat' && next !== 'people') {
        if (chatOpen) prefix = '/chat';
        else if (peopleOpen) prefix = '/people';
      }
      url.pathname = `/${encodeURIComponent(roomId)}${prefix}${next ? `/${next}` : ''}`;

      return `${url.pathname}${url.search}${url.hash}`;
    },
    [urlString, roomId, chatOpen, peopleOpen],
  );
  const open = useCallback(
    (next: RoomPanel, preserveView = true) => replace(href(next, preserveView)),
    [href, replace],
  );
  return { panel, open, href, chatOpen, peopleOpen };
}

export type RoomPanels = ReturnType<typeof useRoomPanels>;
