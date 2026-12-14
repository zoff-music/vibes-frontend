import { type NavigateFunction, useFetcher } from '@kasperrt/smolter/preact';
import { limitRoomEntry } from '@vibes/models/limits';
import { safeWrapAsync } from '@vibes/shared';
import { memo, useCallback, useEffect, useRef, useState } from 'preact/compat';
import { useExperience } from '../../../hooks/useExperience';
import { warmRoomEntry } from '../../../utils/warmRoomEntry';
import { preloadHomeAction } from '../clientAction';
import type { HomeLoaderData } from '../loader';
import type { HomeActionData } from '../utils/actions/clientAction';
import { HomeEntryControls } from './HomeEntryControls';
import { HomeLanding } from './HomeLanding';
import { ReturnToRoom } from './ReturnToRoom';
import { ReturnToRoomPreview } from './ReturnToRoomPreview';

interface HomeScreenProps extends HomeLoaderData {
  navigate: NavigateFunction;
  pendingRoomSlug?: string;
  searchParams: URLSearchParams;
}

// Fetcher state updates must not rerender the homepage's presentation.
export const HomeScreen = memo(function HomeScreen({
  data,
  navigate,
  pendingRoomSlug,
  searchParams,
}: HomeScreenProps) {
  const [entry, setEntry] = useState('');
  const joinFetcher = useFetcher<HomeActionData>();
  const joining = joinFetcher.state !== 'idle';
  const watch = useExperience() === 'WATCH';
  const previewReturn =
    import.meta.env.DEV && searchParams.get('preview') === 'return-to-room';
  const [isAIMode, setIsAIMode] = useState(searchParams.get('mode') === 'ai');
  const heroRef = useRef<HTMLDivElement>(null);
  const roomNameRef = useRef<HTMLInputElement>(null);
  const [generationEntry, setGenerationEntry] = useState(0);
  const [departures, setDepartures] = useState(0);
  const restoreGeneration = useCallback((value: string) => {
    setIsAIMode(true);
    setEntry(limitRoomEntry(value, true));
  }, []);

  useEffect(() => {
    if (!isAIMode) return;

    void safeWrapAsync(preloadHomeAction());
  }, [isAIMode]);

  useEffect(() => {
    const input = roomNameRef.current;

    if (!input || isAIMode) return;

    // Focus means a visitor (never a load-time script) is about to join a room.
    input.addEventListener('focus', warmRoomEntry);

    return () => input.removeEventListener('focus', warmRoomEntry);
  }, [isAIMode]);

  useEffect(() => {
    if (generationEntry === 0) return;

    const input = roomNameRef.current;
    input?.focus({
      preventScroll: true,
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [generationEntry]);

  const handleGeneratePlaylist = () => {
    setIsAIMode(true);
    setGenerationEntry((current) => current + 1);
  };
  const [heroVisible, setHeroVisible] = useState(true);
  useEffect(() => {
    const bounds = heroRef.current;
    if (!bounds) return;
    // Observe the original grid row, not the pinned scene. A history restore
    // may start below the fold without ever crossing an enter threshold.
    const observer = new IntersectionObserver(
      ([entry]) => setHeroVisible(entry.isIntersecting),
      { rootMargin: '-57px 0px 0px' },
    );
    observer.observe(bounds);
    return () => observer.disconnect();
  }, []);
  const handleJoinRoom = (selectedRoomId?: string) => {
    const requestedRoomId = selectedRoomId ?? entry;

    if (!requestedRoomId.trim()) return;

    if (selectedRoomId) {
      navigate(`/${encodeURIComponent(selectedRoomId)}`, {});
      return;
    }
    void joinFetcher.submit(
      {
        intent: 'joinRoom',
        roomCode: requestedRoomId.trim(),
        roomType: watch ? 'WATCH' : 'MUSIC',
      },
      { method: 'post', action: '/' },
    );
  };

  const handleStartSession = () => {
    navigate(watch ? '/rooms/create?type=watch' : '/rooms/create', {});
  };

  const handleToggleAIMode = () => {
    setEntry((value) => limitRoomEntry(value, !isAIMode));
    setDepartures(0);
    setIsAIMode(!isAIMode);
    // Prompt focus is not an intent to join a room or prepare its players.
    roomNameRef.current?.removeEventListener('focus', warmRoomEntry);
    roomNameRef.current?.focus({ preventScroll: true });
    if (!isAIMode && window.matchMedia('(max-width: 767px)').matches) {
      setGenerationEntry((current) => current + 1);
    }
  };

  const handleEntryChange = (value: string) => {
    if (!isAIMode) warmRoomEntry();
    setEntry(value);
  };

  return (
    <div
      aria-busy={Boolean(pendingRoomSlug) || joining}
      className="home-entry relative w-full"
    >
      <HomeLanding
        heroRef={heroRef}
        heroVisible={heroVisible}
        powered={isAIMode}
        departures={departures}
        onGeneratePlaylist={handleGeneratePlaylist}
        onJoinRoom={handleJoinRoom}
        data={data}
      >
        <HomeEntryControls
          pending={Boolean(pendingRoomSlug) || joining}
          active={isAIMode}
          enabled={heroVisible}
          inputRef={roomNameRef}
          onJoinRoom={handleJoinRoom}
          onChange={handleEntryChange}
          onStartSession={handleStartSession}
          onRestoreGeneration={restoreGeneration}
          onToggle={handleToggleAIMode}
          onGenerate={() => setDepartures((current) => current + 1)}
          placeholder={isAIMode ? 'What’s the vibe?' : 'Room name'}
          value={entry}
        />
      </HomeLanding>
      {joinFetcher.data?.intent === 'joinRoom' && joinFetcher.data.error && (
        <p role="alert" className="text-center text-red-600 dark:text-red-400">
          {joinFetcher.data.error}
        </p>
      )}
      {!watch && previewReturn && (
        <ReturnToRoomPreview
          onJoinRoom={handleJoinRoom}
          listenerCount={searchParams.get('listeners') === '0' ? 0 : 3}
        />
      )}
      {!watch && !previewReturn && <ReturnToRoom onJoinRoom={handleJoinRoom} />}
      {pendingRoomSlug && (
        <p role="status" className="sr-only">
          Joining {pendingRoomSlug}…
        </p>
      )}
    </div>
  );
});
