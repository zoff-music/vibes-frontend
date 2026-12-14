import { useEffect, useRef } from 'preact/hooks';

// Keep one timeline throughout the trip. Replacing the animation or changing
// its duration would jump the train to a different position on every boost.
export function useTrainSpeed(
  powered: boolean,
  departures: number,
  running: boolean,
) {
  const train = useRef<HTMLDivElement>(null);
  const lastDeparture = useRef<number | null>(null);

  useEffect(() => {
    if (!running || (!powered && lastDeparture.current === null)) return;
    const [travel] = train.current?.getAnimations?.() ?? [];
    if (!travel) return;

    const rate = (speed: number) => travel.updatePlaybackRate(speed);
    if (!powered) {
      lastDeparture.current = null;
      rate(1);
      return;
    }

    if (lastDeparture.current === departures) {
      // Resuming the tab or uncovering the scene isn't a new generation.
      rate(2);
      return;
    }
    lastDeparture.current = departures;
    const peak = departures > 0 ? 6.4 : 5;
    rate(1.6);
    const timers = [
      window.setTimeout(() => rate(3), 180),
      window.setTimeout(() => rate(peak), 410),
      window.setTimeout(() => rate(3.5), 2150),
      window.setTimeout(() => rate(2), 2950),
    ];
    return () => {
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [departures, powered, running]);

  return train;
}
