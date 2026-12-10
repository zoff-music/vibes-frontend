import { classNames } from '@vibes/shared';
import {
  NativeButton,
  NativeExplicitBadge,
  NativeIcon,
  NativeProviderAttributionMark,
  NativeQrCode,
} from '@vibes/ui/native';
import {
  formatPlaybackSeconds,
  getQueueRemainderLabel,
  getRoomLabels,
  voteIcon,
} from '@vibes/ui/shared';
import { Image } from 'expo-image';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  type LayoutChangeEvent,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { PlaybackStatus } from '@/components/playback-status';
import { ProviderSurface } from '@/components/provider-surface';
import { useGenerationMessage } from '@/hooks/use-generation-message';
import type { TvSessionActions, TvSessionState } from '@/hooks/use-tv-session';

interface RoomScreenProps {
  session: TvSessionState;
  sessionActions: TvSessionActions;
}

export function RoomScreen({ session, sessionActions }: RoomScreenProps) {
  const roomType = session.room?.roomType ?? 'MUSIC';
  const labels = getRoomLabels(roomType);
  const { height, width } = useWindowDimensions();
  const compact = width <= compactScreenWidth || height <= compactScreenHeight;
  const queueTrackHeight = compact
    ? compactQueueTrackHeight
    : defaultQueueTrackHeight;
  const queueTrackGap = compact ? compactQueueTrackGap : defaultQueueTrackGap;
  const [queueHeight, setQueueHeight] = useState(0);
  const isGenerating = Boolean(session.room?.isGenerating);
  const generationMessage = useGenerationMessage(isGenerating);
  const currentPlaylistItem = session.playback.currentPlaylistItem;
  const queuedPlaylistItems = currentPlaylistItem
    ? session.playlistItems.filter(
        (playlistItem) => playlistItem.id !== currentPlaylistItem.id,
      )
    : session.playlistItems;
  const visibleQueueLength = Math.max(
    0,
    Math.floor(
      (queueHeight + queueTrackGap) / (queueTrackHeight + queueTrackGap),
    ),
  );
  const joinUrl = `https://zoff.me/${encodeURIComponent(session.roomId)}`;
  const displayedListeners =
    session.listenerCount || session.room?.userCount || 0;
  const queueRemainderLabel = getQueueRemainderLabel(
    queuedPlaylistItems.length,
    visibleQueueLength,
  );
  const handleQueueLayout = useCallback((event: LayoutChangeEvent) => {
    setQueueHeight(event.nativeEvent.layout.height);
  }, []);

  let player = (
    <ProviderSurface
      isPlaying={session.playback.isPlaying}
      playbackKey={session.playback.updatedAt}
      positionMs={session.playback.positionMs}
      playlistItem={currentPlaylistItem}
    />
  );

  if (isGenerating && !currentPlaylistItem) {
    player = (
      <View className="bg-tv-surface flex-1 items-center justify-center gap-3">
        <ActivityIndicator color="#22c7e8" size="large" />
        <Text className="font-heading text-tv-text text-2xl">
          {generationMessage}
        </Text>
        <Text className="font-heading text-tv-muted text-lg">
          Your {labels.items} will appear here automatically.
        </Text>
      </View>
    );
  }

  return (
    <View
      className={classNames('flex-1 flex-row gap-4', compact ? 'p-4' : 'p-6')}
    >
      <View className="border-tv-border bg-tv-card min-w-0 flex-[2.1] overflow-hidden rounded-3xl border">
        <View className="min-h-0 flex-1 bg-black">{player}</View>
        <View className="border-tv-border border-t bg-black/95 px-6 py-4">
          <View className="flex-row items-center gap-3.5">
            {currentPlaylistItem?.thumbnailUrl && (
              <View
                className={classNames(
                  'border-tv-border shrink-0 overflow-hidden rounded-lg border bg-black',
                  compact ? 'size-12' : 'size-14',
                )}
              >
                <Image
                  cachePolicy="memory-disk"
                  contentFit="cover"
                  recyclingKey={currentPlaylistItem.id}
                  source={currentPlaylistItem.thumbnailUrl}
                  style={thumbnailImageStyle}
                />
              </View>
            )}
            <View className="min-w-0 flex-1">
              <Text
                className="font-heading text-tv-text text-xl font-bold"
                numberOfLines={1}
              >
                {currentPlaylistItem?.title ?? 'Nothing playing'}
              </Text>
              <Text
                className="font-heading text-tv-muted mt-0.5 text-sm"
                numberOfLines={1}
              >
                {currentPlaylistItem?.publisher ?? 'Waiting for the room queue'}
              </Text>
            </View>
            {currentPlaylistItem && (
              <NativeProviderAttributionMark
                provider={currentPlaylistItem.sourceType}
                scheme="dark"
                size={compact ? 'default' : 'lg'}
                title={currentPlaylistItem.title}
              />
            )}
          </View>
          <PlaybackStatus
            durationSeconds={currentPlaylistItem?.duration ?? 0}
            hasRoom={Boolean(session.roomId)}
          />
        </View>
      </View>

      <View className="border-tv-border bg-tv-card min-w-0 flex-1 rounded-3xl border p-4">
        <View className="border-tv-border mb-3 gap-3 border-b pb-3.5">
          <View className="flex-row items-start justify-between gap-2">
            <View className="min-w-0 flex-1 gap-1">
              <View className="flex-row items-center gap-2">
                <View
                  className={classNames(
                    'rounded-full px-2.5 py-0.5',
                    roomType === 'WATCH' ? 'bg-accent/20' : 'bg-primary/20',
                  )}
                >
                  <Text
                    className={classNames(
                      'font-heading text-xs',
                      roomType === 'WATCH' ? 'text-accent' : 'text-primary',
                    )}
                  >
                    {roomType === 'WATCH' ? 'Watch' : 'Music'}
                  </Text>
                </View>
                {session.room?.flagged && <NativeExplicitBadge />}
              </View>
              <Text
                className="font-heading text-tv-text text-xl font-bold"
                numberOfLines={1}
              >
                {session.room?.name}
              </Text>
            </View>
            <NativeButton
              shape="pill"
              className="h-11 min-h-0 px-4"
              label="Leave"
              onPress={sessionActions.leaveRoom}
              tone="secondary"
            />
          </View>

          <View className="flex-row items-center justify-between gap-2">
            <Text className="font-heading text-tv-muted text-xs uppercase">
              Up Next ({queuedPlaylistItems.length})
            </Text>
            <View className="border-accent/30 bg-tv-surface flex-row items-center gap-1.5 rounded-full border px-3 py-1">
              <View className="bg-accent size-2 rounded-full" />
              <Text className="font-heading text-tv-text text-xs">
                {displayedListeners}{' '}
                {displayedListeners === 1
                  ? labels.participant
                  : labels.participants}
              </Text>
            </View>
          </View>
        </View>

        <View
          className="min-h-0 flex-1 overflow-hidden"
          onLayout={handleQueueLayout}
        >
          {queuedPlaylistItems.length === 0 && (
            <View className="border-tv-border h-full items-center justify-center rounded-3xl border">
              <Text className="font-heading text-tv-muted text-sm">
                The queue is empty
              </Text>
            </View>
          )}
          {queuedPlaylistItems.length > 0 && (
            <View className="h-full">
              <View
                className={classNames(
                  compact && 'gap-1.5',
                  !compact && 'gap-2.5',
                )}
              >
                {queuedPlaylistItems
                  .slice(0, visibleQueueLength)
                  .map((playlistItem, index) => (
                    <View
                      className={classNames(
                        'flex-row items-center gap-2.5 rounded-2xl border border-tv-border bg-tv-surface px-3',
                        compact && 'h-18',
                        !compact && 'h-20',
                      )}
                      key={playlistItem.id}
                    >
                      <Text className="font-heading text-tv-muted w-5 text-center text-xs">
                        {index + 1}
                      </Text>
                      <View className="border-tv-border size-11 shrink-0 overflow-hidden rounded-lg border bg-black">
                        <Image
                          cachePolicy="memory-disk"
                          contentFit="cover"
                          recyclingKey={playlistItem.id}
                          source={playlistItem.thumbnailUrl}
                          style={thumbnailImageStyle}
                        />
                      </View>
                      <View className="min-w-0 flex-1 justify-center gap-0.5">
                        <Text
                          className="font-heading text-tv-text text-xs leading-4 font-bold"
                          numberOfLines={1}
                        >
                          {playlistItem.title}
                        </Text>
                        <View className="flex-row items-center gap-1 overflow-hidden">
                          <Text
                            className="font-heading text-tv-muted min-w-0 shrink text-[11px] leading-4"
                            numberOfLines={1}
                          >
                            {playlistItem.publisher ?? 'Unknown Artist'}
                          </Text>
                          <Text className="font-heading text-tv-muted shrink-0 text-[11px] leading-4">
                            · {formatPlaybackSeconds(playlistItem.duration)} ·
                          </Text>
                          <NativeProviderAttributionMark
                            className="px-0 py-0"
                            provider={playlistItem.sourceType}
                            scheme="dark"
                            title={playlistItem.title}
                            variant="text"
                          />
                        </View>
                      </View>
                      <View className="bg-accent/15 shrink-0 flex-row items-center gap-1 rounded-full px-2 py-1">
                        <NativeIcon
                          color="#00d9ff"
                          definition={voteIcon}
                          size={14}
                        />
                        <Text className="font-heading text-accent text-xs">
                          {playlistItem.voteCount ?? 0}
                        </Text>
                      </View>
                    </View>
                  ))}
              </View>
              {queueRemainderLabel && (
                <View className="min-h-7 flex-1 items-center justify-center">
                  <Text className="font-heading text-tv-muted text-xs">
                    {queueRemainderLabel}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        <View className="border-tv-border bg-tv-surface mt-3 flex-row items-center gap-3 rounded-2xl border p-3">
          <NativeQrCode
            logo={require('../../assets/icon.png')}
            size={compact ? 56 : 72}
            value={joinUrl}
          />
          <View className="min-w-0 flex-1">
            <Text className="font-heading text-accent text-xs uppercase">
              Scan to join
            </Text>
            <Text
              className="font-heading text-tv-text mt-1 text-sm font-bold"
              numberOfLines={1}
            >
              zoff.me/{session.roomId}
            </Text>
            {!compact && (
              <Text className="font-heading text-tv-muted mt-0.5 text-xs">
                Add {labels.items} &amp; vote from your phone
              </Text>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

const compactScreenWidth = 1100;
const compactScreenHeight = 560;
const compactQueueTrackHeight = 72;
const defaultQueueTrackHeight = 80;
const compactQueueTrackGap = 6;
const defaultQueueTrackGap = 10;
const thumbnailImageStyle = {
  height: '100%' as const,
  width: '100%' as const,
};
