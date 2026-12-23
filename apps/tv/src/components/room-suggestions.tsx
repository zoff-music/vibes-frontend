import type { PublicRoomV3 } from '@vibes/models';
import { classNames } from '@vibes/shared';
import { describeRoomSuggestion } from '@vibes/shared/room-suggestions';
import { NativePressable as Pressable } from '@vibes/ui/native';
import { useState } from 'react';
import { Text, View } from 'react-native';

interface RoomSuggestionsProps {
  rooms: PublicRoomV3[];
  /** Where the room entry ends, measured in the page container. */
  top: number;
  disabled: boolean;
  onSelect: (room: PublicRoomV3) => void;
}

/**
 * Public rooms matching the typed name, floating over the library under the
 * room entry. It renders in the page container rather than under the entry:
 * Android only moves focus to views inside their parent's bounds, so Down from
 * the field reaches the list.
 */
export function RoomSuggestions({
  rooms,
  top,
  disabled,
  onSelect,
}: RoomSuggestionsProps) {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  if (!rooms.length) return null;

  return (
    <View
      accessibilityLabel="Public rooms"
      className="border-tv-border bg-tv-card absolute inset-x-0 z-30 gap-1 rounded-3xl border-2 p-2 shadow-lg"
      style={{ top: top + 12 }}
    >
      {rooms.map((room) => {
        const focused = focusedId === room.id;
        return (
          <Pressable
            key={room.id}
            accessibilityRole="button"
            accessibilityLabel={`Join ${room.name}`}
            disabled={disabled}
            onFocus={() => setFocusedId(room.id)}
            onBlur={() =>
              setFocusedId((current) => (current === room.id ? null : current))
            }
            onPress={() => onSelect(room)}
            className={classNames(
              'min-h-16 flex-row items-center gap-4 rounded-2xl border-2 px-5 py-3',
              focused ? 'border-tv-focus bg-tv-surface' : 'border-transparent',
            )}
          >
            <View
              className={classNames(
                'size-3 rounded-full',
                room.isPlaying ? 'bg-green-500' : 'bg-tv-border',
              )}
            />
            <View className="min-w-0 flex-1">
              <Text
                numberOfLines={1}
                className="font-heading text-tv-text text-xl font-bold"
              >
                {room.name}
              </Text>
              <Text
                numberOfLines={1}
                className="font-heading text-tv-muted text-base"
              >
                {describeRoomSuggestion(room)}
              </Text>
            </View>
            <Text
              className={classNames(
                'font-heading text-base font-bold',
                focused ? 'text-tv-focus' : 'text-tv-muted',
              )}
            >
              Join
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
