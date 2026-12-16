import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';

// Plausible counts the last five minutes. Keep one deadline for the room
// across track changes, provider handoffs, reconnects and local pauses.
const intervalMs = 4 * 60_000;
const PlaybackActivity = createContext<(() => number) | null>(null);
export const PlaybackActivityProvider = PlaybackActivity.Provider;

export function usePlaybackHeartbeat(
  roomId: string | null | undefined,
  onHeartbeat: (roomId: string) => void,
) {
  const report = useRef(onHeartbeat);
  useLayoutEffect(() => {
    report.current = onHeartbeat;
  }, [onHeartbeat]);

  return useMemo(() => {
    if (!roomId) return null;
    let due = Date.now() + intervalMs;

    return () => {
      const now = Date.now();
      if (now >= due) {
        due = now + intervalMs;
        report.current(roomId);
      }
      return due - now;
    };
  }, [roomId]);
}

// A provider with explicit playing/paused states only needs to wake up
// at the next deadline. A room's requested playback state is insufficient.
export function usePlaybackActivity(playing: boolean) {
  const heartbeat = useContext(PlaybackActivity);
  useEffect(() => {
    if (!heartbeat || !playing) return;
    const tick = () => {
      timer = setTimeout(tick, heartbeat());
    };
    let timer = setTimeout(tick, heartbeat());
    return () => clearTimeout(timer);
  }, [heartbeat, playing]);
}

// Native WebViews and the SoundCloud widget already report real positions.
// Ignore stationary samples, seeks and observations from a previous track.
export function usePlaybackProgress(
  sourceId: string | undefined,
  playing: boolean,
) {
  const heartbeat = useContext(PlaybackActivity);
  return useMemo(() => {
    if (!heartbeat || !sourceId || !playing) return;
    let previous: { at: number; position: number } | undefined;
    return (position: number) => {
      const at = Date.now();
      if (previous) {
        const delta = position - previous.position;
        if (delta > 0 && delta <= (at - previous.at) * 2 + 500) heartbeat();
      }
      previous = { at, position };
    };
  }, [heartbeat, playing, sourceId]);
}
