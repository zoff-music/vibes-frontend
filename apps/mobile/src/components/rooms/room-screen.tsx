import type { PlaylistItem } from '@vibes/models';
import {
  classNames,
  getProviderItemUrl,
  restrictionLabel,
  safeWrapAsync,
  useRestrictionClock,
} from '@vibes/shared';
import { useMutation } from '@vibes/shared/use-request';
import {
  NativeExplicitBadge,
  NativeKeyboardAvoidingView,
  NativeProviderAttributionMark,
} from '@vibes/ui/native';
import { getRoomLabels } from '@vibes/ui/shared';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Share, Text, View } from 'react-native';
import {
  Button,
  Card,
  Copy,
  Empty,
  IconButton,
  Screen,
} from '@/components/native';
import { PlaybackProgress } from '@/components/playback-progress';
import { Queue } from '@/components/queue';
import { RoomGenerationProgress } from '@/components/room-generation-progress';
import {
  RoomPlayerSpace,
  type RoomPlayerSpaceHandle,
} from '@/components/room-player-space';
import { ScreenSafeArea as SafeAreaView } from '@/components/screen-safe-area';
import { Toast } from '@/components/toast';
import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';
import { useLivePosition } from '@/hooks/use-live-position';
import { useTabletLandscapeLayout } from '@/hooks/use-tablet-landscape-layout';
import {
  usePlaybackActions,
  usePlaybackSession,
  useRoomActions,
  useRoomSession,
} from '@/providers/app-provider';
import { useThemePreference } from '@/providers/theme-provider';
import { updatePlayback } from '@/requests/update-playback';
import { updateQueue } from '@/requests/update-queue';
import { CastButton } from './cast-button';
import { RoomChatPanel } from './room-chat-panel';

