import type { RoomSessionData } from '@vibes/models';
import { parseRoomPanel, type RoomPanel } from '@vibes/ui/shared';
import { loadAddToQueueModal } from './preloadQueueModal';

let activeRoomData: RoomSessionData | undefined;

// Only the mounted room owns this reference; this is not a room-data cache.
export function retainRoomData(data: RoomSessionData) {
  activeRoomData = data;

  return () => {
    if (activeRoomData === data) activeRoomData = undefined;
  };
}

export function getRetainedRoomData(id: string) {
  return activeRoomData?.room.id === id ? activeRoomData : undefined;
}

export function roomPanel(value?: string): RoomPanel {
  const panel = parseRoomPanel(value);
  if (panel === null) throw new Response('Not found', { status: 404 });
  return panel;
}

export async function loadRoomPanel(panel: RoomPanel) {
  switch (panel) {
    case 'add':
      await loadAddToQueueModal();
      break;
    case 'settings':
      await import('../components/RoomSettingsMenu');
      break;
    case 'settings/device':
      await Promise.all([
        import('../components/RoomSettingsMenu'),
        import('../../../components/profile/ProfileSettingsModal'),
      ]);
      break;
    case 'remote':
      await import('../../../components/remote/RemoteControlDialog');
      break;
    case 'share/embed':
      await Promise.all([
        import('../components/RoomSharePanel'),
        import('../components/EmbedSharePanel'),
      ]);
      break;
    case 'share':
      await import('../components/RoomSharePanel');
      break;
    case 'chat':
      await import('@vibes/ui/web/components/ChatConversation');
      break;
    case 'cast':
      await import('@vibes/ui/web/components/DeviceSelector');
      break;
  }
}
