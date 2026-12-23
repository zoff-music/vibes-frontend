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
  NativePressable as Pressable,
} from '@vibes/ui/native';
import { getRoomLabels } from '@vibes/ui/shared';
import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Platform, Share, Text, View } from 'react-native';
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
import { ZoffIcon } from '@/components/zoff-icon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';
import { useLivePosition } from '@/hooks/use-live-position';
import { useTabletLandscapeLayout } from '@/hooks/use-tablet-landscape-layout';
import {
  usePlaybackActions,
  usePlaybackSession,
  useRoomActions,
  useRoomSession,
} from '@/providers/app-provider';
import { useRoomLibrary } from '@/providers/room-library-provider';
import { useThemePreference } from '@/providers/theme-provider';
import { updatePlayback } from '@/requests/update-playback';
import { updateQueue } from '@/requests/update-queue';
import { filterQueueItems } from '@/utils/room-library';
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
  const [, { isFavourite, toggleFavourite }] = useRoomLibrary();
  const theme = useAppTheme();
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
  const [peopleTrigger, setPeopleTrigger] = useState(0);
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

  const favourite = isFavourite(room.id);
  const listenerCount = Math.max(
    room.userCount ?? 0,
    members?.members?.length ?? 0,
  );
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

  const toggleRoomFavourite = () => {
    toggleFavourite({
      id: room.id,
      name: room.name,
      roomType: room.roomType,
    });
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
        <View className="flex-row items-center gap-3">
          {!playerEnabled && current?.thumbnailUrl && (
            <View className="size-13 shrink-0 overflow-hidden rounded-lg bg-black">
              <ExpoImage
                cachePolicy="memory-disk"
                contentFit="cover"
                recyclingKey={current.id}
                source={current.thumbnailUrl}
                style={thumbnailImageStyle}
              />
            </View>
          )}
          <View className="min-w-0 flex-1 gap-0.5">
            {current && (
              <View className="flex-row items-center gap-2">
                <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs">
                  {playback?.isPlaying ? 'Now playing' : 'Paused'}
                </Text>
                {room.mode === 'host' && room.hostId === room.userId && (
                  <View className="bg-primary/15 rounded-full px-2 py-0.5">
                    <Text className="font-heading text-primary text-[10px]">
                      Host
                    </Text>
                  </View>
                )}
              </View>
            )}
            <Text
              numberOfLines={1}
              className={classNames(
                'font-heading text-lg font-bold',
                'text-mobile-text dark:text-mobile-dark-text',
              )}
            >
              {current?.title ?? 'Nothing playing'}
            </Text>
            {Boolean(current?.publisher) && (
              <Text
                numberOfLines={1}
                className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs"
              >
                {current?.publisher}
              </Text>
            )}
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
        <PlaybackProgress
          duration={current?.duration ?? 0}
          onSeek={(position) => void seek(position)}
          position={authoritativePosition}
          seekable={
            playerEnabled && Boolean(current) && hasHostPlaybackAuthority
          }
        />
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

        <Toast
          message={room.generationError || notice}
          tone={!room.generationError ? 'info' : 'error'}
        />
      </Card>
    );
  }

  const renderQueuePanel = (
    header: React.ReactElement,
    showHeading: boolean,
    queueFilter: string,
    contained = false,
  ) => {
    const filteredItems = filterQueueItems(queuedPlaylistItems, queueFilter);
    const filteredEmpty = queueFilter.trim()
      ? `No ${labels.items} matching "${queueFilter.trim()}".`
      : emptyQueueMessage;

    return (
      <Queue
        header={header}
        showHeading={showHeading}
        {...(contained && { contained: true })}
        emptyMessage={filteredEmpty}
        playlistItems={filteredItems}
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
    );
  };

  let content = (
    <>
      {playerSpacer}
      <RoomChatPanel
        roomId={roomId}
        count={queuedPlaylistItems.length}
        peopleTrigger={peopleTrigger}
        header={<View className="px-4 pt-2 pb-3">{roomDetails}</View>}
        chatHeader={
          <View className="gap-0.5 px-4 py-3">
            <Copy muted>NOW PLAYING</Copy>
            <Text
              numberOfLines={1}
              className="font-heading text-mobile-text dark:text-mobile-dark-text text-base font-bold"
            >
              {current?.title ?? 'Nothing playing'}
            </Text>
          </View>
        }
        renderQueue={(header, showHeading, queueFilter) =>
          renderQueuePanel(header, showHeading, queueFilter, false)
        }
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
            peopleTrigger={peopleTrigger}
            renderQueue={(header, showHeading, queueFilter) =>
              renderQueuePanel(header, showHeading, queueFilter, true)
            }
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
        tabletLayout.isTablet && 'px-6',
        Platform.OS === 'ios' && tabletLayout.isTablet && 'pt-14 pb-3',
      )}
    >
      <View className="min-w-0 flex-1 flex-row items-center gap-3 overflow-hidden">
        <IconButton
          accessibilityLabel="Leave room"
          icon="back"
          onPress={() => void leave()}
        />
        <View className="min-w-0 flex-1 gap-0.5">
          <View className="flex-row items-center gap-2">
            <View
              className={classNames(
                'rounded-full px-2 py-0.5',
                room.roomType === 'WATCH' ? 'bg-accent/15' : 'bg-primary/15',
              )}
            >
              <Text
                className={classNames(
                  'font-heading text-[10px]',
                  room.roomType === 'WATCH' ? 'text-accent' : 'text-primary',
                )}
              >
                {room.roomType === 'WATCH' ? 'Watch' : 'Music'}
              </Text>
            </View>
            {room.flagged && <NativeExplicitBadge />}
          </View>
          <Text
            className="font-heading text-mobile-text dark:text-mobile-dark-text min-w-0 text-2xl font-bold"
            ellipsizeMode="tail"
            numberOfLines={1}
          >
            {room.name}
          </Text>
        </View>
      </View>
      <View className="shrink-0 flex-row items-center justify-end gap-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${listenerCount} ${listenerCount === 1 ? labels.participant : labels.participants}. Open People`}
          onPress={() => setPeopleTrigger((count) => count + 1)}
          className="border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card min-h-touch flex-row items-center gap-2 rounded-full border px-3.5 active:opacity-75"
        >
          <View className="bg-accent size-2 rounded-full" />
          <Text className="font-heading text-mobile-text dark:text-mobile-dark-text text-sm">
            {listenerCount}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            favourite ? 'Remove room from favourites' : 'Add room to favourites'
          }
          accessibilityState={{ selected: favourite }}
          onPress={toggleRoomFavourite}
          className={classNames(
            'size-touch items-center justify-center rounded-full border active:opacity-75',
            favourite && 'border-primary/40 bg-primary/15',
            !favourite &&
              'border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card',
          )}
        >
          <ZoffIcon
            color={favourite ? theme.pink : theme.text}
            name={favourite ? 'favouriteFilled' : 'favourite'}
            size={18}
          />
        </Pressable>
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
      <View className="h-[68px] w-full flex-row items-center gap-2.5 px-4">
        <IconButton
          accessibilityLabel="Leave room"
          icon="back"
          onPress={() => void leave()}
        />
        <View className="min-w-0 flex-1 justify-center gap-0.5 overflow-hidden">
          <View className="flex-row items-center gap-1.5">
            <Text
              className="font-heading text-mobile-text dark:text-mobile-dark-text min-w-0 shrink text-lg font-bold"
              ellipsizeMode="tail"
              numberOfLines={1}
            >
              {room.name}
            </Text>
            {room.flagged && <NativeExplicitBadge />}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${listenerCount} ${listenerCount === 1 ? labels.participant : labels.participants}. Open People`}
            onPress={() => setPeopleTrigger((count) => count + 1)}
            className="flex-row items-center gap-1.5 self-start active:opacity-70"
          >
            <View className="bg-accent size-1.5 rounded-full" />
            <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs">
              {listenerCount}{' '}
              {listenerCount === 1 ? labels.participant : labels.participants} ·{' '}
              {room.roomType === 'WATCH' ? 'Watch' : 'Music'}
            </Text>
          </Pressable>
        </View>
        <View className="shrink-0 flex-row items-center gap-1.5">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              favourite
                ? 'Remove room from favourites'
                : 'Add room to favourites'
            }
            accessibilityState={{ selected: favourite }}
            onPress={toggleRoomFavourite}
            className={classNames(
              'size-touch items-center justify-center rounded-full border active:opacity-75',
              favourite && 'border-primary/40 bg-primary/15',
              !favourite &&
                'border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card',
            )}
          >
            <ZoffIcon
              color={favourite ? theme.pink : theme.text}
              name={favourite ? 'favouriteFilled' : 'favourite'}
              size={18}
            />
          </Pressable>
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
    <Screen>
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
const thumbnailImageStyle = {
  height: '100%' as const,
  width: '100%' as const,
};
