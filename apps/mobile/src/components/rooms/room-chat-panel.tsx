import { useRoomMessages } from '@vibes/api';
import type { ModerationRequest } from '@vibes/models';
import {
  canModerateListener,
  classNames,
  restrictionLabel,
  useChatTimeline,
  useRestrictionClock,
} from '@vibes/shared';
import { useRequest } from '@vibes/shared/use-request';
import {
  NativeChatConversation,
  NativePressable as Pressable,
} from '@vibes/ui/native';
import {
  type ReactElement,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { Copy, Field } from '@/components/native';
import { TabButton } from '@/components/tab-button';
import { ZoffIcon } from '@/components/zoff-icon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';
import { useTabletLandscapeLayout } from '@/hooks/use-tablet-landscape-layout';
import { mobileApi } from '@/lib/api';
import { useRoomSession } from '@/providers/app-provider';
import { useChatPreference } from '@/providers/chat-preference-provider';
import { usePhoneNavigationGeometry } from '@/providers/phone-navigation-provider';
import { moderateListener } from '@/requests/moderate-listener';
import { updateMessages } from '@/requests/update-messages';

interface Props {
  roomId: string;
  count: number;
  peopleTrigger?: number;
  header?: ReactElement;
  chatHeader?: ReactElement;
  renderQueue: (
    header: ReactElement,
    showHeading: boolean,
    queueFilter: string,
  ) => ReactNode;
}

export function RoomChatPanel({
  roomId,
  count,
  peopleTrigger = 0,
  header,
  chatHeader,
  renderQueue,
}: Props) {
  const keyboardVisible = useKeyboardVisible();
  const theme = useAppTheme();
  const { clearance } = usePhoneNavigationGeometry();
  const { isTablet, isTabletLandscape } = useTabletLandscapeLayout();
  const preference = useChatPreference();
  const enabled = preference.enabled;
  const { room, members } = useRoomSession();
  const restrictions = members?.restrictions;
  const now = useRestrictionClock(restrictions);
  const own = restrictions?.find((item) => item.userId === room?.userId);
  const label = restrictionLabel(own, now);
  const noticeKey =
    label && own ? `${roomId}/${own.action}/${own.redactedAt}` : '';
  const shown = useRef('');
  useEffect(() => {
    if (!noticeKey || noticeKey === shown.current) return;
    shown.current = noticeKey;
    Alert.alert(
      own?.action === 'ban'
        ? 'Banned from participating'
        : 'You have been timed out',
      `You can keep listening. Chat, votes, skip votes and hosting are disabled ${own?.action === 'ban' ? 'until a room admin lifts the ban.' : 'for five minutes.'}`,
    );
  }, [noticeKey, own?.action]);

  const [people, setPeople] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [queueFilter, setQueueFilter] = useState('');
  const [, submitModeration] = useRequest(moderateListener, roomId);

  useEffect(() => {
    if (peopleTrigger > 0) setPeople(true);
  }, [peopleTrigger]);

  const selectName = (userId: string, name: string) => {
    const restriction = restrictions?.find((item) => item.userId === userId);
    const member = members?.members.find((item) => item.userId === userId);
    if (
      !room?.isAdmin ||
      label ||
      userId === room.userId ||
      !canModerateListener(member, restriction)
    ) {
      Alert.alert(name, restrictionLabel(restriction, now) || 'Room listener');
      return;
    }
    const apply = async (action: ModerationRequest['action']) => {
      const result = await submitModeration(roomId, { userId, action });
      if (!result) return;
      if (result.error) Alert.alert('Moderation unavailable', result.error);
    };
    const choices =
      restriction?.action === 'ban'
        ? [{ text: 'Unban listener', onPress: () => void apply('unban') }]
        : [
            ...(!restrictionLabel(restriction, now)
              ? [
                  {
                    text: 'Time out for 5 minutes',
                    onPress: () => void apply('timeout'),
                  },
                ]
              : []),
            {
              text: 'Ban from participating',
              onPress: () => void apply('ban'),
            },
          ];
    Alert.alert(name, undefined, [
      { text: 'Cancel', style: 'cancel' },
      ...choices,
    ]);
  };

  const chat = useChatTimeline(roomId, enabled, restrictions);
  const [error, setError] = useState('');
  const [, sendChatMessage] = useRequest(updateMessages, roomId);
  useRoomMessages(
    enabled ? roomId : undefined,
    {
      onMessage: chat.receive,
      onError: (failure) => setError(failure ? 'Chat is reconnecting…' : ''),
    },
    mobileApi,
  );
  const send = async (text: string) => {
    const result = await sendChatMessage(roomId, {
      text,
    });
    if (!result) return false;
    setError(result.error);

    return Boolean(result.data);
  };

  const peopleCount = Math.max(
    members?.members?.length ?? 0,
    room?.userCount ?? 0,
  );
  const isQueueTab = !people && !chat.open;

  const tabs = (
    <View className={classNames('mb-3 gap-2.5', !isTabletLandscape && 'mx-4')}>
      <View className="flex-row items-center gap-2">
        <View
          accessibilityRole="tablist"
          className="border-mobile-border bg-mobile-surface/80 dark:border-mobile-dark-border dark:bg-mobile-dark-card/90 min-w-0 flex-1 flex-row items-center gap-1 rounded-full border p-1"
        >
          <TabButton
            variant="segment"
            label="Up next"
            count={count}
            selected={isQueueTab}
            onPress={() => {
              setPeople(false);
              chat.selectChat(false);
            }}
          />
          {enabled && (
            <TabButton
              variant="segment"
              label="Chat"
              selected={!people && chat.open}
              {...(chat.unread > 0 && { count: chat.unread })}
              onPress={() => {
                setPeople(false);
                chat.selectChat(true);
              }}
            />
          )}
          <TabButton
            variant="segment"
            label="People"
            {...(peopleCount > 0 && { count: peopleCount })}
            selected={people}
            onPress={() => setPeople(true)}
          />
        </View>
        {isQueueTab && count > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              filterOpen ? 'Hide queue filter' : 'Filter queue'
            }
            accessibilityState={{ selected: filterOpen }}
            onPress={() => {
              if (filterOpen) setQueueFilter('');
              setFilterOpen((open) => !open);
            }}
            className={classNames(
              'size-touch shrink-0 items-center justify-center rounded-full border active:opacity-70',
              filterOpen && 'border-primary/40 bg-primary/15',
              !filterOpen &&
                'border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card',
            )}
          >
            <ZoffIcon
              color={filterOpen ? theme.pink : theme.muted}
              name={filterOpen ? 'close' : 'search'}
              size={16}
            />
          </Pressable>
        )}
      </View>
      {isQueueTab && filterOpen && (
        <Field
          autoCapitalize="none"
          returnKeyType="search"
          accessibilityLabel="Filter queue"
          placeholder="Filter queue by title, artist, or person…"
          value={queueFilter}
          onChangeText={setQueueFilter}
        />
      )}
    </View>
  );

  if (people) {
    const listeners = [...(members?.members ?? [])];
    for (const item of restrictions ?? []) {
      if (
        restrictionLabel(item, now) &&
        !listeners.some((listener) => listener.userId === item.userId)
      )
        listeners.push({
          userId: item.userId,
          name: item.name,
          isAdmin: false,
          isHost: false,
          isModerator: false,
        });
    }
    return (
      <View
        className="flex-1 pt-3"
        {...(clearance !== null && { style: { paddingBottom: clearance } })}
      >
        {tabs}
        <ScrollView
          contentInsetAdjustmentBehavior="never"
          contentContainerClassName={classNames(
            'pb-6',
            !isTabletLandscape && 'px-4',
          )}
        >
          <View className="border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card overflow-hidden rounded-3xl border">
            {listeners.length === 0 && (
              <View className="items-center px-5 py-8">
                <Copy muted>No participants visible yet.</Copy>
              </View>
            )}
            {listeners.map((listener, index) => {
              const restriction = restrictionLabel(
                restrictions?.find((item) => item.userId === listener.userId),
                now,
              );
              const isSelf = listener.userId === room?.userId;
              const initial = (listener.name.trim()[0] ?? '?').toUpperCase();

              return (
                <View key={listener.userId}>
                  {index > 0 && (
                    <View className="bg-mobile-border dark:bg-mobile-dark-border mx-4 h-px" />
                  )}
                  <Pressable
                    onPress={() => selectName(listener.userId, listener.name)}
                    accessibilityRole="button"
                    accessibilityLabel={listener.name}
                    className="flex-row items-center gap-3 px-4 py-3.5 active:opacity-70"
                  >
                    <View
                      className={classNames(
                        'size-9 shrink-0 items-center justify-center rounded-full',
                        listener.isHost
                          ? 'bg-primary/20'
                          : listener.isAdmin
                            ? 'bg-accent/20'
                            : 'bg-mobile-surface dark:bg-mobile-dark-surface',
                      )}
                    >
                      <Text
                        className={classNames(
                          'font-heading text-sm font-bold',
                          listener.isHost
                            ? 'text-primary'
                            : listener.isAdmin
                              ? 'text-accent'
                              : 'text-mobile-text dark:text-mobile-dark-text',
                        )}
                      >
                        {initial}
                      </Text>
                    </View>
                    <View className="min-w-0 flex-1 gap-0.5">
                      <View className="flex-row items-center gap-2">
                        <Text
                          numberOfLines={1}
                          className="font-heading text-mobile-text dark:text-mobile-dark-text min-w-0 shrink text-base font-bold"
                        >
                          {listener.name}
                        </Text>
                        {isSelf && (
                          <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs">
                            (you)
                          </Text>
                        )}
                      </View>
                      {Boolean(restriction) && (
                        <Text className="font-heading text-error text-xs">
                          {restriction}
                        </Text>
                      )}
                    </View>
                    <View className="shrink-0 flex-row items-center gap-1.5">
                      {listener.isHost && (
                        <View className="bg-primary/15 rounded-full px-2.5 py-1">
                          <Text className="font-heading text-primary text-xs">
                            Host
                          </Text>
                        </View>
                      )}
                      {listener.isAdmin && (
                        <View className="bg-accent/15 rounded-full px-2.5 py-1">
                          <Text className="font-heading text-accent text-xs">
                            Admin
                          </Text>
                        </View>
                      )}
                    </View>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </View>
    );
  }

  if (!chat.open) {
    return renderQueue(
      <>
        {header}
        {tabs}
      </>,
      !enabled,
      queueFilter,
    );
  }

  return (
    <View
      {...(clearance !== null && { style: { paddingBottom: clearance } })}
      className={classNames(
        'min-h-0 flex-1',
        !keyboardVisible && isTablet && 'pb-16',
      )}
    >
      {!keyboardVisible && chatHeader}
      {tabs}
      <View
        className={classNames(
          'min-h-0 flex-1 overflow-hidden border',
          !isTabletLandscape && 'mx-4',
          'rounded-3xl border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card',
        )}
      >
        <NativeChatConversation
          restriction={label}
          onName={selectName}
          controlShape="pill"
          messages={chat.messages}
          onSend={send}
          error={error}
        />
      </View>
    </View>
  );
}
