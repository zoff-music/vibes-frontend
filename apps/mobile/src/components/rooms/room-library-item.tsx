import type { PlaylistItem, RoomType } from '@vibes/models';
import { classNames } from '@vibes/shared';
import { NativePressable as Pressable } from '@vibes/ui/native';
import { formatRoomQueueCount, getRoomLabels } from '@vibes/ui/shared';
import { Image } from 'expo-image';
import { Text, View } from 'react-native';
import { ZoffIcon } from '@/components/zoff-icon';
import { useAppTheme } from '@/hooks/use-app-theme';

export interface LibraryRow {
  id: string;
  name: string;
  roomType: RoomType;
  listenerCount?: number;
  playlistItemCount?: number;
  currentPlaylistItem?: PlaylistItem | null;
  hasInlinePlayback?: boolean;
  visitedText?: string;
  admin: boolean;
}

interface RoomLibraryItemProps {
  room: LibraryRow;
  item: PlaylistItem | null;
  favourite: boolean;
  featured: boolean;
  wide: boolean;
  widthClass: string;
  onJoin: () => void;
  onToggleFavourite: () => void;
}

export function RoomLibraryItem({
  room,
  item,
  favourite,
  featured,
  wide,
  widthClass,
  onJoin,
  onToggleFavourite,
}: RoomLibraryItemProps) {
  const theme = useAppTheme();
  const card = wide || featured;
  const watch = room.roomType === 'WATCH';
  const live = (room.listenerCount ?? 0) > 0;
  const activity = `${room.listenerCount ?? 0} ${getRoomLabels(room.roomType).activity}`;
  const summary =
    room.playlistItemCount !== undefined
      ? formatRoomQueueCount(room.roomType, room.playlistItemCount)
      : room.visitedText;
  const track = item?.publisher
    ? `${item.title} · ${item.publisher}`
    : item?.title;
  const type = watch ? 'Watch' : 'Music';

  return (
    <View
      className={classNames(
        'min-w-0 overflow-hidden',
        widthClass,
        card &&
          'border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card rounded-3xl border',
        !card && 'flex-row items-center',
      )}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Join ${room.name}, ${type}`}
        accessibilityHint={[live && activity, track, summary]
          .filter(Boolean)
          .join(', ')}
        className={classNames(
          'min-w-0 active:opacity-75',
          !card && 'flex-1 flex-row items-center gap-3 py-2',
        )}
        onPress={onJoin}
      >
        <View
          className={classNames(
            'relative overflow-hidden',
            !card && 'size-14 shrink-0 rounded-xl',
            card && 'aspect-[2/1] w-full',
            watch ? 'bg-accent/15' : 'bg-primary/15',
          )}
        >
          {item?.thumbnailUrl && (
            <Image
              cachePolicy="memory-disk"
              contentFit="cover"
              recyclingKey={item.id}
              source={item.thumbnailUrl}
              style={coverImageStyle}
            />
          )}
          {!item?.thumbnailUrl && (
            <View className="size-full items-center justify-center">
              <ZoffIcon
                color={watch ? theme.accent : theme.pink}
                name={watch ? 'watch' : 'music'}
                size={card ? 40 : 20}
              />
            </View>
          )}
          {card && live && (
            <View className="bg-mobile-dark-background/90 absolute top-3 left-3 flex-row items-center gap-1.5 rounded-full px-3 py-1">
              <View className="bg-accent size-2 rounded-full" />
              <Text className="font-heading text-xs text-white">
                {activity}
              </Text>
            </View>
          )}
        </View>
        <View
          className={classNames(
            'min-w-0 gap-0.5',
            card ? 'p-3 pr-14' : 'flex-1',
          )}
        >
          <View className="flex-row items-center gap-2">
            <Text
              numberOfLines={1}
              className="font-heading text-mobile-text dark:text-mobile-dark-text min-w-0 shrink text-lg font-bold"
            >
              {room.name}
            </Text>
            {room.admin && (
              <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs">
                Admin
              </Text>
            )}
          </View>
          {track && (
            <Text
              numberOfLines={1}
              className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-sm"
            >
              {track}
            </Text>
          )}
          <View className="flex-row items-center gap-1.5">
            {!card && live && (
              <View className="bg-accent size-1.5 rounded-full" />
            )}
            <Text
              numberOfLines={1}
              className="font-heading text-mobile-muted dark:text-mobile-dark-muted min-w-0 shrink text-xs"
            >
              {!card && live && activity}
              {(card || !live) && (
                <Text
                  className={classNames(
                    watch
                      ? 'dark:text-accent text-cyan-800'
                      : 'text-pink-800 dark:text-pink-300',
                  )}
                >
                  {type}
                </Text>
              )}
              {summary && ` · ${summary}`}
            </Text>
          </View>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${favourite ? 'Remove' : 'Add'} ${room.name} ${favourite ? 'from' : 'to'} favourites`}
        accessibilityState={{ selected: favourite }}
        onPress={onToggleFavourite}
        className={classNames(
          'size-13 shrink-0 items-center justify-center rounded-full active:opacity-60',
          card && 'absolute right-1 bottom-5',
        )}
      >
        <ZoffIcon
          color={favourite ? theme.pink : theme.muted}
          name={favourite ? 'favouriteFilled' : 'favourite'}
          size={18}
        />
      </Pressable>
    </View>
  );
}

const coverImageStyle = { height: '100%' as const, width: '100%' as const };
