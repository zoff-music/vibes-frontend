import { useEffect, useRef } from 'preact/hooks';

// Keep one timeline throughout the trip. Replacing the animation or changing
// its duration would jump the train to a different position on every boost.
export function useTrainSpeed(
  powered: boolean,
  departures: number,
  running: boolean,
) {
  const train = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!running || !powered) return;
    const [travel] = train.current?.getAnimations?.() ?? [];
    if (!travel) return;

    // Hold express speed for the entire prompt, including after a tab resumes.
    travel.updatePlaybackRate(departures > 0 ? 6.4 : 5);
    return () => travel.updatePlaybackRate(1);
  }, [departures, powered, running]);

  return train;
}
