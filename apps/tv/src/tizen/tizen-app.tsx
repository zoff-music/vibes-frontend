import {
  useNavigate,
  useRevalidator,
  useSubmit,
} from '@kasperrt/smolter/preact';
import {
  getRoomAnalyticsPath,
  type PlausiblePageview,
  plausibleClient,
  useRoomEventsV3,
} from '@vibes/api';
import {
  type PlaybackStateV2,
  type PlaylistItem,
  type PlaylistItemIdUpdate,
  type PlaylistItemPositionUpdate,
  type RoomGenerationUpdate,
  type RoomHostUpdate,
  type RoomV2,
} from '@vibes/models';
import {
  PlaybackActivityProvider,
  safeWrap,
  synchronizeServerClock,
  usePlaybackHeartbeat,
  usePlaybackStore,
} from '@vibes/shared';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from 'preact/compat';
import { tizenApiV3 } from '@/tizen/api';
import type { TizenSessionLoaderData } from '@/tizen/routes/_index/clientLoader';
import { TizenLanding } from '@/tizen/tizen-landing';
import { TizenRoom } from '@/tizen/tizen-room';
import { useSpatialNavigation } from '@/tizen/use-spatial-navigation';
import {
  parseRecentTvRooms,
  type RecentTvRoom,
  rememberRecentTvRoom,
} from '@/utils/recent-rooms';
import appConfig from '../../app.json';

const recentStorageKey = 'zoff.tizen.recent-rooms';

interface TizenAppProps {
  actionError: string;
  loaderData: TizenSessionLoaderData;
  loading: boolean;
}

