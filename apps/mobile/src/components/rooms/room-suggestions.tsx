import type { PublicRoomV3 } from '@vibes/models';
import { classNames } from '@vibes/shared';
import { describeRoomSuggestion } from '@vibes/shared/room-suggestions';
import { Pressable, Text, View } from 'react-native';

export interface SuggestionAnchor {
  top: number;
  left: number;
  width: number;
}

interface RoomSuggestionsProps {
  rooms: PublicRoomV3[];
  /** Where the room field ends, measured in the container that renders this list. */
  anchor: SuggestionAnchor;
  onSelect: (room: PublicRoomV3) => void;
}

/**
 * Public rooms matching the typed name. It floats over the page below the field
 * and never moves the content under it. It renders in a container that spans the
 * page so Android delivers touches to it.
 */
export function RoomSuggestions({
  rooms,
  anchor,
  onSelect,
}: RoomSuggestionsProps) {
  if (!rooms.length) return null;

  return (
    <View
      accessibilityLabel="Public rooms"
      className="border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card absolute z-30 rounded-3xl border p-1.5 shadow-lg"
      style={{ top: anchor.top + 8, left: anchor.left, width: anchor.width }}
    >
      {rooms.map((room) => {
        const description = describeRoomSuggestion(room);
        return (
          <Pressable
            key={room.id}
            accessibilityRole="button"
            accessibilityLabel={`Join ${room.name}`}
            accessibilityHint={description}
            onPress={() => onSelect(room)}
            className="active:bg-mobile-surface dark:active:bg-mobile-dark-surface min-h-12 flex-row items-center gap-3 rounded-2xl px-3 py-2"
          >
            <View
              className={classNames(
                'size-2 rounded-full',
                room.isPlaying
                  ? 'bg-green-500'
                  : 'bg-mobile-border dark:bg-mobile-dark-border',
              )}
            />
            <View className="min-w-0 flex-1">
              <Text
                numberOfLines={1}
                className="font-heading text-mobile-text dark:text-mobile-dark-text text-sm font-bold"
              >
                {room.name}
              </Text>
              <Text
                numberOfLines={1}
                className="text-mobile-muted dark:text-mobile-dark-muted text-xs"
              >
                {description}
              </Text>
            </View>
            <Text className="font-heading text-primary text-xs font-bold">
              Join
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
