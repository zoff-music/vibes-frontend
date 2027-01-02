import { useRoomEventsV3 } from '@vibes/api';
import type {
  PlaybackStateV2,
  PlaylistItem,
  PlaylistItemIdUpdate,
  PlaylistItemPositionUpdate,
  RoomGenerationUpdate,
  RoomHostUpdate,
  RoomMembers,
  RoomV2,
} from '@vibes/models';
import { synchronizeServerClock } from '@vibes/shared';
import {
  type Dispatch,
  type RefObject,
  type SetStateAction,
  useCallback,
  useMemo,
  useState,
} from 'react';
import { useToast } from '@/components/toast';
import { mobileApiV3 } from '@/lib/api';
import {
  filterMobilePlaylistItems,
  isMobileProvider,
  normalizeMobilePlayback,
  normalizeMobileRoom,
  positionMobilePlaylistItem,
} from '@/lib/mobile-content';

interface RoomPresence {
  id: string;
  members: RoomMembers;
}

interface MobileRoomEventOptions {
  roomId: string;
  room: RoomV2 | null;
  pendingGeneratedRoomRef: RefObject<string>;
  applyPlaybackUpdate: (playback: PlaybackStateV2) => void;
  applyRoomUpdate: (room: RoomV2) => void;
  setPlaylistItems: Dispatch<SetStateAction<PlaylistItem[]>>;
  setRoom: Dispatch<SetStateAction<RoomV2 | null>>;
}

export function useMobileRoomEvents({
  roomId,
  room,
  pendingGeneratedRoomRef,
  applyPlaybackUpdate,
  applyRoomUpdate,
  setPlaylistItems,
  setRoom,
}: MobileRoomEventOptions) {
  const { showToast } = useToast();
  const [presence, setPresence] = useState<RoomPresence | null>(null);
  const handleUsersUpdate = useCallback(
    (count: number) => {
      setRoom((currentRoom) => {
        if (!currentRoom) return currentRoom;

        return { ...currentRoom, userCount: count };
      });
    },
    [setRoom],
  );

  const handleGenerationUpdate = useCallback(
    (update: RoomGenerationUpdate) => {
      setRoom((currentRoom) => {
        if (!currentRoom) return currentRoom;

        if (update.status === 'generating') {
          return {
            ...currentRoom,
            generationError: undefined,
            isGenerating: true,
          };
        }

        if (update.status === 'failed') {
          return {
            ...currentRoom,
            generationError:
              update.error ?? 'Playlist generation could not be completed.',
            isGenerating: false,
          };
        }

        return {
          ...currentRoom,
          generationError: undefined,
          isGenerating: false,
        };
      });

      if (update.status !== 'generating') {
        pendingGeneratedRoomRef.current = '';
      }
    },
    [pendingGeneratedRoomRef, setRoom],
  );

  const roomEventCallbacks = useMemo(
    () => ({
      onConnected: synchronizeServerClock,
      onGenerationUpdate: handleGenerationUpdate,
      onHostUpdate: ({ userId, message }: RoomHostUpdate) => {
        if (!room || room.hostId === userId) return;

        setRoom((currentRoom) =>
          currentRoom ? { ...currentRoom, hostId: userId } : null,
        );
        showToast(
          userId && userId === room.userId
            ? 'Host left, you are the new host.'
            : message,
        );
      },
      onPlaybackUpdate: (nextPlayback: PlaybackStateV2) =>
        applyPlaybackUpdate(normalizeMobilePlayback(nextPlayback)),
      onRoomUpdate: (next: RoomV2) =>
        applyRoomUpdate(normalizeMobileRoom(next)),
      onPlaylistItemAdded: (playlistItem: PlaylistItem) => {
        if (!isMobileProvider(playlistItem.sourceType)) return;

        setPlaylistItems((current) => {
          if (current.some((item) => item.id === playlistItem.id))
            return current;

          return [...current, playlistItem];
        });
      },
      onPlaylistItemRemoved: ({ id }: PlaylistItemIdUpdate) => {
        setPlaylistItems((current) =>
          current.filter((playlistItem) => playlistItem.id !== id),
        );
      },
      onPlaylistItemUpdated: ({
        playlistItem,
        position,
      }: PlaylistItemPositionUpdate) => {
        setPlaylistItems((current) =>
          positionMobilePlaylistItem(current, playlistItem, position),
        );
      },
      onPlaylistItemsUpdate: (nextPlaylistItems: PlaylistItem[]) =>
        setPlaylistItems(filterMobilePlaylistItems(nextPlaylistItems)),
      onMembersUpdate: (members: RoomMembers) =>
        setPresence({ id: roomId, members }),
      onUsersUpdate: handleUsersUpdate,
    }),
    [
      applyPlaybackUpdate,
      applyRoomUpdate,
      handleGenerationUpdate,
      handleUsersUpdate,
      roomId,
      room,
      setPlaylistItems,
      setRoom,
      showToast,
    ],
  );

  useRoomEventsV3(roomId || undefined, roomEventCallbacks, mobileApiV3);

  return presence?.id === roomId ? presence.members : undefined;
}