export function TizenApp({ actionError, loaderData, loading }: TizenAppProps) {
  useSpatialNavigation();
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const submit = useSubmit();
  const [isAIMode, setIsAIMode] = useState(false);
  const [room, setRoom] = useState<RoomV2 | null>(
    loaderData.snapshot?.room ?? null,
  );
  const [playlistItems, setPlaylistItems] = useState<PlaylistItem[]>(
    loaderData.snapshot?.playlistItems ?? [],
  );
  const playback = usePlaybackStore((state) => state.authoritativePlayback);
  useLayoutEffect(() => {
    const snapshot = loaderData.snapshot;
    if (snapshot) {
      synchronizeServerClock(snapshot.playback.serverTimeMs);
      usePlaybackStore
        .getState()
        .resetPlaybackState(snapshot.playback, snapshot.room.mode);
    }
    return () => usePlaybackStore.getState().stopAutoUpdate();
  }, [loaderData.snapshot]);
  const [listenerCount, setListenerCount] = useState(
    loaderData.snapshot?.room.userCount ?? 0,
  );
  const [recentRooms, setRecentRooms] = useState<RecentTvRoom[]>(() => {
    const [, stored] = safeWrap(() =>
      window.localStorage.getItem(recentStorageKey),
    );
    return parseRecentTvRooms(stored);
  });
  useEffect(() => {
    if (!room) return;
    setRecentRooms((current) => {
      const next = rememberRecentTvRoom(current, {
        id: room.id,
        name: room.name,
        roomType: room.roomType,
      });
      safeWrap(() =>
        window.localStorage.setItem(recentStorageKey, JSON.stringify(next)),
      );
      return next;
    });
  }, [room]);
  const pageview = useMemo<PlausiblePageview>(
    () => ({
      path: loaderData.roomId ? getRoomAnalyticsPath(loaderData.roomId) : '/tv',
      surface: 'tv',
      app_platform: 'tizen',
      device_class: 'tv',
      app_version: appConfig.expo.version,
    }),
    [loaderData.roomId],
  );
  useEffect(() => {
    void plausibleClient.trackPageview(pageview);
  }, [pageview]);
  const heartbeat = usePlaybackHeartbeat(loaderData.roomId, () =>
    plausibleClient.trackPlayback(pageview),
  );
  useEffect(() => {
    const snapshot = loaderData.snapshot;
    setRoom(snapshot?.room ?? null);
    setPlaylistItems(snapshot?.playlistItems ?? []);
    setListenerCount(snapshot?.room.userCount ?? 0);
  }, [loaderData.snapshot]);
  const callbacks = useMemo(
    () => ({
      onConnected: synchronizeServerClock,
      onGenerationUpdate: (update: RoomGenerationUpdate) => {
        setRoom((current) => {
          if (!current) return null;

          return {
            ...current,
            generationError:
              update.status === 'failed'
                ? (update.error ??
                  'Playlist generation could not be completed.')
                : undefined,
            isGenerating: update.status === 'generating',
          };
        });
      },
      onHostUpdate: ({ userId }: RoomHostUpdate) => {
        setRoom((current) => (current ? { ...current, hostId: userId } : null));
      },
      onPlaybackUpdate: (nextPlayback: PlaybackStateV2) => {
        synchronizeServerClock(nextPlayback.serverTimeMs);
        usePlaybackStore.getState().setPlaybackState(nextPlayback, room?.mode);
      },
      onReconnect: revalidator,
      onRoomUpdate: setRoom,
      onPlaylistItemAdded: (playlistItem: PlaylistItem) => {
        setPlaylistItems((current) => {
          if (current.some((item) => item.id === playlistItem.id))
            return current;

          return [...current, playlistItem];
        });
      },
      onPlaylistItemRemoved: ({ id }: PlaylistItemIdUpdate) => {
        setPlaylistItems((current) =>
          current.filter((playlistItem) => playlistItem.id !== id),
        );
      },
      onPlaylistItemUpdated: ({
        playlistItem,
        position,
      }: PlaylistItemPositionUpdate) => {
        setPlaylistItems((current) => {
          const nextPlaylistItems = current.filter(
            (item) => item.id !== playlistItem.id,
          );
          const boundedPosition = Math.min(
            Math.max(position, 0),
            nextPlaylistItems.length,
          );
          nextPlaylistItems.splice(boundedPosition, 0, playlistItem);

          return nextPlaylistItems;
        });
      },
      onPlaylistItemsUpdate: setPlaylistItems,
      onUsersUpdate: setListenerCount,
    }),
    [revalidator, room?.mode],
  );
  useRoomEventsV3(loaderData.roomId || undefined, callbacks, tizenApiV3, {
    client: 'tv',
  });

  const submitRoomAction = useCallback(
    (intent: 'generate' | 'joinOrCreate', value: string) => {
      submit(
        {
          intent,
          value,
          roomType: loaderData.roomType === 'WATCH' ? 'WATCH' : 'MUSIC',
        },
        { method: 'post' },
      );
    },
    [submit, loaderData.roomType],
  );
  const leaveRoom = useCallback(() => {
    void navigate('/');
  }, [navigate]);

  let screen = (
    <TizenLanding
      key={loaderData.roomType}
      roomType={loaderData.roomType}
      error={actionError || loaderData.error}
      isAIMode={isAIMode}
      loading={loading}
      onGenerateRoom={(value) => submitRoomAction('generate', value)}
      onJoinOrCreateRoom={(value) => submitRoomAction('joinOrCreate', value)}
      onToggleAIMode={() => setIsAIMode((current) => !current)}
      publicRooms={loaderData.publicRooms}
      publicTotal={loaderData.publicTotal}
      recentRooms={recentRooms}
    />
  );

  if (room && loaderData.roomId) {
    screen = (
      <TizenRoom
        listenerCount={listenerCount}
        onLeave={leaveRoom}
        playback={playback}
        room={room}
        roomId={loaderData.roomId}
        playlistItems={playlistItems}
      />
    );
  }

  return (
    <main className="bg-tv-background font-heading text-tv-text relative h-full overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_100%,rgba(255,46,151,0.14),transparent_35%),radial-gradient(circle_at_90%_0%,rgba(0,217,255,0.08),transparent_30%)]" />
      <PlaybackActivityProvider value={heartbeat}>
        {screen}
      </PlaybackActivityProvider>
    </main>
  );
}