export function RoomScreen() {
  const {
    authoritativePlayback,
    hasLocalPlaybackPositionDrift,
    playback,
    playerEnabled,
    playerPreferenceLoaded,
  } = usePlaybackSession();
  const { members, room, roomId, playlistItems } = useRoomSession();
  const now = useRestrictionClock(members?.restrictions);
  const restricted = restrictionLabel(
    members?.restrictions?.find((item) => item.userId === room?.userId),
    now,
  );
  const { resetLocalPlayback, setLocalPlaying } = usePlaybackActions();
  const { leaveRoom, setError } = useRoomActions();
  const [{ resolvedScheme }] = useThemePreference();
  const router = useRouter();
  const tabletLayout = useTabletLandscapeLayout();
  const keyboardVisible = useKeyboardVisible();
  const { width } = tabletLayout;
  const compactRoomHeader = width < roomHeaderBreakpoint;
  const [notice, setNotice] = useState('');
  const playerSpaceRef = useRef<RoomPlayerSpaceHandle>(null);
  const [, submitPlayback] = useMutation(updatePlayback, {
    id: roomId,
  });
  const [, submitQueue] = useMutation(updateQueue, {
    id: roomId,
  });

  const current = playback?.currentPlaylistItem ?? null;
  const queuedPlaylistItems = current
    ? playlistItems.filter((playlistItem) => playlistItem.id !== current.id)
    : playlistItems;
  const livePosition = useLivePosition(
    playback?.positionMs ?? 0,
    playback?.isPlaying ?? false,
    current?.duration ?? 0,
    playback?.serverTimeMs,
  );
  const authoritativePosition = useLivePosition(
    authoritativePlayback?.positionMs ?? 0,
    authoritativePlayback?.isPlaying ?? false,
    authoritativePlayback?.currentPlaylistItem?.duration ?? 0,
    authoritativePlayback?.serverTimeMs,
  );
  const showsPlaybackReset =
    hasLocalPlaybackPositionDrift ||
    Math.abs(livePosition - authoritativePosition) >
      playbackResetPositionThresholdMs;

  if (!roomId || !room) {
    return (
      <Screen>
        <Empty>Join or create a room to get started.</Empty>
      </Screen>
    );
  }

  const hasHostPlaybackAuthority =
    room.mode === 'host' && Boolean(room.userId) && room.hostId === room.userId;
  const canControlPlayback = room.mode === 'server' || hasHostPlaybackAuthority;
  const canSkip =
    !restricted &&
    (canControlPlayback || room.isAdmin) &&
    (room.isAdmin || room.settings.skipAllowed);
  const labels = getRoomLabels(room.roomType);
  const emptyQueueMessage = room.isGenerating
    ? `Your ${labels.items} will appear here as the playlist is generated.`
    : `No ${labels.items} are queued yet.`;

  const sendAction = async (action: 'play' | 'pause') => {
    if (room.mode === 'server') {
      setLocalPlaying(action === 'play', livePosition);

      return;
    }

    if (!hasHostPlaybackAuthority) return;

    const result = await submitPlayback({
      intent: 'update',
      action,
    });

    if (result.error) setError(result.error);
  };

  const skip = async () => {
    const result = await submitPlayback({
      intent: 'skip',
    });

    if (result.data?.intent !== 'skip') {
      setError(result.error || 'Failed to skip. Please try again.');

      return;
    }

    const { response } = result.data;

    if (response?.skipped) {
      setNotice('Song skipped.');
    } else if (response?.alreadyVoted) {
      setNotice(
        `Skip vote already counted (${response.currentVotes}/${response.requiredVotes}).`,
      );
    } else if (response?.voted) {
      setNotice(
        `Skip vote added (${response.currentVotes}/${response.requiredVotes}).`,
      );
    }
  };

  const vote = async (playlistItem: PlaylistItem) => {
    const result = await submitQueue({
      intent: 'vote',
      playlistItemId: playlistItem.id,
    });

    if (result.error) setError(result.error);
  };

  const remove = async (playlistItem: PlaylistItem) => {
    const result = await submitQueue({
      intent: 'remove',
      playlistItemId: playlistItem.id,
    });

    if (result.error) setError(result.error);
  };

  const seek = async (positionMs: number) => {
    if (!hasHostPlaybackAuthority) return;

    const result = await submitPlayback({
      action: 'seek',
      intent: 'update',
      positionMs,
    });

    if (result.error) setError(result.error);
  };

  const leave = async () => {
    await leaveRoom();
    router.replace('/');
  };

  const share = async () => {
    const shareUrl = `https://zoff.me/${encodeURIComponent(room.id)}`;
    const [shareError] = await safeWrapAsync(
      Share.share({
        message: `Join ${room.name} on Zoff: ${shareUrl}`,
        title: `Join ${room.name} on Zoff`,
        url: shareUrl,
      }),
    );

    if (shareError) {
      setError('Could not open the share menu.');
    }
  };

  let playerSpacer = null;

  if (playerPreferenceLoaded && playerEnabled && !keyboardVisible) {
    let playerWidth = tabletLayout.isTabletPortrait
      ? tabletLayout.portraitPlayerWidth
      : width - 32;
    let height = Math.max(200, playerWidth / (16 / 9));

    if (tabletLayout.isTabletLandscape) {
      height = tabletLayout.playerHeight;
      playerWidth = tabletLayout.playerPaneWidth;
    }

    playerSpacer = (
      <RoomPlayerSpace
        ref={playerSpaceRef}
        width={playerWidth}
        height={height}
      />
    );
  }

  let roomDetails = null;

  if (room.isGenerating && !playerEnabled) {
    roomDetails = (
      <View
        className={classNames(
          'h-56 overflow-hidden border',
          'rounded-3xl border-accent/60 bg-mobile-card dark:bg-mobile-dark-card',
        )}
      >
        <RoomGenerationProgress />
      </View>
    );
  }

  if (!room.isGenerating) {
    const currentProviderUrl = current
      ? getProviderItemUrl(
          current.sourceType,
          current.sourceId,
          current.providerUrl,
        )
      : null;

    roomDetails = (
      <Card>
        <View className="flex-row items-center justify-between gap-2">
          <View className="min-w-0 flex-1 gap-1">
            <Copy muted>NOW PLAYING</Copy>
            {room.mode === 'host' && room.hostId === room.userId && (
              <Copy>You are hosting</Copy>
            )}
            <Text
              numberOfLines={1}
              className={classNames(
                'font-heading text-xl',
                'text-mobile-text dark:text-mobile-dark-text',
              )}
            >
              {current?.title ?? 'Nothing playing'}
            </Text>
            <Copy muted>{current?.publisher ?? ''}</Copy>
          </View>
          {current && (
            <NativeProviderAttributionMark
              provider={current.sourceType}
              scheme={resolvedScheme}
              title={current.title}
              {...(currentProviderUrl && { href: currentProviderUrl })}
            />
          )}
          {playerEnabled &&
            current &&
            showsPlaybackReset &&
            !(room.mode === 'host' && room.hostId === room.userId) && (
              <IconButton
                accessibilityLabel="Reset playback"
                feedback
                icon="reset"
                onPress={() => void resetLocalPlayback()}
              />
            )}
        </View>
        <View className="flex-row gap-2">
          {playerEnabled && (
            <View className="flex-1">
              <Button
                disabled={!canControlPlayback}
                feedback
                icon={playback?.isPlaying ? 'pause' : 'play'}
                label={playback?.isPlaying ? 'Pause' : 'Play'}
                tone="secondary"
                onPress={() =>
                  void sendAction(playback?.isPlaying ? 'pause' : 'play')
                }
              />
            </View>
          )}
          <View className="flex-1">
            <Button
              feedback
              icon="skip"
              label="Skip"
              disabled={!canSkip}
              tone="secondary"
              onPress={() => void skip()}
            />
          </View>
        </View>
        <PlaybackProgress
          duration={current?.duration ?? 0}
          onSeek={(position) => void seek(position)}
          position={authoritativePosition}
          seekable={
            playerEnabled && Boolean(current) && hasHostPlaybackAuthority
          }
        />

        <Toast
          message={room.generationError || notice}
          tone={!room.generationError ? 'info' : 'error'}
        />
      </Card>
    );
  }

  let content = (
    <>
      {playerSpacer}
      <RoomChatPanel
        roomId={roomId}
        count={queuedPlaylistItems.length}
        header={<View className="p-4">{roomDetails}</View>}
        chatHeader={
          <View className="gap-1 px-4 py-4">
            <Copy muted>NOW PLAYING</Copy>
            {room.mode === 'host' && room.hostId === room.userId && (
              <Copy>You are hosting</Copy>
            )}
            <Text
              numberOfLines={1}
              className="font-heading text-mobile-text dark:text-mobile-dark-text text-base"
            >
              {current?.title ?? 'Nothing playing'}
            </Text>
          </View>
        }
        renderQueue={(header, showHeading) => (
          <Queue
            header={header}
            showHeading={showHeading}
            emptyMessage={emptyQueueMessage}
            playlistItems={queuedPlaylistItems}
            {...(!restricted && {
              onVote: (playlistItem: PlaylistItem) => void vote(playlistItem),
            })}
            {...(room.isAdmin
              ? {
                  onDelete: (playlistItem: PlaylistItem) =>
                    void remove(playlistItem),
                }
              : {})}
          />
        )}
      />
    </>
  );

  if (tabletLayout.isTabletLandscape) {
    content = (
      <View className="min-h-0 flex-1 flex-row gap-4 px-4 pb-4">
        <View
          className="min-h-0 gap-4"
          style={{
            width: tabletLayout.playerPaneWidth,
          }}
        >
          {playerSpacer}
          {roomDetails}
        </View>
        <View
          className="min-h-0 overflow-hidden"
          style={{
            width: tabletLayout.playlistPaneWidth,
          }}
        >
          <RoomChatPanel
            roomId={roomId}
            count={queuedPlaylistItems.length}
            renderQueue={(header, showHeading) => (
              <Queue
                header={header}
                showHeading={showHeading}
                contained
                emptyMessage={emptyQueueMessage}
                playlistItems={queuedPlaylistItems}
                {...(!restricted && {
                  onVote: (playlistItem: PlaylistItem) =>
                    void vote(playlistItem),
                })}
                {...(room.isAdmin
                  ? {
                      onDelete: (playlistItem: PlaylistItem) =>
                        void remove(playlistItem),
                    }
                  : {})}
              />
            )}
          />
        </View>
      </View>
    );
  }

  if (tabletLayout.isTabletPortrait) {
    content = (
      <View
        className="min-h-0 flex-1 self-center"
        style={{
          width: tabletLayout.portraitContentWidth,
        }}
      >
        {content}
      </View>
    );
  }

  let roomHeader = (
    <View
      className={classNames(
        'flex-row items-center justify-between gap-3 self-stretch px-4 py-3',
        tabletLayout.isTablet && 'h-24 px-8',
      )}
    >
      <View className="min-w-0 flex-1 justify-center gap-0.5 overflow-hidden">
        <View className="flex-row items-center gap-2">
          <Copy muted>NOW IN</Copy>
          {room.flagged && <NativeExplicitBadge />}
        </View>
        <Text
          className={classNames(
            'min-w-0 font-heading text-3xl',
            'text-mobile-text dark:text-mobile-dark-text',
          )}
          ellipsizeMode="tail"
          numberOfLines={1}
        >
          {room.name}
        </Text>
      </View>
      <View className="shrink-0 flex-row items-center justify-end gap-2">
        <Button label="Leave" tone="secondary" onPress={() => void leave()} />
        <View
          className={classNames(
            'h-13 flex-row items-center gap-2 border px-4',
            'rounded-full border-mobile-border bg-mobile-card/90 dark:border-mobile-dark-border dark:bg-mobile-dark-card/90',
          )}
        >
          <View className={classNames('size-2', 'rounded-full bg-accent')} />
          <Copy>{room.userCount ?? 0}</Copy>
        </View>
        <IconButton
          accessibilityLabel="Share room"
          icon="share"
          onPress={() => void share()}
        />

        <CastButton />
      </View>
    </View>
  );

  if (compactRoomHeader) {
    roomHeader = (
      <View className="h-[76px] w-full flex-row items-center gap-3 px-4">
        <View className="min-w-0 flex-1 justify-center gap-0.5 overflow-hidden">
          <View className="shrink-0 flex-row items-center gap-2">
            <Copy muted>NOW IN</Copy>
            {room.flagged && <NativeExplicitBadge />}
            <View className={classNames('size-2', 'rounded-full bg-accent')} />
            <Copy muted>{room.userCount ?? 0}</Copy>
          </View>
          <Text
            className={classNames(
              'min-w-0 font-heading text-xl',
              'text-mobile-text dark:text-mobile-dark-text',
            )}
            ellipsizeMode="tail"
            numberOfLines={1}
          >
            {room.name}
          </Text>
        </View>
        <View className="shrink-0 flex-row items-center gap-2">
          <Button label="Leave" tone="secondary" onPress={() => void leave()} />
          <IconButton
            accessibilityLabel="Share room"
            icon="share"
            onPress={() => void share()}
          />

          <CastButton />
        </View>
      </View>
    );
  }

  return (
    <Screen gridPaused={playback?.isPlaying === false}>
      <View
        className={classNames(
          'self-center',
          !tabletLayout.isTabletPortrait && 'w-full',
        )}
        {...(tabletLayout.isTabletPortrait
          ? {
              style: {
                width: tabletLayout.portraitContentWidth,
              },
            }
          : {})}
      >
        <SafeAreaView edges={['top']}>{roomHeader}</SafeAreaView>
      </View>
      <NativeKeyboardAvoidingView
        className="min-h-0 flex-1"
        behavior="padding"
        onLayout={() => playerSpaceRef.current?.measure()}
      >
        {content}
      </NativeKeyboardAvoidingView>
    </Screen>
  );
}

const roomHeaderBreakpoint = 600;
const playbackResetPositionThresholdMs = 5_000;
