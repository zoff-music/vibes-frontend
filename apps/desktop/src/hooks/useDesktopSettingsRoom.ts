import type { RoomV2 } from '@vibes/models';
import { useRoomStore } from '@vibes/shared';
import {
  usePersistentPlayerStore,
  useRoomLibraryStore,
} from '@vibes/shared/room-library';
import type { SettingsRoom } from '@vibes/ui/web';
import { useDesktopUiStore } from '../stores/desktopUiStore';

export function useDesktopSettingsRoom(
  loaded?: RoomV2 | null,
): SettingsRoom | null {
  const floating = useDesktopUiStore((state) => state.floatingRoom);
  const playing = usePersistentPlayerStore((state) => state.activeRoomId);
  const id = floating?.id ?? playing;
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
