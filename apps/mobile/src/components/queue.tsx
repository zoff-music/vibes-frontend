import type { PlaylistItem } from '@vibes/models';
import { classNames, getProviderItemUrl } from '@vibes/shared';
import {
  NativeProviderAttributionMark,
  NativePressable as Pressable,
} from '@vibes/ui/native';
import {
  formatPlaybackSeconds,
  getProviderDisplayName,
} from '@vibes/ui/shared';
import { Image } from 'expo-image';
import { memo, type ReactElement, useCallback } from 'react';
import { FlatList, type FlatListProps, Text, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { LinearTransition } from 'react-native-reanimated';

import { Copy, Empty } from '@/components/native';
import { ZoffIcon } from '@/components/zoff-icon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { usePhoneNavigationGeometry } from '@/providers/phone-navigation-provider';
import { useThemePreference } from '@/providers/theme-provider';

interface QueueProps {
  contained?: boolean;
  emptyMessage?: string;
  header?: ReactElement;
  showHeading?: boolean;
  onDelete?: (playlistItem: PlaylistItem) => void;
  onVote?: (playlistItem: PlaylistItem) => void;
  playlistItems: PlaylistItem[];
}

interface QueueItemProps {
  onDelete?: (playlistItem: PlaylistItem) => void;
  onVote?: (playlistItem: PlaylistItem) => void;
  playlistItem: PlaylistItem;
}

const QueueItem = memo(function QueueItem({
  onDelete,
  onVote,
  playlistItem,
}: QueueItemProps) {
  const theme = useAppTheme();
  const [{ resolvedScheme }] = useThemePreference();
  const providerUrl = getProviderItemUrl(
    playlistItem.sourceType,
    playlistItem.sourceId,
    playlistItem.providerUrl,
  );
  const row = (
    <Pressable
      disabled={!onVote}
      accessibilityRole={onVote ? 'button' : 'text'}
      accessibilityLabel={`${onVote ? 'Vote for ' : ''}${playlistItem.title}, ${playlistItem.voteCount ?? 0} ${playlistItem.voteCount === 1 ? 'vote' : 'votes'}`}
      className={classNames(
        'min-h-18 flex-row items-center gap-3 border-b px-1 py-2.5 active:opacity-80',
        'border-mobile-border bg-mobile-background dark:border-mobile-dark-border dark:bg-mobile-dark-background',
      )}
      onPress={() => {
        onVote?.(playlistItem);
      }}
    >
      <View className="size-12 overflow-hidden rounded-lg bg-black">
        <Image
          cachePolicy="memory-disk"
          contentFit="cover"
          recyclingKey={playlistItem.id}
          source={playlistItem.thumbnailUrl}
          style={thumbnailImageStyle}
        />
      </View>
      <View className="min-w-0 flex-1 gap-1">
        <Text
          numberOfLines={2}
          className={classNames(
            'font-bold font-heading text-sm',
            'text-mobile-text dark:text-mobile-dark-text',
          )}
        >
          {playlistItem.title}
        </Text>
        <View className="flex-row items-center gap-1">
          <Text
            numberOfLines={1}
            className={classNames(
              'min-w-0 shrink font-heading text-xs',
              'text-mobile-muted dark:text-mobile-dark-muted',
            )}
          >
            {playlistItem.publisher ??
              getProviderDisplayName(playlistItem.sourceType)}
          </Text>
          <Text
            className={classNames(
              'shrink-0 font-heading text-xs',
              'text-mobile-muted dark:text-mobile-dark-muted',
            )}
          >
            · {formatPlaybackSeconds(playlistItem.duration)} ·
          </Text>
          <NativeProviderAttributionMark
            provider={playlistItem.sourceType}
            scheme={resolvedScheme}
            title={playlistItem.title}
            variant="text"
            {...(providerUrl && { href: providerUrl })}
            className="px-0.5 py-0"
          />
        </View>
      </View>
      <View
        className={classNames(
          'shrink-0 flex-row items-center justify-center gap-1.5 min-w-11 px-1 py-2',
          onVote && 'rounded-full bg-accent/10',
        )}
      >
        <ZoffIcon
          color={resolvedScheme === 'dark' ? theme.accent : '#115e59'}
          name="vote"
          size={14}
        />
        <Text
          className={classNames(
            'font-heading text-xs',
            resolvedScheme === 'dark' ? 'text-accent' : 'text-teal-800',
          )}
        >
          {playlistItem.voteCount ?? 0}
        </Text>
      </View>
    </Pressable>
  );

  if (!playlistItem.addedBy && !onDelete) {
    return row;
  }

  return (
    <ReanimatedSwipeable
      enableTrackpadTwoFingerGesture
      overshootRight={false}
      renderRightActions={(_progress, _translation, swipeable) => (
        <View className="ml-2 flex-row items-stretch gap-2">
          {playlistItem.addedBy && (
            <View
              className={classNames(
                'h-full w-28 items-center justify-center gap-0.5 overflow-hidden border-2 px-2',
                'rounded-3xl border-mobile-border bg-mobile-surface dark:border-mobile-dark-border dark:bg-mobile-dark-surface',
              )}
            >
              <Text
                className={classNames(
                  'w-full text-center font-heading text-xs leading-4',
                  'text-mobile-muted dark:text-mobile-dark-muted',
                )}
              >
                Added by
              </Text>
              <Text
                className={classNames(
                  'w-full text-center font-heading text-sm leading-4',
                  'text-mobile-text dark:text-mobile-dark-text',
                )}
                ellipsizeMode="tail"
                numberOfLines={1}
              >
                {playlistItem.addedBy}
              </Text>
            </View>
          )}
          {onDelete && (
            <Pressable
              accessibilityLabel={`Delete ${playlistItem.title}`}
              className="border-error bg-error w-20 items-center justify-center rounded-3xl border-2 active:opacity-70"
              onPress={() => {
                swipeable.close();
                onDelete(playlistItem);
              }}
            >
              <ZoffIcon color="#ffffff" name="trash" size={20} />
              <Text className="font-heading mt-1 text-xs text-white">
                Delete
              </Text>
            </Pressable>
          )}
        </View>
      )}
    >
      {row}
    </ReanimatedSwipeable>
  );
});

export function Queue({
  contained,
  emptyMessage = 'No items are queued yet.',
  header,
  showHeading = true,
  onDelete,
  onVote,
  playlistItems,
}: QueueProps) {
  const { clearance } = usePhoneNavigationGeometry();
  const renderPlaylistItem = useCallback(
    ({
      item,
    }: Parameters<
      NonNullable<FlatListProps<PlaylistItem>['renderItem']>
    >[0]) => (
      <Animated.View
        className={classNames(!contained && 'px-4')}
        layout={LinearTransition.duration(180)}
      >
        <QueueItem
          {...(onVote && { onVote })}
          playlistItem={item}
          {...(onDelete
            ? {
                onDelete,
              }
            : {})}
        />
      </Animated.View>
    ),
    [contained, onDelete, onVote],
  );

  let listHeader: ReactElement | null = null;

  if (!contained) {
    listHeader = (
      <>
        {header}
        {showHeading && (
          <View className="px-4 pt-4 pb-3">
            <Copy muted>Up next · {playlistItems.length}</Copy>
          </View>
        )}
      </>
    );
  }

  const list = (
    <FlatList
      automaticallyAdjustContentInsets={false}
      automaticallyAdjustsScrollIndicatorInsets={false}
      contentInsetAdjustmentBehavior="never"
      className="flex-1"
      {...(!contained && {
        contentContainerStyle: { paddingBottom: clearance ?? 120 },
      })}
      data={playlistItems}
      initialNumToRender={8}
      keyExtractor={(playlistItem) => playlistItem.id}
      ListEmptyComponent={
        <View className={classNames(!contained && 'px-4')}>
          <Empty>{emptyMessage}</Empty>
        </View>
      }
      ListHeaderComponent={listHeader}
      maxToRenderPerBatch={8}
      renderItem={renderPlaylistItem}
      updateCellsBatchingPeriod={32}
      windowSize={5}
    />
  );

  if (!contained) return list;

  return (
    <View className="min-h-0 flex-1">
      {header}
      {showHeading && (
        <View className="pt-4 pb-3">
          <Copy muted>Up next · {playlistItems.length}</Copy>
        </View>
      )}
      {list}
    </View>
  );
}

const thumbnailImageStyle = {
  height: '100%' as const,
  width: '100%' as const,
};
