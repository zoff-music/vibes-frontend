import { usePageVisibility } from '@vibes/shared';
import { useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'preact/compat';

export const HEADLINE_PHRASES = ['Listen to music', 'Watch videos'] as const;

const HOLD_MS = 2800;
const DELETE_MS = 45;
const TYPE_MS = 85;

type Phase = 'hold' | 'delete' | 'type';

interface Cycle {
  index: number;
  length: number;
  phase: Phase;
}

interface HeadlineCycle {
  text: string;
  /** Which phrase is showing, 0 for music and 1 for watch. */
  index: number;
  typing: boolean;
}

/**
 * Types the hero headline back and forth between music and watch so the page
 * says both up front. Server render and reduced motion keep the full phrase.
 */
export function useHeadlineCycle(watch: boolean): HeadlineCycle {
  const start = watch ? 1 : 0;
  const [cycle, setCycle] = useState<Cycle>({
    index: start,
    length: HEADLINE_PHRASES[start].length,
    phase: 'hold',
  });
  const visible = usePageVisibility();
  const reducedMotion = useReducedMotion();
  const active = visible && !reducedMotion;

  useEffect(() => {
    if (!active) {
      return;
    }

    const delay =
      cycle.phase === 'hold'
        ? HOLD_MS
        : cycle.phase === 'delete'
          ? DELETE_MS
          : TYPE_MS;
    const timer = window.setTimeout(() => setCycle(nextCycle), delay);

    return () => window.clearTimeout(timer);
  }, [active, cycle]);

  const phrase = HEADLINE_PHRASES[cycle.index];

  return {
    text: reducedMotion ? phrase : phrase.slice(0, cycle.length),
    index: cycle.index,
    typing: cycle.phase !== 'hold',
  };
}

function nextCycle(cycle: Cycle): Cycle {
  if (cycle.phase === 'hold') {
    return { ...cycle, phase: 'delete' };
  }

  if (cycle.phase === 'delete') {
    if (cycle.length > 0) {
      return { ...cycle, length: cycle.length - 1 };
    }

    return {
      index: (cycle.index + 1) % HEADLINE_PHRASES.length,
      length: 0,
      phase: 'type',
    };
  }

  if (cycle.length < HEADLINE_PHRASES[cycle.index].length) {
    return { ...cycle, length: cycle.length + 1 };
  }

  return { ...cycle, phase: 'hold' };
}
