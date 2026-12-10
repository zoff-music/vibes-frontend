import { chatMessageMaxLength, type RoomMessage } from '@vibes/models';
import { classNames } from '@vibes/shared';
import { useMemo, useRef, useState } from 'react';
import { FlatList, Text, TextInput, useColorScheme, View } from 'react-native';
import {
  chatNameColorIndex,
  crownIcon,
  formatChatMessage,
  formatChatTime,
  remoteIcon,
} from '../../shared';
import { NativeIcon } from '../icons/NativeIcon';
import { NativeButton } from './NativePrimitives';

interface Props {
  restriction?: string;
  onName?: (id: string, name: string) => void;
  controlShape?: 'rounded' | 'pill';
  messages: RoomMessage[];
  onSend: (text: string) => Promise<boolean>;
  error: string;
}
const nameColors = [
  'text-sky-700 dark:text-sky-300',
  'text-violet-700 dark:text-violet-300',
  'text-amber-800 dark:text-amber-200',
  'text-emerald-700 dark:text-emerald-300',
  'text-pink-700 dark:text-pink-300',
];

export function NativeChatConversation({
  messages,
  onSend,
  error,
  restriction = '',
  onName,
  controlShape = 'rounded',
}: Props) {
  const isDark = useColorScheme() === 'dark';
  const moderatorColor = isDark ? '#fcd34d' : '#b45309';
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<FlatList<RoomMessage>>(null);
  const nearBottom = useRef(true);
  const newestFirst = useMemo(() => [...messages].reverse(), [messages]);
  const send = async () => {
    if (restriction || sending || !draft.trim()) return;

    setSending(true);
    const sent = await onSend(draft.trim());

    if (sent) setDraft('');

    setSending(false);
  };

  return (
    <View className="min-h-0 flex-1">
      <FlatList
        ref={scrollRef}
        className="min-h-0 flex-1"
        contentContainerClassName="px-4 py-2"
        inverted
        data={newestFirst}
        keyExtractor={(message) => message.id}
        initialNumToRender={20}
        maxToRenderPerBatch={20}
        windowSize={5}
        keyboardShouldPersistTaps="handled"
        onScroll={({ nativeEvent }) => {
          nearBottom.current = nativeEvent.contentOffset.y < 80;
        }}
        scrollEventThrottle={100}
        onContentSizeChange={() => {
          if (nearBottom.current)
            scrollRef.current?.scrollToOffset({ offset: 0, animated: false });
        }}
        ListEmptyComponent={
          <Text className="font-heading text-native-muted dark:text-native-dark-muted py-3">
            Say hello to the room.
          </Text>
        }
        renderItem={({ item: message }) => (
          <View key={message.id} className="flex-row items-start gap-1 py-1">
            <Text className="font-heading text-native-muted dark:text-native-dark-muted text-xs leading-6">
              {formatChatTime(message.createdAt)}{' '}
            </Text>
            {(message.isAdmin || message.isModerator) && (
              <View
                accessibilityLabel={
                  message.isModerator ? 'Moderator' : 'Room admin'
                }
                className="pt-1"
              >
                <NativeIcon
                  definition={crownIcon}
                  color={message.isModerator ? moderatorColor : '#ff2994'}
                  size={14}
                />
              </View>
            )}
            {message.isHost && (
              <View accessibilityLabel="Room host" className="pt-1">
                <NativeIcon definition={remoteIcon} color="#00cce9" size={14} />
              </View>
            )}
            <Text className="font-heading text-native-text dark:text-native-dark-text min-w-0 flex-1 text-sm leading-6">
              <Text
                {...(onName && {
                  accessibilityRole: 'button' as const,
                  onPress: () => onName(message.userId, message.name),
                  onLongPress: () => onName(message.userId, message.name),
                })}
                className={nameColors[chatNameColorIndex(message.userId)]}
              >
                {message.name}
              </Text>
              {message.kind === 'chat' && !message.activity ? ': ' : ' '}
              <Text
                className={classNames(
                  (message.kind !== 'chat' || message.activity === true) &&
                    'text-native-muted dark:text-native-dark-muted',
                )}
              >
                {formatChatMessage(message)}
              </Text>
            </Text>
          </View>
        )}
      />
      {Boolean(error) && (
        <Text
          accessibilityLiveRegion="polite"
          className="font-heading text-native-muted dark:text-native-dark-muted px-4 py-2"
        >
          {error}
        </Text>
      )}
      <View className="border-native-border bg-native-card dark:border-native-dark-border dark:bg-native-dark-card shrink-0 flex-row items-center gap-2 border-t px-3 py-3">
        <TextInput
          accessibilityLabel="Room message"
          placeholder="Send a message…"
          value={restriction || draft}
          editable={!restriction}
          onChangeText={setDraft}
          onSubmitEditing={() => void send()}
          returnKeyType="send"
          textAlignVertical="center"
          maxLength={chatMessageMaxLength}
          className={classNames(
            'min-w-0 flex-1 border border-native-border bg-native-surface pl-4 pr-4 pt-2 pb-3.5 font-heading text-base text-native-text dark:border-native-dark-border dark:bg-native-dark-surface dark:text-native-dark-text',
            controlShape === 'pill'
              ? 'h-13 rounded-full focus:border-accent'
              : 'h-12 rounded-xl',
          )}
        />
        <NativeButton
          shape={controlShape}
          pressFeedback={controlShape === 'pill'}
          accessibilityLabel="Send message"
          label="Send"
          disabled={Boolean(restriction) || sending || !draft.trim()}
          onPress={() => void send()}
        />
      </View>
    </View>
  );
}
