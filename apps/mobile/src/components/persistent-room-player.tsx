import { classNames, safeWrapAsync } from '@vibes/shared';
import { useRequest } from '@vibes/shared/use-request';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { usePathname } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { CastState, useCastState } from 'react-native-google-cast';
import { ProviderPlayer } from '@/components/provider-player';
import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';
import { useLivePosition } from '@/hooks/use-live-position';
import {
  usePlaybackActions,
  usePlaybackSession,
  useRoomActions,
  useRoomSession,
} from '@/providers/app-provider';
import { useRoomPlayerLayout } from '@/providers/room-player-layout-provider';
import { updatePlayback } from '@/requests/playback';

export function PersistentRoomPlayer() {
  const { playback, playbackResetVersion } = usePlaybackSession();
  const { room, roomId } = useRoomSession();
  const {
    observeLocalPlaybackPosition,
    setLocalPlaybackPosition,
    setLocalPlaying,
  } = usePlaybackActions();
  const { setError } = useRoomActions();
  const [, submit] = useRequest(updatePlayback, roomId);
  const castState = useCastState();
  const pathname = usePathname();
  const [{ active, frame }] = useRoomPlayerLayout();
  const keyboardVisible = useKeyboardVisible();
  const isCasting =
    castState === CastState.CONNECTING || castState === CastState.CONNECTED;
  const visible =
    pathname === '/' &&
    Boolean(room && roomId) &&
    active &&
    Boolean(frame) &&
    !isCasting &&
    !keyboardVisible;
  const livePositionMs = useLivePosition(
    playback?.positionMs ?? 0,
    playback?.isPlaying ?? false,
    playback?.currentPlaylistItem?.duration ?? 0,
    playback?.serverTimeMs,
  );

  if (!room || !roomId || !frame) return null;

  const hasAuthority = Boolean(room.userId) && room.hostId === room.userId;
  const update = async (
    action: 'play' | 'pause' | 'seek',
    positionMs?: number,
  ) => {
    const result = await submit({ id: roomId }, action, positionMs);
    if (result?.error) setError(result.error);
  };

  return (
    <View
      className={classNames(
        'absolute',
        visible && 'z-20 opacity-100',
        !visible && 'z-0 opacity-0',
      )}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
      pointerEvents={visible ? 'auto' : 'none'}
      style={{
        left: frame.x,
        top: frame.y,
        width: frame.width,
      }}
    >
      <ProviderPlayer
        horizontalMargin={0}
        availableWidth={frame.width}
        availableHeight={frame.height}
        isGenerating={room.isGenerating}
        roomType={room.roomType}
        onLocalPositionObserved={observeLocalPlaybackPosition}
        onLocalSeek={(positionMs) => {
          if (
            playback?.currentPlaylistItem?.sourceType !== 'soundcloud' ||
            room.mode === 'server'
          ) {
            setLocalPlaybackPosition(positionMs);

            return;
          }

          if (hasAuthority) void update('seek', positionMs);
        }}
        playback={playback}
        positionMs={livePositionMs}
        resetVersion={playbackResetVersion}
        playlistItem={playback?.currentPlaylistItem ?? null}
        suppressPlayback={isCasting}
        synchronizePosition={room.mode === 'host'}
        onLocalPlayingChange={(isPlaying) => {
          if (room.mode === 'server') {
            setLocalPlaying(isPlaying);

            return;
          }

          if (hasAuthority && playback?.isPlaying !== isPlaying)
            void update(isPlaying ? 'play' : 'pause');
        }}
      />
    </View>
  );
}

export function ActiveRoomKeepAwake() {
  useEffect(() => {
    void safeWrapAsync(activateKeepAwakeAsync('zoff-active-room'));

    return () => {
      void safeWrapAsync(deactivateKeepAwake('zoff-active-room'));
    };
  }, []);

  return null;
}
