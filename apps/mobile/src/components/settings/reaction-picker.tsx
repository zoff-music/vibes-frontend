import { classNames } from '@vibes/shared';
import { NativePressable as Pressable } from '@vibes/ui/native';
import type { PickerEmoji } from '@vibes/ui/shared/emoji-picker';
import { findPickerEmoji } from '@vibes/ui/shared/emoji-picker';
import { useMemo, useRef, useState } from 'react';
import { FlatList, Modal, Text, View } from 'react-native';
import { Copy, Field, Heading, IconButton } from '@/components/native';
import { ScreenSafeArea } from '@/components/screen-safe-area';
import { useAppTheme } from '@/hooks/use-app-theme';

interface ReactionPickerProps {
  selected: string | null;
  onChoose: (emoji: string) => void;
  onClose: () => void;
}

export function ReactionPicker({
  selected,
  onChoose,
  onClose,
}: ReactionPickerProps) {
  const theme = useAppTheme();
  const [query, setQuery] = useState('');
  const [width, setWidth] = useState(0);
  const list = useRef<FlatList<PickerEmoji>>(null);
  const choices = useMemo(() => findPickerEmoji(query), [query]);
  const columns = Math.max(1, Math.floor(width / 48));
  return (
    <Modal
      visible
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
      backdropColor={theme.background}
    >
      <ScreenSafeArea
        pageSheet
        className="bg-mobile-background dark:bg-mobile-dark-background flex-1"
      >
        <View className="mx-auto w-full max-w-2xl flex-1 gap-3 px-5 pt-4">
          <View className="flex-row items-center justify-between">
            <Heading>Choose an emoji</Heading>
            <IconButton
              accessibilityLabel="Close emoji picker"
              icon="close"
              onPress={onClose}
            />
          </View>
          <Field
            placeholder="Search emoji"
            accessibilityLabel="Search emoji"
            value={query}
            onChangeText={(value) => {
              list.current?.scrollToOffset({ offset: 0, animated: false });
              setQuery(value);
            }}
            autoCapitalize="none"
          />
          <View
            className="flex-1"
            onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          >
            {width > 0 && (
              <FlatList
                key={columns}
                ref={list}
                data={choices}
                extraData={selected}
                numColumns={columns}
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets
                keyExtractor={(item) => item.emoji}
                ListEmptyComponent={<Copy muted>No matching emoji</Copy>}
                renderItem={({ item }) => (
                  <Pressable
                    accessibilityLabel={item.label}
                    accessibilityRole="button"
                    accessibilityState={{ selected: item.emoji === selected }}
                    className={classNames(
                      'h-12 items-center justify-center rounded-xl active:bg-primary/10',
                      item.emoji === selected && 'bg-primary/15',
                    )}
                    style={{ width: width / columns }}
                    onPress={() => onChoose(item.emoji)}
                  >
                    <Text className="text-3xl" maxFontSizeMultiplier={1.2}>
                      {item.emoji}
                    </Text>
                  </Pressable>
                )}
              />
            )}
          </View>
        </View>
      </ScreenSafeArea>
    </Modal>
  );
}
