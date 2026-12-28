import type { RoomV2 } from '@vibes/models';
import { useRoomStore } from '@vibes/shared';
import type { SettingsRoom } from '@vibes/ui/web';
import { useDesktopUiStore } from '../stores/desktopUiStore';
import { usePersistentPlayerStore } from '../stores/persistentPlayerStore';
import { useRoomLibraryStore } from '../stores/roomLibraryStore';

export function useDesktopSettingsRoom(
  loaded?: RoomV2 | null,
  fallbackId?: string,
): SettingsRoom | null {
  const floating = useDesktopUiStore((state) => state.floatingRoom);
  const playing = usePersistentPlayerStore((state) => state.activeRoomId);
  const id = floating?.id ?? playing ?? fallbackId;
  const known = useRoomStore((state) =>
    state.room?.id === id ? state.room : null,
  );
  const saved = useRoomLibraryStore((state) =>
    state.rooms.find((entry) => entry.id === id),
  );

  if (!id) return null;

  const current = loaded?.id === id ? loaded : null;
  return {
    id,
    name: current?.name ?? known?.name ?? floating?.name ?? saved?.name ?? id,
    roomType:
      current?.roomType ?? known?.roomType ?? saved?.roomType ?? 'MUSIC',
  };
}
