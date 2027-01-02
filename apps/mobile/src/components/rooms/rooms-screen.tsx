import {
  generatedPlaylistPromptMaxLength,
  limitRoomEntry,
  type PublicRoomV3,
  type RoomType,
  roomNameMaxLength,
} from '@vibes/models';
import { classNames } from '@vibes/shared';
import { PUBLIC_ROOM_PAGE_SIZE } from '@vibes/shared/constants';
import { useMutation } from '@vibes/shared/use-request';
import {
  NativeGenerativeFrame,
  NativeGenerativeInvitation,
  NativePressable as Pressable,
} from '@vibes/ui/native';
import { splitRoomSections } from '@vibes/ui/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Keyboard,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedRef,
  useAnimatedStyle,
  useScrollOffset,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import zoffLogo from '@/assets/images/splash-icon.png';
import { GenerationToggle } from '@/components/generation-toggle';
import { Button, Copy, Field, IconButton, Screen } from '@/components/native';
import { ScreenSafeArea as SafeAreaView } from '@/components/screen-safe-area';
import {
  ScrollEdgeFades,
  useScrollEdgeFades,
} from '@/components/scroll-edge-fades';
import { ZoffIcon } from '@/components/zoff-icon';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useGenerativeMotion } from '@/hooks/use-generative-motion';
import { useLandingPlaceholder } from '@/hooks/use-landing-placeholder';
import { useRoomLibraryPage } from '@/hooks/use-room-library-page';
import { useRoomNameSuggestions } from '@/hooks/use-room-name-suggestions';
import { useTabletLandscapeLayout } from '@/hooks/use-tablet-landscape-layout';
import { useRoomActions, useRoomSession } from '@/providers/app-provider';
import { usePhoneNavigationGeometry } from '@/providers/phone-navigation-provider';
import { useRoomLibrary } from '@/providers/room-library-provider';
import { updateRoomCreation } from '@/requests/update-room-creation';
import {
  formatRelativeVisit,
  type LibraryTab,
  type RoomTypeFilter,
} from '@/utils/room-library';
import { CreateRoomSheet } from './create-room-sheet';
import { type LibraryRow, RoomLibraryItem } from './room-library-item';
import { RoomScreen } from './room-screen';
import { RoomSuggestions } from './room-suggestions';

const libraryTabs: readonly { id: LibraryTab; label: string }[] = [
  { id: 'discover', label: 'Discover' },
  { id: 'recent', label: 'Recent' },
  { id: 'favourites', label: 'Favourites' },
  { id: 'mine', label: 'My Rooms' },
];

const roomTypeFilters: readonly { id: RoomTypeFilter; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'MUSIC', label: 'Music' },
  { id: 'WATCH', label: 'Watch' },
];

