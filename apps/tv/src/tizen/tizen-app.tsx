import { PlaybackActivityProvider, safeWrap } from '@vibes/shared';
import { useEffect, useErrorBoundary, useState } from 'preact/hooks';
import { useTvActivity } from '@/hooks/use-tv-activity';
import { useTvSession } from '@/hooks/use-tv-session';
import { TizenLanding } from '@/tizen/tizen-landing';
import { TizenLoadingScreen } from '@/tizen/tizen-loading-screen';
import { TizenRecoveryView } from '@/tizen/tizen-recovery-view';
import { TizenRoom } from '@/tizen/tizen-room';
import { useSpatialNavigation } from '@/tizen/use-spatial-navigation';
import {
  parseRecentTvRooms,
  type TvRoomTypeFilter,
} from '@/utils/recent-rooms';

const recentStorageKey = 'zoff.tizen.recent-rooms';

function readStart() {
  const params = new URLSearchParams(window.location.hash.replace(/^#\/?/, ''));
  const type = params.get('type');
  const roomType: TvRoomTypeFilter =
    type === 'watch' ? 'WATCH' : type === 'music' ? 'MUSIC' : 'ALL';
  const [, stored] = safeWrap(() =>
    window.localStorage.getItem(recentStorageKey),
  );
  return {
    roomType,
    roomId: params.get('room')?.trim() ?? '',
    recentRooms: parseRecentTvRooms(stored),
  };
}

export function TizenApp() {
  const [error] = useErrorBoundary();
  if (error) return <TizenRecoveryView />;
  return <TizenSession />;
}

function TizenSession() {
  const [start] = useState(readStart);
  const [session, actions] = useTvSession(start);
  const { hydrating, roomId, roomType, recentRooms, room } = session;
  const [isAIMode, setIsAIMode] = useState(false);
  const heartbeat = useTvActivity(hydrating ? null : roomId);
  useSpatialNavigation(roomId ? actions.leaveRoom : null);

  useEffect(() => {
    if (recentRooms === start.recentRooms) return;
    safeWrap(() =>
      window.localStorage.setItem(
        recentStorageKey,
        JSON.stringify(recentRooms),
      ),
    );
  }, [recentRooms, start]);

  useEffect(() => {
    if (hydrating) return;
    // Preserve launch links on reload without adding a history entry for each remote press.
    const query = new URLSearchParams();
    if (roomId) query.set('room', roomId);
    if (roomType !== 'ALL') query.set('type', roomType.toLowerCase());
    const search = query.toString();
    const hash = search ? `#/?${search}` : '#/';
    if (window.location.hash !== hash) {
      safeWrap(() =>
        window.history.replaceState(window.history.state, '', hash),
      );
    }
  }, [hydrating, roomId, roomType]);

  if (hydrating) return <TizenLoadingScreen />;

  return (
    <main className="bg-tv-background font-heading text-tv-text relative h-full overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_100%,rgba(255,46,151,0.14),transparent_35%),radial-gradient(circle_at_90%_0%,rgba(0,217,255,0.08),transparent_30%)]" />
      {room && roomId && (
        <PlaybackActivityProvider value={heartbeat}>
          <TizenRoom
            listenerCount={session.listenerCount}
            onLeave={actions.leaveRoom}
            playback={session.playback}
            room={room}
            roomId={roomId}
            playlistItems={session.playlistItems}
          />
        </PlaybackActivityProvider>
      )}
      {!roomId && (
        <TizenLanding
          roomType={roomType}
          error={session.error}
          isAIMode={isAIMode}
          loading={session.loading}
          onChangeRoomType={actions.changeRoomType}
          onGenerateRoom={actions.generateRoom}
          onJoinOrCreateRoom={actions.joinOrCreateRoom}
          onJoinRoom={actions.loadRoom}
          onToggleAIMode={() => setIsAIMode((current) => !current)}
          recentRooms={recentRooms}
        />
      )}
    </main>
  );
}
