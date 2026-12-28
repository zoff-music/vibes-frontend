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
  const controllerToken = controllerRemote?.controllerToken;
  const [target, setTarget] = useState<ControllerTarget | null>(null);
  const [targetError, setTargetError] = useState('');

  useEffect(() => {
    if (!visible || !controllerToken || !remoteId || !roomId) return;
    const request = new AbortController();
    setTarget(null);
    setTargetError('');
    void loadControllerTarget({
      controllerToken,
      remoteId,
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
  }, [controllerToken, remoteId, roomId, visible]);

  const currentTarget =
    target && target.room.id === roomId && target.remoteId === remoteId
      ? target
      : null;
  const targetRoom = controllerRemote ? currentTarget?.room : room;
  const targetPlaylistItemCount = controllerRemote
    ? (currentTarget?.playlistItemCount ?? 0)
    : playlistItems.length;

  if (!roomId) return null;

  const hasGenerationPermission =
    Boolean(targetRoom) &&
    (!targetRoom?.hasPassword || Boolean(targetRoom.isAdmin));
  const playlistItemCountCutoff =
    (targetRoom?.roomGenerationMaxExistingPlaylistItems ?? 0) + 1;
  const isAbovePlaylistItemLimit =
    targetPlaylistItemCount >= playlistItemCountCutoff;
  const isAboveDailyLimit =
    (targetRoom?.generationCount ?? 0) >=
    (targetRoom?.roomGenerationMaxDailyCount ?? 0);
  let generationUnavailableReason = '';

  if (!targetRoom) {
    generationUnavailableReason = targetError || 'Loading room details…';
  }

  if (targetRoom && !hasGenerationPermission) {
    generationUnavailableReason = 'Log in as room admin to fill this playlist.';
  }

  if (targetRoom && hasGenerationPermission && isAbovePlaylistItemLimit) {
    generationUnavailableReason = `AI fill is unavailable when the room has ${playlistItemCountCutoff} items or more.`;
  }

  if (
    targetRoom &&
    hasGenerationPermission &&
    !isAbovePlaylistItemLimit &&
    targetRoom.isGenerating
  ) {
    generationUnavailableReason = 'A playlist is already being generated.';
  }

  if (
    targetRoom &&
    hasGenerationPermission &&
    !isAbovePlaylistItemLimit &&
    !targetRoom.isGenerating &&
    isAboveDailyLimit
  ) {
    generationUnavailableReason = `This room has used its ${targetRoom.roomGenerationMaxDailyCount} playlist generations for the day.`;
  }

  const canGenerate = Boolean(targetRoom) && !generationUnavailableReason;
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
        {...(!targetRoom && {
          roomDetailsMessage: generationUnavailableReason,
        })}
        roomType={targetRoom?.roomType ?? 'MUSIC'}
        canGenerate={canGenerate}
        generationUnavailableReason={generationUnavailableReason}
        playlistImportAllowed={targetRoom?.settings.playlistImport ?? false}
        providersOverride={targetRoom?.settings.enabledSources ?? []}
        roomIdOverride={roomId}
        {...(controllerRemote
          ? {
              remoteCredentials: {
                controllerToken: controllerRemote.controllerToken,
                remoteId: controllerRemote.id,
              },
            }
          : {})}
        onAdded={refreshSession}
        onClose={onClose}
        onGenerated={refreshSession}
      />
    </Modal>
  );
}
