import { useEffect, useState } from 'preact/hooks';

const RELEASE_AFTER_MS = 30_000;

/**
 * A paused provider iframe can keep an entire renderer alive.
 * Give quick switches time to return, then release only the embed. The room,
 * its live position and the controls stay mounted so Play can wake it up.
 */
export function useReleasePausedPlayer(paused: boolean) {
  const [released, setReleased] = useState(false);

  useEffect(() => {
    if (!paused) {
      setReleased(false);
      return;
    }

    let timeout: number | undefined;
    const sync = () => {
      window.clearTimeout(timeout);
      if (!document.hidden) {
        setReleased(false);
        return;
      }
      timeout = window.setTimeout(() => {
        if (document.hidden) setReleased(true);
      }, RELEASE_AFTER_MS);
    };
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => {
      window.clearTimeout(timeout);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [paused]);

  return paused && released;
}
