import type { RoomLoaderData } from '../loader';
import { loadAddToQueueModal } from './preloadQueueModal';

export type RoomPanel =
  | ''
  | 'add'
  | 'settings'
  | 'settings/device'
  | 'remote'
  | 'chat'
  | 'people'
  | 'share'
  | 'share/embed'
  | 'cast';

let activeRoomData: RoomLoaderData | undefined;

// Only the mounted room owns this reference; this is not a room-data cache.
export function retainRoomData(data: RoomLoaderData) {
  activeRoomData = data;

  return () => {
    if (activeRoomData === data) activeRoomData = undefined;
  };
}

export function getRetainedRoomData(id: string) {
  return activeRoomData?.room.id === id ? activeRoomData : undefined;
}

export function roomPanel(value = ''): RoomPanel {
  if (value.startsWith('chat/')) value = value.slice(5);
  else if (value.startsWith('people/')) value = value.slice(7);
  if (
    value === '' ||
    value === 'add' ||
    value === 'settings' ||
    value === 'settings/device' ||
    value === 'remote' ||
    value === 'chat' ||
    value === 'people' ||
    value === 'share' ||
    value === 'share/embed' ||
    value === 'cast'
  )
    return value;

  throw new Response('Not found', { status: 404 });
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
      await import('../../../components/cast/DeviceSelector');
      break;
  }
}
