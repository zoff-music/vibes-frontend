import type { RoomV2 } from '@vibes/models';
import { useEffect, useState } from 'react';
import { Modal } from 'react-native';
import { SearchSheet } from '@/components/search-sheet';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useRoomActions, useRoomSession } from '@/providers/app-provider';
import {
  type ControllerTarget,
  loadControllerTarget,
} from '@/requests/load-controller-target';

interface AddPlaylistItemSheetProps {
  onClose: () => void;
  visible: boolean;
}

export function AddPlaylistItemSheet({
  onClose,
  visible,
}: AddPlaylistItemSheetProps) {
  const theme = useAppTheme();
  const { controllerRemote, room, playlistItems } = useRoomSession();
  const { refresh } = useRoomActions();
  const roomId = controllerRemote?.roomId ?? room?.id ?? '';
  const remoteId = controllerRemote?.id;
  const client = controllerRemote?.client;
  const [target, setTarget] = useState<ControllerTarget | null>(null);
  const [targetError, setTargetError] = useState('');

  useEffect(() => {
    if (!visible || !client || !roomId) return;
    const request = new AbortController();
    setTarget(null);
    setTargetError('');
    void loadControllerTarget({
      client,
      roomId,
      signal: request.signal,
    }).then((next) => {
      if (request.signal.aborted) return;
      if (!next)
        setTargetError(
          'Could not load the controlled room. Reopen Add to retry.',
        );
      setTarget(next);
    });
    return () => request.abort();
  }, [client, roomId, visible]);

  const currentTarget =
    target && target.room.id === roomId && target.client === client
      ? target
      : null;
  const targetRoom = controllerRemote ? currentTarget?.room : room;
  const targetPlaylistItemCount = controllerRemote
    ? (currentTarget?.playlistItemCount ?? 0)
    : playlistItems.length;

  if (!roomId) return null;

  const generationUnavailableReason = generationLimit(
    targetRoom ?? null,
    targetPlaylistItemCount,
    targetError,
  );
  const refreshSession = async () => {
    if (!controllerRemote) await refresh();
  };

  return (
    <Modal
      animationType="slide"
      backdropColor={theme.background}
      presentationStyle="pageSheet"
      supportedOrientations={[
        'portrait',
        'portrait-upside-down',
        'landscape',
        'landscape-left',
        'landscape-right',
      ]}
      visible={visible}
      onRequestClose={onClose}
    >
      <SearchSheet
        key={`${remoteId ?? ''}:${roomId}`}
        room={targetRoom ?? null}
        generationUnavailableReason={generationUnavailableReason}
        {...(client && { controller: client })}
        onClose={onClose}
        onUpdated={refreshSession}
      />
    </Modal>
  );
}

function generationLimit(
  room: RoomV2 | null,
  count: number,
  loadError: string,
) {
  if (!room) return loadError || 'Loading room details…';
  if (room.hasPassword && !room.isAdmin)
    return 'Log in as room admin to fill this playlist.';
  const cutoff = room.roomGenerationMaxExistingPlaylistItems + 1;
  if (count >= cutoff)
    return `AI fill is unavailable when the room has ${cutoff} items or more.`;
  if (room.isGenerating) return 'A playlist is already being generated.';
  if (room.generationCount >= room.roomGenerationMaxDailyCount)
    return `This room has used its ${room.roomGenerationMaxDailyCount} playlist generations for the day.`;
  return '';
}
