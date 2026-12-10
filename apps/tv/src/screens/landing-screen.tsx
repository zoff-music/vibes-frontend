import {
  generatedPlaylistPromptMaxLength,
  type PlaylistItem,
  type RoomType,
  roomNameMaxLength,
} from '@vibes/models';
import { classNames } from '@vibes/shared';
import { useRoomSuggestionSearch } from '@vibes/shared/use-room-suggestion-search';
import {
  NativeButton,
  NativeCopy,
  NativeField,
  NativeIcon,
  NativePressable as Pressable,
} from '@vibes/ui/native';
import {
  chunkItems,
  getRoomLabels,
  musicIcon,
  watchIcon,
} from '@vibes/ui/shared';
import { Image as ExpoImage } from 'expo-image';
import { useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { RoomSuggestions } from '@/components/room-suggestions';
import { useGenerationMessage } from '@/hooks/use-generation-message';
import { useRoomBrowser } from '@/hooks/use-room-browser';
import { useRoomPlaybacks } from '@/hooks/use-room-playbacks';
import type { TvSessionActions, TvSessionState } from '@/hooks/use-tv-session';
import { loadRoomSuggestions } from '@/requests/load-room-suggestions';
import {
  formatTvNowPlaying,
  type TvRoomTypeFilter,
} from '@/utils/recent-rooms';

interface LandingScreenProps {
  isAIMode: boolean;
  onToggleAIMode: () => void;
  session: TvSessionState;
  sessionActions: TvSessionActions;
}

type TvLibraryTab = 'discover' | 'recent' | 'browse';

interface TvRoomCardItem {
  id: string;
  name: string;
  roomType: RoomType;
  listenerCount?: number;
  playlistItemCount?: number;
  currentPlaylistItem?: PlaylistItem | null;
  hasInlinePlayback?: boolean;
}

const roomTypeOptions: readonly { id: TvRoomTypeFilter; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'MUSIC', label: 'Music' },
  { id: 'WATCH', label: 'Watch' },
];