export function RoomsScreen() {
  const { clearance } = usePhoneNavigationGeometry();
  const { isTablet, width } = useTabletLandscapeLayout();
  const isWideGrid = isTablet || width >= 540;
  const gridColumns = width >= 1080 ? 3 : 2;
  const gridCardWidthClass = gridColumns === 3 ? 'w-[31.8%]' : 'w-[48.6%]';
  const searchParams = useLocalSearchParams<{
    roomId?: string | string[];
  }>();
  const router = useRouter();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { controllerRemote, loading, providers, room, roomId } =
    useRoomSession();
  const { setError, setRoomId, startGeneratedRoom } = useRoomActions();
  const [libraryRooms, { isFavourite, toggleFavourite }] = useRoomLibrary();
  const [, submitCreateRoom] = useMutation(updateRoomCreation);
  const { visible, generativeMotion } = useGenerativeMotion();
  const [
    {
      activeTab,
      roomType: roomTypeFilter,
      query: appliedSearchQuery,
      rooms,
      from,
      total,
      error: browseError,
      loading: browsing,
    },
    {
      refresh,
      search,
      selectTab: selectLibraryTab,
      selectType,
      goToPage,
      prefetchTab,
      prefetchType,
      prefetchPage,
    },
  ] = useRoomLibraryPage(
    libraryRooms,
    visible && !searchParams.roomId && !(room && roomId),
  );
  const createRoomType: RoomType =
    roomTypeFilter === 'WATCH' ? 'WATCH' : 'MUSIC';
  const watch = createRoomType === 'WATCH';
  const availableProviders = useMemo(
    () => providers.filter((provider) => !watch || provider === 'youtube'),
    [providers, watch],
  );

  const [value, setValue] = useState(roomId);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const landingScroll = useAnimatedRef<ScrollView>();
  const landingOffset = useScrollOffset(landingScroll);
  const libraryTop = useRef(0);
  const previousPage = useRef(from);
  const landingPosition = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.min(landingOffset.value, 0) }],
  }));

  const [createVisible, setCreateVisible] = useState(false);
  const [isAIMode, setIsAIMode] = useState(false);
  const [generationDiscovered, setGenerationDiscovered] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const suggestions = useRoomNameSuggestions(
    value,
    inputFocused && !searchOpen && !isAIMode && !loading,
  );
  const placeholder = useLandingPlaceholder(
    isAIMode,
    !searchOpen &&
      !inputFocused &&
      !value &&
      !room &&
      !loading &&
      activeTab === 'discover',
    watch,
  );
  const [generationLoading, setGenerationLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const consumedRoomLinkRef = useRef('');
  const refreshLogoOpacity = useSharedValue(0);
  const refreshLogoRotation = useSharedValue(0);
  const refreshLogoTranslateY = useSharedValue(-56);

  useEffect(() => setValue(roomId), [roomId]);

  useEffect(() => {
    if (browsing || previousPage.current === from) return;
    previousPage.current = from;
    if (landingOffset.value > libraryTop.current) {
      landingScroll.current?.scrollTo({
        y: libraryTop.current,
        animated: false,
      });
    }
  }, [browsing, from, landingOffset, landingScroll]);

  const refreshDiscovery = async () => {
    setRefreshing(true);
    await Promise.all([refresh(), waitForMinimumRefreshSpin()]);
    setRefreshing(false);
  };

  useEffect(() => {
    if (refreshing) {
      refreshLogoOpacity.value = withTiming(1, { duration: 120 });
      refreshLogoTranslateY.value = withTiming(0, { duration: 140 });
      refreshLogoRotation.value = withRepeat(
        withTiming(refreshLogoRotation.value + 360, {
          duration: refreshLogoRotationDurationMs,
          easing: Easing.linear,
        }),
        -1,
      );
      return;
    }

    cancelAnimation(refreshLogoRotation);
    refreshLogoOpacity.value = withTiming(0, { duration: 180 });
    refreshLogoTranslateY.value = withTiming(-56, { duration: 220 });
  }, [
    refreshLogoOpacity,
    refreshLogoRotation,
    refreshLogoTranslateY,
    refreshing,
  ]);

  const refreshLogoStyle = useAnimatedStyle(() => ({
    opacity: refreshLogoOpacity.value,
    transform: [
      { translateY: refreshLogoTranslateY.value },
      { rotate: `${refreshLogoRotation.value}deg` },
    ],
  }));

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (refreshing) return;

    const pullDistance = Math.min(
      Math.max(-event.nativeEvent.contentOffset.y, 0),
      refreshPullDistance,
    );
    const pullProgress = pullDistance / refreshPullDistance;
    refreshLogoOpacity.value = pullProgress;
    refreshLogoRotation.value = pullProgress * refreshPullRotation;
    refreshLogoTranslateY.value =
      -refreshLogoHiddenOffset + pullProgress * refreshLogoHiddenOffset;
  };
  const scrollEdgeFades = useScrollEdgeFades({ onScroll: handleScroll });

  const joinRoom = useCallback(
    async (roomName: string) => {
      if (!roomName.trim()) {
        setError('Enter a room name.');
        return;
      }

      if (controllerRemote) {
        setError(
          'Disconnect the active remote before joining a room on this device.',
        );
        return;
      }

      const result = await setRoomId(roomName);
      if (result === 'joined') {
        Keyboard.dismiss();
        return;
      }

      if (result === 'notFound') {
        setError('');
        setCreateVisible(true);
      }
    },
    [controllerRemote, setError, setRoomId],
  );

  useEffect(() => {
    const linkedRoomId = Array.isArray(searchParams.roomId)
      ? searchParams.roomId[0]
      : searchParams.roomId;

    if (!linkedRoomId || consumedRoomLinkRef.current === linkedRoomId) return;

    consumedRoomLinkRef.current = linkedRoomId;
    setValue(linkedRoomId);
    void joinRoom(linkedRoomId).finally(() => router.replace('/'));
  }, [joinRoom, router, searchParams.roomId]);

  const generateRoom = async () => {
    if (controllerRemote) {
      setError(
        'Disconnect the active remote before generating a room on this device.',
      );
      return;
    }

    const prompt = value.trim();
    if (!prompt) {
      setError('Describe the playlist you want.');
      return;
    }

    setGenerationLoading(true);
    const result = await submitCreateRoom({
      intent: 'generate',
      prompt,
      roomType: createRoomType,
    });
    setGenerationLoading(false);

    if (result.data?.intent !== 'generated') {
      setError(result.error || 'Could not start playlist generation.');
      return;
    }

    Keyboard.dismiss();
    await startGeneratedRoom(result.data.roomId);
  };

  const selectSuggestion = (suggestion: PublicRoomV3) => {
    setValue(suggestion.id);
    void joinRoom(suggestion.id);
  };

  const submitRoom = () => {
    if (loading || generationLoading) return;
    if (controllerRemote) {
      setError(
        'Disconnect the active remote before joining or creating a room.',
      );
      return;
    }

    if (isAIMode) {
      void generateRoom();
      return;
    }

    if (!value.trim()) {
      setCreateVisible(true);
      return;
    }

    void joinRoom(value);
  };

  const toggleAIMode = () => {
    setValue((current) => limitRoomEntry(current, !isAIMode));
    setIsAIMode(!isAIMode);
    setError('');
  };

  const handleCreated = async (roomName: string, roomPassword: string) => {
    const result = await setRoomId(roomName, roomPassword);
    if (result !== 'joined') return false;
    Keyboard.dismiss();
    return true;
  };

  const libraryMap = useMemo(
    () => new Map(libraryRooms.map((entry) => [entry.id, entry])),
    [libraryRooms],
  );

  const tabCounts = useMemo(
    () => ({
      recent: libraryRooms.filter((entry) => entry.visitedAt > 0).length,
      favourites: libraryRooms.filter((entry) => entry.favourite).length,
      mine: libraryRooms.filter((entry) => entry.admin).length,
    }),
    [libraryRooms],
  );

  const rows: LibraryRow[] = rooms.map((entry) => {
    const local = libraryMap.get(entry.id);
    return {
      ...entry,
      admin: Boolean(local?.admin),
      ...(activeTab !== 'discover' &&
        local && { visitedText: formatRelativeVisit(local.visitedAt) }),
    };
  });

  const { featured: featuredLive, remaining: listRows } = splitRoomSections(
    rows,
    activeTab === 'discover' && !appliedSearchQuery && from === 0,
  );

  if (room && roomId) {
    return <RoomScreen />;
  }

  let submitLabel = value.trim() ? 'Join' : 'Create';
  if (isAIMode) {
    submitLabel = generationLoading ? 'Generating…' : 'Generate';
  }
  if (loading) {
    submitLabel = 'Joining…';
  }

  const submitSearch = () => {
    Keyboard.dismiss();
    search(searchQuery);
  };

  const renderLibraryRow = (row: LibraryRow, featured: boolean) => (
    <RoomLibraryItem
      key={row.id}
      room={row}
      item={row.currentPlaylistItem ?? null}
      favourite={isFavourite(row.id)}
      featured={featured}
      wide={isWideGrid}
      widthClass={
        isWideGrid
          ? gridCardWidthClass
          : featured && featuredLive.length > 1
            ? 'w-[264px]'
            : 'w-full'
      }
      onJoin={() => {
        setValue(row.id);
        void joinRoom(row.id);
      }}
      onToggleFavourite={() =>
        toggleFavourite({ id: row.id, name: row.name, roomType: row.roomType })
      }
    />
  );

  return (
    <Screen>
      <SafeAreaView edges={['top']} className="flex-1">
        <View
          className="pointer-events-none absolute right-0 left-0 z-40 items-center"
          style={{ top: insets.top + refreshLogoTopSpacing }}
        >
          <Animated.Image
            className="size-12 rounded-full"
            source={zoffLogo}
            style={refreshLogoStyle}
          />
        </View>
        <View className="flex-1">
          <Animated.ScrollView
            automaticallyAdjustContentInsets={false}
            automaticallyAdjustsScrollIndicatorInsets={false}
            contentInsetAdjustmentBehavior="never"
            ref={landingScroll}
            contentContainerClassName="grow"
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={scrollEdgeFades.onContentSizeChange}
            onLayout={scrollEdgeFades.onLayout}
            onScroll={scrollEdgeFades.onScroll}
            refreshControl={
              <RefreshControl
                colors={['transparent']}
                progressBackgroundColor="transparent"
                refreshing={refreshing}
                tintColor="transparent"
                onRefresh={() => void refreshDiscovery()}
              />
            }
            scrollEventThrottle={16}
          >
            <View
              className="grow px-6 pt-4 pb-32 md:py-12"
              {...(clearance !== null && {
                style: { paddingBottom: clearance },
              })}
            >
              <Animated.View
                collapsable={false}
                className={classNames(
                  'mx-auto w-full',
                  isWideGrid ? 'max-w-5xl' : 'max-w-2xl',
                  isTablet && 'pt-10',
                )}
                style={landingPosition}
              >
                <View
                  ref={suggestions.containerRef}
                  collapsable={false}
                  className="gap-5"
                >
                  <View className="flex-row items-center justify-between gap-3">
                    <View className="flex-row items-center gap-3">
                      <Image
                        source={zoffLogo}
                        accessibilityLabel="Zoff"
                        className="size-10 rounded-full"
                      />
                      <Text className="font-heading text-mobile-text dark:text-mobile-dark-text text-2xl font-bold">
                        Zoff
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-2">
                      <IconButton
                        accessibilityLabel={
                          searchOpen ? 'Close room search' : 'Search rooms'
                        }
                        icon={searchOpen ? 'close' : 'search'}
                        disabled={generationLoading || loading}
                        onPress={() => {
                          setInputFocused(false);
                          if (searchOpen) {
                            setSearchQuery('');
                            if (appliedSearchQuery) search('');
                          }
                          setSearchOpen(!searchOpen);
                        }}
                      />
                      <IconButton
                        accessibilityLabel="Create room"
                        icon="add"
                        onPress={() => setCreateVisible(true)}
                      />
                    </View>
                  </View>

                  <View className="gap-0.5">
                    <View className="flex-row items-center justify-between gap-2">
                      <Text className="font-heading text-mobile-text dark:text-mobile-dark-text min-w-0 shrink text-base font-bold">
                        {searchOpen
                          ? 'Find a room'
                          : isAIMode
                            ? 'Generate with AI'
                            : 'Join or create'}
                      </Text>
                      {/* The compact track sits inside the full-height touch targets. */}
                      <View className="relative flex-row px-[3px]">
                        <View
                          pointerEvents="none"
                          className="border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card absolute inset-x-0 inset-y-[8px] rounded-full border"
                        />
                        {roomTypeFilters.map((filter) => {
                          const selected = roomTypeFilter === filter.id;
                          return (
                            <Pressable
                              key={filter.id}
                              accessibilityRole="tab"
                              accessibilityState={{ selected }}
                              disabled={generationLoading}
                              onPressIn={() => prefetchType(filter.id)}
                              onFocus={() => prefetchType(filter.id)}
                              onPress={() => {
                                setError('');
                                selectType(filter.id);
                              }}
                              className="min-h-touch min-w-touch relative items-center justify-center px-3 py-[15px] active:opacity-70"
                            >
                              {selected && (
                                <View
                                  pointerEvents="none"
                                  className="bg-mobile-surface dark:bg-primary/25 absolute inset-x-0 inset-y-[11px] rounded-full"
                                />
                              )}
                              <Text
                                className={classNames(
                                  'font-heading text-xs',
                                  selected
                                    ? 'text-mobile-text dark:text-mobile-dark-text font-bold'
                                    : 'text-mobile-muted dark:text-mobile-dark-muted',
                                )}
                              >
                                {filter.label}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>

                    {!searchOpen && (
                      <View
                        ref={suggestions.fieldRef}
                        collapsable={false}
                        onLayout={suggestions.measure}
                      >
                        <NativeGenerativeFrame
                          shape="pill"
                          active={isAIMode}
                          animate={generativeMotion}
                        >
                          <Field
                            accessibilityLabel={
                              isAIMode ? 'What’s the vibe?' : 'Room name'
                            }
                            autoCapitalize="none"
                            onFocus={() => setInputFocused(true)}
                            onBlur={() => setInputFocused(false)}
                            value={value}
                            onChangeText={(nextValue) => {
                              setValue(nextValue);
                              setError('');
                            }}
                            onSubmitEditing={submitRoom}
                            maxLength={
                              isAIMode
                                ? generatedPlaylistPromptMaxLength
                                : roomNameMaxLength
                            }
                            placeholder={placeholder}
                            trailingAction={
                              <View className="flex-row items-center gap-1.5">
                                <NativeGenerativeInvitation
                                  active={isAIMode}
                                  animate={
                                    generativeMotion &&
                                    (isAIMode || !generationDiscovered)
                                  }
                                >
                                  <GenerationToggle
                                    active={isAIMode}
                                    disabled={loading || generationLoading}
                                    inset
                                    label="Generate with AI"
                                    onPress={() => {
                                      setGenerationDiscovered(true);
                                      toggleAIMode();
                                    }}
                                  />
                                </NativeGenerativeInvitation>
                                <Pressable
                                  accessibilityRole="button"
                                  accessibilityLabel={submitLabel}
                                  disabled={loading || generationLoading}
                                  accessibilityState={{
                                    disabled: loading || generationLoading,
                                  }}
                                  onPress={submitRoom}
                                  className={classNames(
                                    'bg-primary min-h-touch items-center justify-center rounded-full px-4 active:opacity-80',
                                    (loading || generationLoading) &&
                                      'opacity-40',
                                  )}
                                >
                                  <Text className="font-heading text-mobile-dark-background text-sm font-bold">
                                    {submitLabel}
                                  </Text>
                                </Pressable>
                              </View>
                            }
                          />
                        </NativeGenerativeFrame>
                      </View>
                    )}

                    {searchOpen && (
                      <View className="flex-row items-center gap-2">
                        <View className="min-w-0 flex-1">
                          <Field
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            placeholder={
                              activeTab === 'discover'
                                ? 'Search public rooms by name'
                                : 'Filter saved rooms'
                            }
                            accessibilityLabel={
                              activeTab === 'discover'
                                ? 'Search public rooms'
                                : 'Filter saved rooms'
                            }
                            autoCapitalize="none"
                            returnKeyType="search"
                            onSubmitEditing={submitSearch}
                          />
                        </View>
                        <Button
                          label="Search"
                          tone="secondary"
                          disabled={browsing}
                          onPress={submitSearch}
                        />
                      </View>
                    )}
                  </View>

                  <View
                    onLayout={(event) => {
                      libraryTop.current = event.nativeEvent.layout.y;
                    }}
                    className="border-mobile-border bg-mobile-surface dark:border-mobile-dark-border dark:bg-mobile-dark-surface flex-row items-stretch rounded-3xl border p-1"
                  >
                    {libraryTabs.map((tab) => {
                      const selected = activeTab === tab.id;
                      const count =
                        tab.id === 'discover' ? undefined : tabCounts[tab.id];
                      return (
                        <Pressable
                          key={tab.id}
                          accessibilityRole="tab"
                          accessibilityLabel={
                            count ? `${tab.label}, ${count}` : tab.label
                          }
                          accessibilityState={{ selected }}
                          onPressIn={() => prefetchTab(tab.id)}
                          onFocus={() => prefetchTab(tab.id)}
                          onPress={() => selectLibraryTab(tab.id)}
                          className={classNames(
                            'min-h-touch min-w-0 grow shrink items-center justify-center rounded-full px-1 active:opacity-75',
                            selected && 'bg-mobile-card dark:bg-primary/25',
                          )}
                        >
                          <Text
                            className={classNames(
                              'font-heading text-center text-sm',
                              selected
                                ? 'text-mobile-text dark:text-mobile-dark-text font-bold'
                                : 'text-mobile-muted dark:text-mobile-dark-muted',
                            )}
                          >
                            {tab.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  {Boolean(browseError) && <Copy muted>{browseError}</Copy>}

                  {featuredLive.length > 0 && (
                    <View className="gap-3">
                      <Text className="font-heading text-mobile-text dark:text-mobile-dark-text text-lg font-bold">
                        Live now
                      </Text>
                      {featuredLive.length === 1 &&
                        featuredLive[0] &&
                        renderLibraryRow(featuredLive[0], true)}
                      {featuredLive.length > 1 && isWideGrid && (
                        <View className="flex-row flex-wrap gap-4">
                          {featuredLive.map((row) =>
                            renderLibraryRow(row, true),
                          )}
                        </View>
                      )}
                      {featuredLive.length > 1 && !isWideGrid && (
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          decelerationRate="fast"
                          snapToInterval={276}
                          contentContainerClassName="gap-[12px] pr-2"
                        >
                          {featuredLive.map((row) =>
                            renderLibraryRow(row, true),
                          )}
                        </ScrollView>
                      )}
                    </View>
                  )}

                  <View className="gap-3">
                    {(listRows.length > 0 || browsing) && (
                      <View className="flex-row items-center justify-between gap-2">
                        <Text
                          numberOfLines={1}
                          className="font-heading text-mobile-text dark:text-mobile-dark-text min-w-0 shrink text-lg font-bold"
                        >
                          {activeTab === 'discover'
                            ? appliedSearchQuery
                              ? `Results for "${appliedSearchQuery}"`
                              : featuredLive.length > 0
                                ? 'More rooms'
                                : 'Public rooms'
                            : activeTab === 'recent'
                              ? 'Recent Rooms'
                              : activeTab === 'favourites'
                                ? 'Favourite Rooms'
                                : 'My Rooms'}
                        </Text>
                        {(browsing ||
                          (activeTab === 'discover' && total > 0)) && (
                          <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs">
                            {browsing
                              ? 'Loading rooms…'
                              : rows.length < total
                                ? `${rows.length} of ${total} public`
                                : `${total} in total`}
                          </Text>
                        )}
                        {!browsing &&
                          activeTab !== 'discover' &&
                          rows.length > 0 && (
                            <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs">
                              {total} saved
                            </Text>
                          )}
                      </View>
                    )}

                    {listRows.length > 0 && (
                      <View
                        className={classNames(
                          isWideGrid ? 'flex-row flex-wrap gap-4' : 'gap-1',
                        )}
                      >
                        {listRows.map((row) => renderLibraryRow(row, false))}
                      </View>
                    )}

                    {rows.length === 0 && !browsing && (
                      <View className="border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card items-center gap-3 rounded-3xl border px-5 py-8">
                        <View className="border-mobile-border bg-mobile-surface dark:border-mobile-dark-border dark:bg-mobile-dark-surface size-12 items-center justify-center rounded-full border">
                          <ZoffIcon
                            color={theme.muted}
                            name={
                              activeTab === 'discover'
                                ? 'discover'
                                : activeTab === 'recent'
                                  ? 'recent'
                                  : activeTab === 'favourites'
                                    ? 'favourite'
                                    : 'mine'
                            }
                            size={22}
                          />
                        </View>
                        <Text className="font-heading text-mobile-text dark:text-mobile-dark-text text-center text-base font-bold">
                          {appliedSearchQuery
                            ? 'No matching rooms'
                            : 'Nothing here yet'}
                        </Text>
                        <Copy muted>
                          {appliedSearchQuery
                            ? 'Try another name or room type.'
                            : activeTab === 'discover'
                              ? 'No public rooms match right now. Start your own room above.'
                              : activeTab === 'recent'
                                ? 'Rooms you join on this device will appear here.'
                                : activeTab === 'favourites'
                                  ? 'Tap the heart on any room to pin it here.'
                                  : 'Rooms where you sign in as admin will appear here.'}
                        </Copy>
                        {activeTab !== 'discover' && (
                          <Button
                            label="Discover rooms"
                            tone="secondary"
                            onPress={() => selectLibraryTab('discover')}
                          />
                        )}
                      </View>
                    )}

                    {total > PUBLIC_ROOM_PAGE_SIZE && (
                      <View className="flex-row items-center justify-between gap-2 pt-1">
                        <Button
                          label="Previous"
                          tone="secondary"
                          disabled={browsing || from === 0}
                          onIntent={() =>
                            prefetchPage(from - PUBLIC_ROOM_PAGE_SIZE)
                          }
                          onPress={() => goToPage(from - PUBLIC_ROOM_PAGE_SIZE)}
                        />
                        <Copy muted>
                          {Math.floor(from / PUBLIC_ROOM_PAGE_SIZE) + 1} /{' '}
                          {Math.ceil(total / PUBLIC_ROOM_PAGE_SIZE)}
                        </Copy>
                        <Button
                          label="Next"
                          tone="secondary"
                          disabled={
                            browsing || from + PUBLIC_ROOM_PAGE_SIZE >= total
                          }
                          onIntent={() =>
                            prefetchPage(from + PUBLIC_ROOM_PAGE_SIZE)
                          }
                          onPress={() => goToPage(from + PUBLIC_ROOM_PAGE_SIZE)}
                        />
                      </View>
                    )}
                  </View>
                  {!searchOpen && suggestions.anchor && (
                    <RoomSuggestions
                      rooms={suggestions.rooms}
                      anchor={suggestions.anchor}
                      onSelect={selectSuggestion}
                    />
                  )}
                </View>
              </Animated.View>
            </View>
          </Animated.ScrollView>
          <ScrollEdgeFades
            backgroundColor={theme.background}
            bottomVisible={scrollEdgeFades.bottomVisible}
            topVisible={scrollEdgeFades.topVisible}
          />
        </View>
      </SafeAreaView>
      <CreateRoomSheet
        roomType={createRoomType}
        initialName={isAIMode ? '' : value}
        providers={availableProviders}
        visible={createVisible}
        onClose={() => setCreateVisible(false)}
        onCreated={handleCreated}
      />
    </Screen>
  );
}

const refreshLogoRotationDurationMs = 900;
const refreshLogoTopSpacing = 12;
const refreshLogoHiddenOffset = 56;
const refreshPullDistance = 120;
const refreshPullRotation = 360;
const minimumRefreshSpinMs = 500;

function waitForMinimumRefreshSpin() {
  return new Promise((resolve) => setTimeout(resolve, minimumRefreshSpinMs));
}
