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
  const labels = getRoomLabels(session.room?.roomType ?? session.roomType);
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
    <View className="flex-1 flex-row gap-3 p-3">
      <View className="border-tv-border bg-tv-card min-w-0 flex-[1.85] overflow-hidden rounded-3xl border">
        <View className="min-h-0 flex-1 bg-black">{player}</View>
        <View className="border-tv-border border-t bg-black py-3 pr-2 pl-5">
          <View className="flex-row items-center gap-3">
            {!compact && currentPlaylistItem?.thumbnailUrl && (
              <View className="border-tv-border h-14 w-14 overflow-hidden rounded-lg border bg-black">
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
                className="font-heading text-tv-text mb-1 text-lg"
                numberOfLines={1}
              >
                {currentPlaylistItem?.title ?? 'No song is playing'}
              </Text>
              <Text
                className="font-heading text-tv-muted text-sm"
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

      <View className="border-tv-border bg-tv-card min-w-0 flex-1 rounded-3xl border p-3">
        <View className="border-tv-border mb-3 flex-row items-center justify-between gap-2 border-b pb-3">
          <Text className="font-heading text-tv-muted text-sm">
            UP NEXT ({queuedPlaylistItems.length})
          </Text>
          <View className="flex-row items-center gap-2">
            <View className="border-accent/30 h-12 flex-row items-center gap-2 rounded-full border px-4">
              <View className="bg-accent h-2 w-2 rounded-full" />
              <Text className="font-heading text-tv-muted text-xs">
                {session.listenerCount || session.room?.userCount || 0}{' '}
                {(session.listenerCount || session.room?.userCount || 0) === 1
                  ? labels.participant
                  : labels.participants}
              </Text>
            </View>
            <NativeButton
              shape="pill"
              className="h-12 min-h-0 px-4"
              label="Leave"
              onPress={sessionActions.leaveRoom}
              tone="secondary"
            />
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
                  !compact && 'gap-3',
                )}
              >
                {queuedPlaylistItems
                  .slice(0, visibleQueueLength)
                  .map((playlistItem, index) => (
                    <View
                      className={classNames(
                        'flex-row items-center gap-3 rounded-3xl border border-tv-border bg-tv-surface px-3',
                        compact && 'h-16',
                        !compact && 'h-24',
                      )}
                      key={playlistItem.id}
                    >
                      <Text className="font-heading text-tv-muted w-6 text-center text-xs">
                        {index + 1}
                      </Text>
                      <View className="border-tv-border size-12 overflow-hidden rounded-lg border bg-black">
                        <Image
                          cachePolicy="memory-disk"
                          contentFit="cover"
                          recyclingKey={playlistItem.id}
                          source={playlistItem.thumbnailUrl}
                          style={thumbnailImageStyle}
                        />
                      </View>
                      <View className="min-w-0 flex-1">
                        <Text
                          className="font-heading text-tv-text text-xs"
                          numberOfLines={1}
                        >
                          {playlistItem.title}
                        </Text>
                        <View className="mt-1 flex-row items-center gap-1">
                          <Text
                            className="font-heading text-tv-muted min-w-0 shrink text-xs"
                            numberOfLines={1}
                          >
                            {playlistItem.publisher ?? 'Unknown Artist'}
                          </Text>
                          <Text className="font-heading text-tv-muted shrink-0 text-xs">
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
                      <View className="shrink-0 flex-row items-center gap-1">
                        <NativeIcon
                          color="#22c7e8"
                          definition={voteIcon}
                          size={16}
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

        <View className="border-primary/30 bg-tv-surface mt-3 flex-row items-center gap-3 rounded-3xl border p-3">
          <NativeQrCode
            logo={require('../../assets/icon.png')}
            size={compact ? 56 : 80}
            value={joinUrl}
          />
          <View className="min-w-0 flex-1">
            <Text className="font-heading text-accent text-xs">
              SCAN TO JOIN
            </Text>
            <Text
              className="font-heading text-tv-text mt-1 text-xl"
              numberOfLines={1}
            >
              {session.room?.name}
            </Text>
            {session.room?.flagged && <NativeExplicitBadge />}
            {!compact && (
              <Text className="font-heading text-tv-muted mt-1 text-xs">
                Add {labels.items} and vote from your phone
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
const compactQueueTrackHeight = 64;
const defaultQueueTrackHeight = 96;
const compactQueueTrackGap = 6;
const defaultQueueTrackGap = 12;
const thumbnailImageStyle = {
  height: '100%' as const,
  width: '100%' as const,
};
