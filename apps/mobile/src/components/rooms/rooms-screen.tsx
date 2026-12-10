import {
  generatedPlaylistPromptMaxLength,
  limitRoomEntry,
  type PlaylistItem,
  type PublicRoomResultV3,
  type PublicRoomV3,
  type RoomType,
  roomNameMaxLength,
} from '@vibes/models';
import { classNames } from '@vibes/shared';
import { useMutation, useRequest } from '@vibes/shared/use-request';
import {
  NativeGenerativeFrame,
  NativeGenerativeInvitation,
  NativePressable as Pressable,
} from '@vibes/ui/native';
import { getRoomLabels } from '@vibes/ui/shared';
import { Image as ExpoImage } from 'expo-image';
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
import { Button, Copy, Field, IconButton, Screen } from '@/components/native';
import { ScreenSafeArea as SafeAreaView } from '@/components/screen-safe-area';
import {
  ScrollEdgeFades,
  useScrollEdgeFades,
} from '@/components/scroll-edge-fades';
import { ZoffIcon, type ZoffIconName } from '@/components/zoff-icon';
import { mobileRoomPageSize } from '@/constants/public-rooms';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useGenerativeMotion } from '@/hooks/use-generative-motion';
import { useLandingPlaceholder } from '@/hooks/use-landing-placeholder';
import { useRoomNameSuggestions } from '@/hooks/use-room-name-suggestions';
import { useRoomPlaybacks } from '@/hooks/use-room-playbacks';
import { useTabletLandscapeLayout } from '@/hooks/use-tablet-landscape-layout';
import { useRoomActions, useRoomSession } from '@/providers/app-provider';
import { useInitialData } from '@/providers/initial-data-provider';
import { usePhoneNavigationGeometry } from '@/providers/phone-navigation-provider';
import { useRoomLibrary } from '@/providers/room-library-provider';
import { loadDiscovery } from '@/requests/load-discovery';
import { loadPublicRooms } from '@/requests/load-public-rooms';
import { updateRoomCreation } from '@/requests/update-room-creation';
import {
  formatRelativeVisit,
  type LibraryTab,
  type RoomTypeFilter,
} from '@/utils/room-library';
import { CreateRoomSheet } from './create-room-sheet';
import { RoomScreen } from './room-screen';
import { RoomSuggestions } from './room-suggestions';