export function LandingScreen({
  isAIMode,
  onToggleAIMode,
  session,
  sessionActions,
}: LandingScreenProps) {
  const { height, width } = useWindowDimensions();
  const compact = width <= compactScreenWidth || height <= compactScreenHeight;
  const [activeTab, setActiveTab] = useState<TvLibraryTab>('discover');
  const [composerOpen, setComposerOpen] = useState(false);
  const [value, setValue] = useState('');
  const [focusedCardId, setFocusedCardId] = useState<string | null>(null);
  const browser = useRoomBrowser(session.roomType);
  const watch = session.roomType === 'WATCH';
  const generationMessage = useGenerationMessage(isAIMode && session.loading);
  const [composerBottom, setComposerBottom] = useState(0);
  const suggestions = useRoomSuggestionSearch(
    value,
    composerOpen && !isAIMode,
    loadRoomSuggestions,
  );
  // The floating list covers the filters and the first cards. Android's focus
  // search would still pick those hidden views, so they leave the focus order
  // while it is open.
  const suggestionsShown =
    composerOpen && composerBottom > 0 && suggestions.length > 0;

  const cards: TvRoomCardItem[] = useMemo(() => {
    if (activeTab === 'recent') {
      return session.recentRooms
        .filter(
          (room) =>
            session.roomType === 'ALL' || room.roomType === session.roomType,
        )
        .map((room) => ({
          id: room.id,
          name: room.name,
          roomType: room.roomType,
        }));
    }

    const source =
      activeTab === 'browse'
        ? (browser.result?.rooms ?? [])
        : session.publicRooms;

    return source.slice(0, 12).map((room) => ({
      id: room.id,
      name: room.name,
      roomType: room.roomType,
      listenerCount: room.listenerCount,
      playlistItemCount: room.playlistItemCount,
      ...(room.currentPlaylistItem !== undefined && {
        currentPlaylistItem: room.currentPlaylistItem,
        hasInlinePlayback: true,
      }),
    }));
  }, [
    activeTab,
    browser.result?.rooms,
    session.publicRooms,
    session.recentRooms,
    session.roomType,
  ]);

  const missingPlaybackIds = useMemo(
    () =>
      cards
        .filter((card) => !card.hasInlinePlayback)
        .slice(0, 12)
        .map((card) => card.id),
    [cards],
  );
  const playbacks = useRoomPlaybacks(missingPlaybackIds);
  const roomRows = chunkItems(cards, gridColumns);

  const submit = () => {
    if (isAIMode) {
      void sessionActions.generateRoom(value);
      return;
    }

    const joinOrCreate = async () => {
      const result = await sessionActions.loadRoom(value);
      if (result === 'notFound') await sessionActions.createRoom(value);
    };
    void joinOrCreate();
  };

  let buttonLabel = value.trim() ? 'Join or create' : 'Enter a room name';
  if (isAIMode) buttonLabel = 'Generate playlist';
  if (session.loading && !isAIMode) buttonLabel = 'Tuning the signal…';
  if (session.loading && isAIMode) buttonLabel = generationMessage;

  const placeholder = isAIMode
    ? watch
      ? 'A trip through the solar system'
      : 'Late-night synthwave for a rainy drive'
    : 'Room name';

  const selectTab = (tab: TvLibraryTab) => {
    setActiveTab(tab);
    if (tab === 'browse') {
      void browser.load(0);
    } else {
      browser.showLive();
    }
  };

  const openComposer = (ai: boolean) => {
    if (composerOpen && isAIMode === ai) {
      setComposerOpen(false);
      return;
    }
    if (isAIMode !== ai) onToggleAIMode();
    setComposerOpen(true);
  };

  const totalCount =
    activeTab === 'browse'
      ? (browser.result?.total ?? 0)
      : activeTab === 'discover'
        ? session.publicTotal
        : cards.length;

  return (
    <ScrollView
      contentContainerClassName={classNames(
        'min-h-full',
        compact ? 'px-10 py-6' : 'px-14 py-9',
      )}
    >
      <View
        className={classNames(
          'mx-auto w-full max-w-7xl',
          compact ? 'gap-5' : 'gap-7',
        )}
      >
        <View className="flex-row items-center justify-between gap-4">
          <View className="flex-row items-center gap-4">
            <Image
              source={require('../../assets/icon.png')}
              accessibilityLabel="Zoff"
              className={classNames(
                'rounded-full',
                compact ? 'size-12' : 'size-14',
              )}
            />
            <View>
              <Text
                className={classNames(
                  'font-heading text-tv-text font-bold',
                  compact ? 'text-2xl' : 'text-3xl',
                )}
              >
                Zoff
              </Text>
              <Text className="font-heading text-tv-muted text-xs">
                Living Room Library
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-2.5">
            <NativeButton
              shape="pill"
              label="Discover"
              className="min-h-12 px-5"
              selected={activeTab === 'discover'}
              tone="secondary"
              onPress={() => selectTab('discover')}
            />
            <NativeButton
              shape="pill"
              label={
                session.recentRooms.length > 0
                  ? `Recent (${session.recentRooms.length})`
                  : 'Recent'
              }
              className="min-h-12 px-5"
              selected={activeTab === 'recent'}
              tone="secondary"
              onPress={() => selectTab('recent')}
            />
            <NativeButton
              shape="pill"
              label="Browse"
              className="min-h-12 px-5"
              selected={activeTab === 'browse'}
              tone="secondary"
              onPress={() => selectTab('browse')}
            />
          </View>

          <View className="flex-row items-center gap-2.5">
            <NativeButton
              shape="pill"
              label="Join / Create"
              icon="add"
              className="min-h-12 px-5"
              selected={composerOpen && !isAIMode}
              tone="secondary"
              onPress={() => openComposer(false)}
            />
            <NativeButton
              shape="pill"
              label="AI Generate"
              icon="sparkles"
              className="min-h-12 px-5"
              selected={composerOpen && isAIMode}
              tone={composerOpen && isAIMode ? 'primary' : 'secondary'}
              onPress={() => openComposer(true)}
            />
          </View>
        </View>

        {composerOpen && (
          <View
            className="border-tv-border bg-tv-card flex-row items-center gap-4 rounded-3xl border-2 px-5 py-4"
            onLayout={(event) => {
              const { y, height } = event.nativeEvent.layout;
              setComposerBottom(y + height);
            }}
          >
            <NativeField
              shape="pill"
              accessibilityLabel={isAIMode ? 'Playlist prompt' : 'Room name'}
              autoCapitalize="none"
              onChangeText={setValue}
              onSubmitEditing={submit}
              placeholder={placeholder}
              maxLength={
                isAIMode ? generatedPlaylistPromptMaxLength : roomNameMaxLength
              }
              inputClassName="h-14 min-h-0 pl-6 pr-6 pt-2.5 pb-4 text-lg"
              value={value}
              wrapperClassName="min-w-0 flex-1"
            />
            <NativeButton
              shape="pill"
              disabled={session.loading || !value.trim()}
              className="h-14 min-h-0 px-6"
              label={buttonLabel}
              onPress={submit}
              preferred
              tone="primary"
            />
            <NativeButton
              shape="pill"
              accessibilityLabel="Close room entry"
              icon="close"
              className="h-14 min-h-0 w-14 px-0"
              tone="secondary"
              onPress={() => setComposerOpen(false)}
            />
          </View>
        )}

        {activeTab === 'browse' && (
          <View className="border-tv-border bg-tv-card flex-row items-center gap-4 rounded-3xl border-2 px-5 py-3.5">
            <NativeField
              shape="pill"
              accessibilityLabel="Search public rooms"
              placeholder="Search public rooms by name…"
              value={browser.query}
              onChangeText={browser.setQuery}
              maxLength={100}
              onSubmitEditing={() => void browser.load(0)}
              inputClassName="h-13 min-h-0 pl-6 pr-6 pt-2 pb-3.5 text-lg"
              wrapperClassName="min-w-0 flex-1"
            />
            <NativeButton
              shape="pill"
              label="Search"
              icon="search"
              onPress={() => void browser.load(0)}
              disabled={browser.loading}
              className="h-13 min-h-0 px-6"
              tone="primary"
            />
          </View>
        )}

        <View className="flex-row items-center justify-between gap-4">
          <View className="flex-row items-center gap-3">
            <View className="bg-accent size-2.5 rounded-full" />
            <Text
              className={classNames(
                'font-heading text-tv-text font-bold',
                compact ? 'text-xl' : 'text-2xl',
              )}
            >
              {activeTab === 'discover'
                ? 'Live & Public Rooms'
                : activeTab === 'recent'
                  ? 'Recent Rooms'
                  : 'Browse All Rooms'}
            </Text>
            {totalCount > 0 && (
              <Text className="font-heading text-tv-muted text-sm">
                {cards.length} of {totalCount}
              </Text>
            )}
          </View>

          <View className="flex-row items-center gap-2">
            {roomTypeOptions.map((option) => (
              <NativeButton
                key={option.id}
                shape="pill"
                label={option.label}
                disabled={session.loading}
                focusable={!suggestionsShown}
                className="min-h-10 px-4"
                tone="secondary"
                selected={session.roomType === option.id}
                onPress={() => {
                  browser.showLive();
                  void sessionActions.changeRoomType(option.id);
                }}
              />
            ))}
          </View>
        </View>

        {Boolean(session.error) && (
          <View className="border-primary/40 bg-tv-card rounded-3xl border-2 px-6 py-4">
            <Text className="font-heading text-primary text-lg">
              {session.error}
            </Text>
          </View>
        )}

        {(browser.loading || session.loading) && cards.length === 0 && (
          <NativeCopy muted>Loading rooms…</NativeCopy>
        )}
        {Boolean(browser.error) && <NativeCopy>{browser.error}</NativeCopy>}

        {!browser.loading && !session.loading && cards.length === 0 && (
          <View className="border-tv-border bg-tv-card items-center gap-3 rounded-3xl border-2 px-10 py-14">
            <Text className="font-heading text-tv-text text-2xl font-bold">
              {activeTab === 'recent'
                ? 'No recent rooms yet'
                : activeTab === 'browse'
                  ? 'No rooms match your search'
                  : 'No public rooms active right now'}
            </Text>
            <Text className="font-heading text-tv-muted text-base">
              {activeTab === 'recent'
                ? 'Rooms you join on this TV will appear here for one-click access.'
                : 'Select Join / Create or AI Generate above to start a room.'}
            </Text>
          </View>
        )}

        <View className={classNames(compact ? 'gap-4' : 'gap-6')}>
          {roomRows.map((row) => (
            <View
              key={row.map((room) => room.id).join(':')}
              className={classNames('flex-row', compact ? 'gap-4' : 'gap-6')}
            >
              {row.map((room, colIndex) => {
                const currentItem = room.hasInlinePlayback
                  ? (room.currentPlaylistItem ?? null)
                  : (playbacks[room.id]?.playback.currentPlaylistItem ?? null);
                const labels = getRoomLabels(room.roomType);
                const focused = focusedCardId === room.id;

                return (
                  <View className="min-w-0 flex-1" key={room.id}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Join ${room.name}`}
                      hasTVPreferredFocus={
                        row === roomRows[0] && colIndex === 0 && !composerOpen
                      }
                      disabled={session.loading || browser.loading}
                      focusable={!suggestionsShown}
                      onFocus={() => setFocusedCardId(room.id)}
                      onBlur={() =>
                        setFocusedCardId((current) =>
                          current === room.id ? null : current,
                        )
                      }
                      onPress={() => void sessionActions.loadRoom(room.id)}
                      className={classNames(
                        'overflow-hidden rounded-3xl border-2 bg-tv-card',
                        focused ? 'border-accent' : 'border-tv-border',
                      )}
                      {...(focused && {
                        style: focusedCardScaleStyle,
                      })}
                    >
                      <View
                        className={classNames(
                          'relative w-full overflow-hidden bg-black',
                          compact ? 'h-36' : 'h-48',
                        )}
                      >
                        {currentItem?.thumbnailUrl && (
                          <ExpoImage
                            cachePolicy="memory-disk"
                            contentFit="cover"
                            recyclingKey={currentItem.id}
                            source={currentItem.thumbnailUrl}
                            style={coverImageStyle}
                          />
                        )}
                        {!currentItem?.thumbnailUrl && (
                          <View
                            className={classNames(
                              'size-full items-center justify-center',
                              room.roomType === 'WATCH'
                                ? 'bg-accent/15'
                                : 'bg-primary/15',
                            )}
                          >
                            <NativeIcon
                              color={
                                room.roomType === 'WATCH'
                                  ? '#00d9ff'
                                  : '#ff2e97'
                              }
                              definition={
                                room.roomType === 'WATCH'
                                  ? watchIcon
                                  : musicIcon
                              }
                              size={compact ? 36 : 48}
                            />
                          </View>
                        )}
                        {room.listenerCount !== undefined && (
                          <View className="absolute top-3 left-3 flex-row items-center gap-2 rounded-full bg-black/75 px-3 py-1">
                            <View
                              className={classNames(
                                'size-2 rounded-full',
                                room.listenerCount > 0
                                  ? 'bg-accent'
                                  : 'bg-tv-muted',
                              )}
                            />
                            <Text className="font-heading text-xs text-white">
                              {room.listenerCount} {labels.activity}
                            </Text>
                          </View>
                        )}
                        <View
                          className={classNames(
                            'absolute top-3 right-3 rounded-full px-2.5 py-1',
                            room.roomType === 'WATCH'
                              ? 'bg-accent/90'
                              : 'bg-primary/90',
                          )}
                        >
                          <Text className="font-heading text-xs text-white">
                            {room.roomType === 'WATCH' ? 'Watch' : 'Music'}
                          </Text>
                        </View>
                      </View>
                      <View className={classNames(compact ? 'p-4' : 'p-5')}>
                        <Text
                          numberOfLines={1}
                          className={classNames(
                            'font-heading text-tv-text font-bold',
                            compact ? 'text-lg' : 'text-xl',
                          )}
                        >
                          {room.name}
                        </Text>
                        <Text
                          numberOfLines={1}
                          className={classNames(
                            'font-heading text-tv-muted mt-1',
                            compact ? 'text-xs' : 'text-sm',
                          )}
                        >
                          {formatTvNowPlaying(
                            currentItem,
                            room.roomType,
                            room.playlistItemCount,
                          )}
                        </Text>
                      </View>
                    </Pressable>
                  </View>
                );
              })}
              {row.length < gridColumns &&
                spacerSlots
                  .slice(0, gridColumns - row.length)
                  .map((slot) => (
                    <View className="min-w-0 flex-1" key={slot} />
                  ))}
            </View>
          ))}
        </View>

        {activeTab === 'browse' &&
          browser.result &&
          browser.result.total > 12 && (
            <View className="flex-row items-center justify-between gap-4 pt-2">
              <NativeButton
                shape="pill"
                label="Previous"
                tone="secondary"
                className="min-h-12 px-6"
                disabled={browser.loading || browser.result.from === 0}
                onPress={() =>
                  void browser.load(
                    Math.max(0, (browser.result?.from ?? 0) - 12),
                  )
                }
              />
              <NativeCopy muted>
                Page {Math.floor(browser.result.from / 12) + 1} of{' '}
                {Math.ceil(browser.result.total / 12)}
              </NativeCopy>
              <NativeButton
                shape="pill"
                label="Next"
                tone="secondary"
                className="min-h-12 px-6"
                disabled={
                  browser.loading ||
                  browser.result.from + 12 >= browser.result.total
                }
                onPress={() =>
                  void browser.load((browser.result?.from ?? 0) + 12)
                }
              />
            </View>
          )}
        {suggestionsShown && (
          <RoomSuggestions
            rooms={suggestions}
            top={composerBottom}
            disabled={session.loading}
            onSelect={(room) => void sessionActions.loadRoom(room.id)}
          />
        )}
      </View>
    </ScrollView>
  );
}

const gridColumns = 3;
const spacerSlots = ['spacer-1', 'spacer-2'] as const;
const compactScreenWidth = 1100;
const compactScreenHeight = 560;
const coverImageStyle = { height: '100%' as const, width: '100%' as const };
const focusedCardScaleStyle = { transform: [{ scale: 1.03 }] };
