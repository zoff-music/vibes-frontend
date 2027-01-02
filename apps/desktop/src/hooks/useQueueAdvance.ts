import type { PlaylistItem } from '@vibes/models';
import {
  type RefObject,
  useLayoutEffect,
  useRef,
  useState,
} from 'preact/compat';

export const QUEUE_ROW_HEIGHT = 58;

export function useQueueAdvance(
  head: PlaylistItem | undefined,
  playingId: string | null,
  scrollRef: RefObject<HTMLDivElement | null> | undefined,
  enabled: boolean,
) {
  const previousHead = useRef(head);
  const [departing, setDeparting] = useState<PlaylistItem | null>(null);
  const exitRow = useRef<HTMLLIElement>(null);

  useLayoutEffect(() => {
    const previous = previousHead.current;
    previousHead.current = head;

    const scroller = scrollRef?.current;
    if (
      previous &&
      previous.id === playingId &&
      previous.id !== head?.id &&
      enabled &&
      scroller &&
      scroller.scrollTop < QUEUE_ROW_HEIGHT &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setDeparting(previous);
    } else {
      setDeparting((current) =>
        enabled && current?.id === playingId ? current : null,
      );
    }
  }, [head, playingId, enabled, scrollRef]);

  const outgoing = departing?.id === playingId && enabled ? departing : null;
  useLayoutEffect(() => {
    if (!outgoing) return;
    const row = exitRow.current;
    const list = row?.parentElement;
    if (!row || !list) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const fadeMs = 96;
    const fade = row.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: fadeMs,
      fill: 'forwards',
    });
    // Lay out the remaining tracks once at their final positions. Move their
    // common layer after the fade rather than resizing the row on every frame.
    const slide = list.animate(
      [
        { transform: `translate3d(0, ${QUEUE_ROW_HEIGHT}px, 0)` },
        { transform: 'translate3d(0, 0, 0)' },
      ],
      { delay: fadeMs, duration: 204, easing: 'ease-out', fill: 'both' },
    );
    const finish = () => setDeparting(null);
    slide.onfinish = finish;
    motion.addEventListener('change', finish);
    return () => {
      slide.onfinish = null;
      slide.cancel();
      fade.cancel();
      motion.removeEventListener('change', finish);
    };
  }, [outgoing]);

  return { outgoing, exitRow };
}