interface LibraryRow {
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

const libraryTabs: readonly {
  id: LibraryTab;
  label: string;
  icon: ZoffIconName;
}[] = [
  { id: 'discover', label: 'Discover', icon: 'discover' },
  { id: 'recent', label: 'Recent', icon: 'recent' },
  { id: 'favourites', label: 'Favourites', icon: 'favourite' },
  { id: 'mine', label: 'My Rooms', icon: 'mine' },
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
  const discovery = useInitialData().discovery;
  const [, discoveryFetcherLoad] = useRequest(loadDiscovery);
  const [, roomBrowserLoad] = useRequest(loadPublicRooms);
  const [, submitCreateRoom] = useMutation(updateRoomCreation);

  const [activeTab, setActiveTab] = useState<LibraryTab>('discover');
  const [roomTypeFilter, setRoomTypeFilter] = useState<RoomTypeFilter>('ALL');
  const createRoomType: RoomType =
    roomTypeFilter === 'WATCH' ? 'WATCH' : 'MUSIC';
  const watch = createRoomType === 'WATCH';
  const availableProviders = useMemo(
    () => providers.filter((provider) => !watch || provider === 'youtube'),
    [providers, watch],
  );

  const [value, setValue] = useState(roomId);
  const [discoveryData, setDiscoveryData] = useState(discovery);
  const [searchResult, setSearchResult] = useState<PublicRoomResultV3 | null>(
    null,
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [appliedSearchQuery, setAppliedSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [browseError, setBrowseError] = useState('');
  const [browsing, setBrowsing] = useState(false);
  const browseRequest = useRef(0);
  const landingScroll = useAnimatedRef<ScrollView>();
  const landingOffset = useScrollOffset(landingScroll);
  const landingPosition = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.min(landingOffset.value, 0) }],
  }));

  const [createVisible, setCreateVisible] = useState(false);
  const [isAIMode, setIsAIMode] = useState(false);
  const [generationDiscovered, setGenerationDiscovered] = useState(false);
  const generativeMotion = useGenerativeMotion();
  const [inputFocused, setInputFocused] = useState(false);
  const suggestions = useRoomNameSuggestions(
    value,
    inputFocused && !isAIMode && !loading,
  );
  const placeholder = useLandingPlaceholder(
    isAIMode,
    !inputFocused && !value && !room && !loading && activeTab === 'discover',
    watch,
  );
  const [generationLoading, setGenerationLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const consumedRoomLinkRef = useRef('');
  const hadRoomRef = useRef(Boolean(room && roomId));
  const refreshLogoOpacity = useSharedValue(0);
  const refreshLogoRotation = useSharedValue(0);
  const refreshLogoTranslateY = useSharedValue(-56);

  useEffect(() => setValue(roomId), [roomId]);
  useEffect(() => {
    if (roomTypeFilter === 'ALL') setDiscoveryData(discovery);
  }, [discovery, roomTypeFilter]);

  const refreshDiscovery = useCallback(async () => {
    const requestId = ++browseRequest.current;
    setRefreshing(true);
    const [result] = await Promise.all([
      discoveryFetcherLoad({
        params: {
          ...(roomTypeFilter !== 'ALL' && { roomType: roomTypeFilter }),
        },
      }),
      waitForMinimumRefreshSpin(),
    ]);

    if (requestId !== browseRequest.current) return;

    if (result.data) {
      setDiscoveryData(result.data);
      setSearchResult(null);
      setAppliedSearchQuery('');
      setBrowseError('');
    }

    setRefreshing(false);
  }, [discoveryFetcherLoad, roomTypeFilter]);

  const changeRoomTypeFilter = async (nextFilter: RoomTypeFilter) => {
    if (nextFilter === roomTypeFilter) return;

    const requestId = ++browseRequest.current;
    setRefreshing(false);
    setRoomTypeFilter(nextFilter);
    setError('');
    setSearchResult(null);
    setAppliedSearchQuery('');
    setBrowseError('');

    if (activeTab !== 'discover') return;

    setBrowsing(true);
    const result = await discoveryFetcherLoad({
      params: {
        ...(nextFilter !== 'ALL' && { roomType: nextFilter }),
      },
    });

    if (requestId !== browseRequest.current) return;

    if (result.data) setDiscoveryData(result.data);
    setBrowseError(result.error);
    setBrowsing(false);
  };

  const runPublicSearch = async (from = 0, nextQuery = searchQuery) => {
    Keyboard.dismiss();
    const trimmed = nextQuery.trim();
    const requestId = ++browseRequest.current;
    setAppliedSearchQuery(trimmed);

    if (!trimmed && from === 0) {
      setSearchResult(null);
      setBrowseError('');
      setBrowsing(false);
      return;
    }

    setBrowsing(true);
    const result = await roomBrowserLoad({
      params: {
        live: 'false',
        from: String(from),
        q: trimmed,
        ...(roomTypeFilter !== 'ALL' && { roomType: roomTypeFilter }),
      },
    });

    if (requestId !== browseRequest.current) return;

    setSearchResult(result.data);
    setBrowseError(result.error);
    setBrowsing(false);
  };

  useEffect(() => {
    const hasRoom = Boolean(room && roomId);
    const leftRoom = hadRoomRef.current && !hasRoom;
    hadRoomRef.current = hasRoom;

    if (leftRoom) void refreshDiscovery();
  }, [refreshDiscovery, room, roomId]);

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

  const rawDiscoverRooms: PublicRoomV3[] = useMemo(() => {
    const source = searchResult
      ? searchResult.rooms
      : (discoveryData?.publicRooms ?? []);
    if (roomTypeFilter === 'ALL') return source;
    return source.filter((item) => item.roomType === roomTypeFilter);
  }, [discoveryData?.publicRooms, roomTypeFilter, searchResult]);

  const rows: LibraryRow[] = useMemo(() => {
    if (activeTab === 'discover') {
      return rawDiscoverRooms.map((entry) => ({
        id: entry.id,
        name: entry.name,
        roomType: entry.roomType,
        listenerCount: entry.listenerCount,
        playlistItemCount: entry.playlistItemCount,
        ...(entry.currentPlaylistItem !== undefined && {
          currentPlaylistItem: entry.currentPlaylistItem,
          hasInlinePlayback: true,
        }),
        admin: Boolean(libraryMap.get(entry.id)?.admin),
      }));
    }

    const filterQuery = appliedSearchQuery.toLowerCase();
    return libraryRooms
      .filter((entry) => {
        if (activeTab === 'recent') return entry.visitedAt > 0;
        if (activeTab === 'favourites') return entry.favourite;
        return entry.admin;
      })
      .filter(
        (entry) =>
          (roomTypeFilter === 'ALL' || entry.roomType === roomTypeFilter) &&
          (!filterQuery || entry.name.toLowerCase().includes(filterQuery)),
      )
      .sort((a, b) => (activeTab === 'recent' ? b.visitedAt - a.visitedAt : 0))
      .map((entry) => ({
        id: entry.id,
        name: entry.name,
        roomType: entry.roomType,
        visitedText: formatRelativeVisit(entry.visitedAt),
        admin: entry.admin,
      }));
  }, [
    activeTab,
    appliedSearchQuery,
    libraryMap,
    libraryRooms,
    rawDiscoverRooms,
    roomTypeFilter,
  ]);

  const playbackIds = useMemo(
    () =>
      rows
        .slice(0, 18)
        .filter((row) => !row.hasInlinePlayback)
        .map((row) => row.id),
    [rows],
  );
  const playbacks = useRoomPlaybacks(playbackIds);
  const getRowPlaybackItem = (row: LibraryRow) =>
    row.hasInlinePlayback
      ? (row.currentPlaylistItem ?? null)
      : (playbacks[row.id]?.playback.currentPlaylistItem ?? null);

  const featuredLive = useMemo(() => {
    if (activeTab !== 'discover' || appliedSearchQuery) return [];
    return rows.filter((row) => (row.listenerCount ?? 0) > 0).slice(0, 3);
  }, [activeTab, appliedSearchQuery, rows]);

  const listRows = useMemo(() => {
    if (featuredLive.length === 0) return rows;
    const featuredIds = new Set(featuredLive.map((row) => row.id));
    return rows.filter((row) => !featuredIds.has(row.id));
  }, [featuredLive, rows]);

  if (room && roomId) {
    return <RoomScreen />;
  }

  const publicTotal = searchResult?.total ?? discoveryData?.publicTotal ?? 0;
  let submitLabel = value.trim() ? 'Join' : 'Create';
  if (isAIMode) {
    submitLabel = generationLoading ? 'Generating…' : 'Generate';
  }
  if (loading) {
    submitLabel = 'Joining…';
  }

  const renderLiveCard = (row: LibraryRow) => {
    const item = getRowPlaybackItem(row);
    const labels = getRoomLabels(row.roomType);
    const fav = isFavourite(row.id);

    return (
      <View
        key={row.id}
        className={classNames(
          'border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card overflow-hidden rounded-3xl border',
          featuredLive.length === 1
            ? 'w-full'
            : isWideGrid
              ? gridCardWidthClass
              : 'w-72',
        )}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Join ${row.name}`}
          onPress={() => {
            setValue(row.id);
            void joinRoom(row.id);
          }}
          className="active:opacity-85"
        >
          <View
            className={classNames(
              'relative w-full overflow-hidden bg-black',
              isWideGrid ? 'h-52' : 'h-40',
            )}
          >
            {item?.thumbnailUrl && (
              <ExpoImage
                cachePolicy="memory-disk"
                contentFit="cover"
                recyclingKey={item.id}
                source={item.thumbnailUrl}
                style={coverImageStyle}
              />
            )}
            {!item?.thumbnailUrl && (
              <View
                className={classNames(
                  'size-full items-center justify-center',
                  row.roomType === 'WATCH' ? 'bg-accent/20' : 'bg-primary/20',
                )}
              >
                <ZoffIcon
                  color={row.roomType === 'WATCH' ? theme.accent : theme.pink}
                  name={row.roomType === 'WATCH' ? 'watch' : 'music'}
                  size={40}
                />
              </View>
            )}
            <View className="bg-mobile-dark-background/85 absolute top-3 left-3 flex-row items-center gap-1.5 rounded-full px-3 py-1">
              <View className="bg-accent size-2 rounded-full" />
              <Text className="font-heading text-xs text-white">
                {row.listenerCount ?? 0} {labels.activity}
              </Text>
            </View>
            <View
              className={classNames(
                'absolute top-3 right-3 rounded-full px-2.5 py-1',
                row.roomType === 'WATCH' ? 'bg-accent/90' : 'bg-primary/90',
              )}
            >
              <Text className="font-heading text-xs text-white">
                {row.roomType === 'WATCH' ? 'Watch' : 'Music'}
              </Text>
            </View>
          </View>
          <View className="flex-row items-center gap-3 px-4 py-3.5">
            <View className="min-w-0 flex-1 gap-0.5">
              <Text
                numberOfLines={1}
                className="font-heading text-mobile-text dark:text-mobile-dark-text text-lg font-bold"
              >
                {row.name}
              </Text>
              <Text
                numberOfLines={1}
                className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs"
              >
                {formatNowPlayingLine(item, row)}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${fav ? 'Remove' : 'Add'} ${row.name} ${fav ? 'from' : 'to'} favourites`}
              accessibilityState={{ selected: fav }}
              onPress={() =>
                toggleFavourite({
                  id: row.id,
                  name: row.name,
                  roomType: row.roomType,
                })
              }
              className={classNames(
                'size-10 items-center justify-center rounded-full border active:opacity-70',
                fav && 'border-primary/40 bg-primary/15',
                !fav &&
                  'border-mobile-border bg-mobile-surface dark:border-mobile-dark-border dark:bg-mobile-dark-surface',
              )}
            >
              <ZoffIcon
                color={fav ? theme.pink : theme.muted}
                name={fav ? 'favouriteFilled' : 'favourite'}
                size={18}
              />
            </Pressable>
          </View>
        </Pressable>
      </View>
    );
  };

  const renderLibraryRow = (row: LibraryRow) => {
    const item = getRowPlaybackItem(row);
    const labels = getRoomLabels(row.roomType);
    const fav = isFavourite(row.id);
    const isLive = row.listenerCount !== undefined && row.listenerCount > 0;

    if (isWideGrid) {
      return (
        <View
          key={row.id}
          className={classNames(
            'border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card min-w-0 overflow-hidden rounded-3xl border',
            gridCardWidthClass,
          )}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Join ${row.name}`}
            onPress={() => {
              setValue(row.id);
              void joinRoom(row.id);
            }}
            className="active:opacity-85"
          >
            <View className="relative h-44 w-full overflow-hidden bg-black">
              {item?.thumbnailUrl && (
                <ExpoImage
                  cachePolicy="memory-disk"
                  contentFit="cover"
                  recyclingKey={item.id}
                  source={item.thumbnailUrl}
                  style={coverImageStyle}
                />
              )}
              {!item?.thumbnailUrl && (
                <View
                  className={classNames(
                    'size-full items-center justify-center',
                    row.roomType === 'WATCH' ? 'bg-accent/20' : 'bg-primary/20',
                  )}
                >
                  <ZoffIcon
                    color={row.roomType === 'WATCH' ? theme.accent : theme.pink}
                    name={row.roomType === 'WATCH' ? 'watch' : 'music'}
                    size={40}
                  />
                </View>
              )}
              <View className="bg-mobile-dark-background/85 absolute top-3 left-3 flex-row items-center gap-1.5 rounded-full px-3 py-1">
                {isLive && <View className="bg-accent size-2 rounded-full" />}
                <Text className="font-heading text-xs text-white">
                  {isLive
                    ? `${row.listenerCount} ${labels.activity}`
                    : row.listenerCount === undefined && row.visitedText
                      ? row.visitedText
                      : `${row.playlistItemCount ?? 0} ${labels.items}`}
                </Text>
              </View>
              <View
                className={classNames(
                  'absolute top-3 right-3 rounded-full px-2.5 py-1',
                  row.roomType === 'WATCH' ? 'bg-accent/90' : 'bg-primary/90',
                )}
              >
                <Text className="font-heading text-xs text-white">
                  {row.roomType === 'WATCH' ? 'Watch' : 'Music'}
                </Text>
              </View>
            </View>
            <View className="flex-row items-center gap-3 px-4 py-3.5">
              <View className="min-w-0 flex-1 gap-1">
                <View className="flex-row items-center gap-2">
                  <Text
                    numberOfLines={1}
                    className="font-heading text-mobile-text dark:text-mobile-dark-text min-w-0 shrink text-lg font-bold"
                  >
                    {row.name}
                  </Text>
                  {row.admin && (
                    <View className="bg-mobile-surface dark:bg-mobile-dark-surface shrink-0 rounded-full px-2 py-0.5">
                      <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-[10px]">
                        Admin
                      </Text>
                    </View>
                  )}
                </View>
                <Text
                  numberOfLines={1}
                  className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs"
                >
                  {formatNowPlayingLine(item, row)}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${fav ? 'Remove' : 'Add'} ${row.name} ${fav ? 'from' : 'to'} favourites`}
                accessibilityState={{ selected: fav }}
                onPress={() =>
                  toggleFavourite({
                    id: row.id,
                    name: row.name,
                    roomType: row.roomType,
                  })
                }
                className={classNames(
                  'size-10 shrink-0 items-center justify-center rounded-full border active:opacity-70',
                  fav && 'border-primary/40 bg-primary/15',
                  !fav &&
                    'border-mobile-border bg-mobile-surface dark:border-mobile-dark-border dark:bg-mobile-dark-surface',
                )}
              >
                <ZoffIcon
                  color={fav ? theme.pink : theme.muted}
                  name={fav ? 'favouriteFilled' : 'favourite'}
                  size={18}
                />
              </Pressable>
            </View>
          </Pressable>
        </View>
      );
    }

    return (
      <View key={row.id} className="w-full min-w-0">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Join ${row.name}`}
          className="border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card w-full flex-row items-center gap-3 rounded-3xl border px-3.5 py-3 active:opacity-75"
          onPress={() => {
            setValue(row.id);
            void joinRoom(row.id);
          }}
        >
          <View className="size-12 shrink-0 overflow-hidden rounded-lg bg-black">
            {item?.thumbnailUrl && (
              <ExpoImage
                cachePolicy="memory-disk"
                contentFit="cover"
                recyclingKey={item.id}
                source={item.thumbnailUrl}
                style={coverImageStyle}
              />
            )}
            {!item?.thumbnailUrl && (
              <View
                className={classNames(
                  'size-full items-center justify-center',
                  row.roomType === 'WATCH' ? 'bg-accent/20' : 'bg-primary/20',
                )}
              >
                <ZoffIcon
                  color={row.roomType === 'WATCH' ? theme.accent : theme.pink}
                  name={row.roomType === 'WATCH' ? 'watch' : 'music'}
                  size={20}
                />
              </View>
            )}
          </View>
          <View className="min-w-0 flex-1 gap-0.5">
            <View className="flex-row items-center gap-2">
              <Text
                numberOfLines={1}
                className="font-heading text-mobile-text dark:text-mobile-dark-text min-w-0 shrink text-base font-bold"
              >
                {row.name}
              </Text>
              <View
                className={classNames(
                  'shrink-0 rounded-full px-2 py-0.5',
                  row.roomType === 'WATCH' ? 'bg-accent/15' : 'bg-primary/15',
                )}
              >
                <Text
                  className={classNames(
                    'font-heading text-[10px]',
                    row.roomType === 'WATCH' ? 'text-accent' : 'text-primary',
                  )}
                >
                  {row.roomType === 'WATCH' ? 'Watch' : 'Music'}
                </Text>
              </View>
              {row.admin && (
                <View className="bg-mobile-surface dark:bg-mobile-dark-surface shrink-0 rounded-full px-2 py-0.5">
                  <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-[10px]">
                    Admin
                  </Text>
                </View>
              )}
            </View>
            <Text
              numberOfLines={1}
              className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs"
            >
              {formatNowPlayingLine(item, row)}
            </Text>
          </View>
          <View className="shrink-0 flex-row items-center gap-2">
            {row.listenerCount !== undefined && row.listenerCount > 0 && (
              <View className="bg-accent/15 flex-row items-center gap-1 rounded-full px-2.5 py-1">
                <View className="bg-accent size-1.5 rounded-full" />
                <Text className="font-heading text-accent text-xs">
                  {row.listenerCount}
                </Text>
              </View>
            )}
            {row.listenerCount === undefined && Boolean(row.visitedText) && (
              <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs">
                {row.visitedText}
              </Text>
            )}
            {row.listenerCount === 0 && (
              <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs">
                {row.playlistItemCount ?? 0} {labels.items}
              </Text>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${fav ? 'Remove' : 'Add'} ${row.name} ${fav ? 'from' : 'to'} favourites`}
              accessibilityState={{ selected: fav }}
              onPress={() =>
                toggleFavourite({
                  id: row.id,
                  name: row.name,
                  roomType: row.roomType,
                })
              }
              className="size-9 items-center justify-center rounded-full active:opacity-60"
            >
              <ZoffIcon
                color={fav ? theme.pink : theme.muted}
                name={fav ? 'favouriteFilled' : 'favourite'}
                size={16}
              />
            </Pressable>
          </View>
        </Pressable>
      </View>
    );
  };

  return (
    <Screen>
      <SafeAreaView edges={['top']} style={safeAreaStyle}>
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
                      <View>
                        <Text className="font-heading text-mobile-text dark:text-mobile-dark-text text-2xl font-bold">
                          Zoff
                        </Text>
                        <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs">
                          Library &amp; Live Rooms
                        </Text>
                      </View>
                    </View>
                    <View className="flex-row items-center gap-2">
                      <IconButton
                        accessibilityLabel={
                          searchOpen ? 'Close room search' : 'Search rooms'
                        }
                        icon="search"
                        onPress={() => setSearchOpen((open) => !open)}
                      />
                      <IconButton
                        accessibilityLabel="Create room"
                        icon="add"
                        onPress={() => setCreateVisible(true)}
                      />
                    </View>
                  </View>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerClassName="gap-2 py-0.5"
                  >
                    {libraryTabs.map((tab) => {
                      const selected = activeTab === tab.id;
                      const badge =
                        tab.id === 'discover' ? undefined : tabCounts[tab.id];
                      return (
                        <Pressable
                          key={tab.id}
                          accessibilityRole="tab"
                          accessibilityState={{ selected }}
                          onPress={() => setActiveTab(tab.id)}
                          className={classNames(
                            'min-h-10 flex-row items-center gap-2 rounded-full border px-4 py-2 active:opacity-75',
                            selected &&
                              'border-accent bg-accent/15 dark:bg-accent/20',
                            !selected &&
                              'border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card',
                          )}
                        >
                          <ZoffIcon
                            color={selected ? theme.accent : theme.muted}
                            name={tab.icon}
                            size={15}
                          />
                          <Text
                            className={classNames(
                              'font-heading text-sm',
                              selected
                                ? 'text-mobile-text dark:text-mobile-dark-text font-bold'
                                : 'text-mobile-muted dark:text-mobile-dark-muted',
                            )}
                          >
                            {tab.label}
                          </Text>
                          {badge !== undefined && badge > 0 && (
                            <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs">
                              {badge}
                            </Text>
                          )}
                        </Pressable>
                      );
                    })}
                  </ScrollView>

                  <View className="gap-2.5">
                    <View className="flex-row items-center justify-between gap-2">
                      <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted px-1 text-xs uppercase">
                        {isAIMode ? 'Generate with AI' : 'Join or create'}
                      </Text>
                      <View className="border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card flex-row rounded-full border p-0.5">
                        {roomTypeFilters.map((filter) => {
                          const selected = roomTypeFilter === filter.id;
                          return (
                            <Pressable
                              key={filter.id}
                              accessibilityRole="tab"
                              accessibilityState={{ selected }}
                              disabled={generationLoading}
                              onPress={() =>
                                void changeRoomTypeFilter(filter.id)
                              }
                              className={classNames(
                                'rounded-full px-3 py-1',
                                selected &&
                                  'bg-mobile-surface dark:bg-mobile-dark-surface',
                              )}
                            >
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
                          inputClassName="min-h-12 pl-5 pr-32 pt-2 pb-3.5 text-base"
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
                                <Pressable
                                  accessibilityLabel={
                                    isAIMode
                                      ? 'Turn off AI mode'
                                      : 'Generate with AI'
                                  }
                                  accessibilityRole="switch"
                                  accessibilityState={{ checked: isAIMode }}
                                  className={classNames(
                                    'size-9 items-center justify-center rounded-full border active:opacity-70',
                                    isAIMode && 'border-accent bg-accent',
                                    !isAIMode &&
                                      'border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card',
                                  )}
                                  onPress={() => {
                                    setGenerationDiscovered(true);
                                    toggleAIMode();
                                  }}
                                >
                                  <ZoffIcon
                                    color={isAIMode ? '#ffffff' : theme.text}
                                    name="sparkles"
                                    size={18}
                                  />
                                </Pressable>
                              </NativeGenerativeInvitation>
                              <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={submitLabel}
                                disabled={loading || generationLoading}
                                onPress={submitRoom}
                                className="bg-primary min-h-9 items-center justify-center rounded-full px-4 active:opacity-80"
                              >
                                <Text className="font-heading text-xs font-bold text-white">
                                  {submitLabel}
                                </Text>
                              </Pressable>
                            </View>
                          }
                        />
                      </NativeGenerativeFrame>
                    </View>
                  </View>

                  {searchOpen && (
                    <View className="border-mobile-border bg-mobile-card dark:border-mobile-dark-border dark:bg-mobile-dark-card flex-row items-center gap-2 rounded-3xl border p-3">
                      <View className="min-w-0 flex-1">
                        <Field
                          value={searchQuery}
                          onChangeText={setSearchQuery}
                          placeholder={
                            activeTab === 'discover'
                              ? 'Search public rooms by name'
                              : 'Filter saved rooms'
                          }
                          accessibilityLabel="Search rooms by name"
                          onSubmitEditing={() => {
                            if (activeTab === 'discover') {
                              void runPublicSearch(0, searchQuery);
                            } else {
                              setAppliedSearchQuery(searchQuery.trim());
                            }
                          }}
                        />
                      </View>
                      <Button
                        label="Search"
                        tone="secondary"
                        disabled={browsing}
                        onPress={() => {
                          if (activeTab === 'discover') {
                            void runPublicSearch(0, searchQuery);
                          } else {
                            setAppliedSearchQuery(searchQuery.trim());
                          }
                        }}
                      />
                    </View>
                  )}

                  {Boolean(browseError) && <Copy muted>{browseError}</Copy>}

                  {featuredLive.length > 0 && (
                    <View className="gap-3">
                      <View className="flex-row items-center justify-between">
                        <View className="flex-row items-center gap-2">
                          <View className="bg-accent size-2 rounded-full" />
                          <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs uppercase">
                            Live Now
                          </Text>
                        </View>
                        <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs">
                          {featuredLive.length} active
                        </Text>
                      </View>
                      {featuredLive.length === 1 &&
                        featuredLive[0] &&
                        renderLiveCard(featuredLive[0])}
                      {featuredLive.length > 1 && isWideGrid && (
                        <View className="flex-row flex-wrap gap-4">
                          {featuredLive.map(renderLiveCard)}
                        </View>
                      )}
                      {featuredLive.length > 1 && !isWideGrid && (
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          decelerationRate="fast"
                          snapToInterval={300}
                          contentContainerClassName="gap-3 pr-2"
                        >
                          {featuredLive.map(renderLiveCard)}
                        </ScrollView>
                      )}
                    </View>
                  )}

                  <View className="gap-3">
                    <View className="flex-row items-center justify-between">
                      <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs uppercase">
                        {activeTab === 'discover'
                          ? appliedSearchQuery
                            ? `Results for "${appliedSearchQuery}"`
                            : 'Public Rooms'
                          : activeTab === 'recent'
                            ? 'Recent Rooms'
                            : activeTab === 'favourites'
                              ? 'Favourite Rooms'
                              : 'My Rooms'}
                      </Text>
                      {activeTab === 'discover' &&
                        (browsing || publicTotal > 0) && (
                          <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs">
                            {browsing
                              ? 'Loading rooms…'
                              : `${rows.length} of ${publicTotal} public`}
                          </Text>
                        )}
                      {activeTab !== 'discover' && rows.length > 0 && (
                        <Text className="font-heading text-mobile-muted dark:text-mobile-dark-muted text-xs">
                          {rows.length} saved
                        </Text>
                      )}
                    </View>

                    {listRows.length > 0 && (
                      <View
                        className={classNames(
                          isWideGrid ? 'flex-row flex-wrap gap-4' : 'gap-2.5',
                        )}
                      >
                        {listRows.map(renderLibraryRow)}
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
                          {activeTab === 'discover'
                            ? 'No public rooms match right now. Start your own room above.'
                            : activeTab === 'recent'
                              ? 'Rooms you join on this device will appear here.'
                              : activeTab === 'favourites'
                                ? 'Tap the heart on any room to pin it here.'
                                : 'Rooms where you sign in as admin will appear here.'}
                        </Copy>
                        {activeTab !== 'discover' && (
                          <Button
                            label="Browse Discover"
                            tone="secondary"
                            onPress={() => setActiveTab('discover')}
                          />
                        )}
                      </View>
                    )}

                    {activeTab === 'discover' &&
                      searchResult &&
                      searchResult.total > mobileRoomPageSize && (
                        <View className="flex-row items-center justify-between gap-2 pt-1">
                          <Button
                            label="Previous"
                            tone="secondary"
                            disabled={browsing || searchResult.from === 0}
                            onPress={() =>
                              void runPublicSearch(
                                Math.max(
                                  0,
                                  searchResult.from - mobileRoomPageSize,
                                ),
                              )
                            }
                          />
                          <Copy muted>
                            {Math.floor(
                              searchResult.from / mobileRoomPageSize,
                            ) + 1}{' '}
                            /{' '}
                            {Math.ceil(searchResult.total / mobileRoomPageSize)}
                          </Copy>
                          <Button
                            label="Next"
                            tone="secondary"
                            disabled={
                              browsing ||
                              searchResult.to + 1 >= searchResult.total
                            }
                            onPress={() =>
                              void runPublicSearch(
                                searchResult.from + mobileRoomPageSize,
                              )
                            }
                          />
                        </View>
                      )}
                  </View>
                  {suggestions.anchor && (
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

function formatNowPlayingLine(item: PlaylistItem | null, row: LibraryRow) {
  if (item) {
    return item.publisher ? `${item.title} · ${item.publisher}` : item.title;
  }
  const labels = getRoomLabels(row.roomType);
  if (row.playlistItemCount !== undefined) {
    return `${row.playlistItemCount} ${row.playlistItemCount === 1 ? labels.item : labels.items} queued`;
  }
  return row.visitedText
    ? `Visited ${row.visitedText}`
    : row.roomType === 'WATCH'
      ? 'Watch room'
      : 'Music room';
}

const refreshLogoRotationDurationMs = 900;
const refreshLogoTopSpacing = 12;
const refreshLogoHiddenOffset = 56;
const refreshPullDistance = 120;
const refreshPullRotation = 360;
const minimumRefreshSpinMs = 500;
const safeAreaStyle = { flex: 1 };
const coverImageStyle = { height: '100%' as const, width: '100%' as const };

function waitForMinimumRefreshSpin() {
  return new Promise((resolve) => setTimeout(resolve, minimumRefreshSpinMs));
}
