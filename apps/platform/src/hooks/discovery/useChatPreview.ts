import type { RoomMessage } from '@vibes/models';
import { usePageVisibility } from '@vibes/shared';
import { useInView, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'preact/compat';

import {
  queueDemoPlaylistItems,
  watchDemoPlaylistItems,
} from '../../components/seo/preview';

const messages: RoomMessage[] = [
  {
    id: 'hello',
    userId: 'mia',
    name: 'Mia',
    isAdmin: true,
    kind: 'chat',
    text: 'A soundtrack for the ride home?',
    createdAt: 1789848000000,
  },
  {
    id: 'added',
    userId: 'sam',
    name: 'Sam',
    isAdmin: false,
    kind: 'added',
    text: queueDemoPlaylistItems[0].title,
    createdAt: 1789848010000,
  },
  {
    id: 'voted',
    userId: 'lou',
    name: 'Lou',
    isAdmin: false,
    kind: 'voted',
    text: queueDemoPlaylistItems[0].title,
    createdAt: 1789848020000,
  },
  {
    id: 'reply',
    userId: 'lou',
    name: 'Lou',
    isAdmin: false,
    kind: 'chat',
    text: 'Yes. Turn this one up.',
    createdAt: 1789848030000,
  },
  {
    id: 'skipvoted',
    userId: 'sam',
    name: 'Sam',
    isAdmin: false,
    kind: 'skipvoted',
    text: queueDemoPlaylistItems[1].title,
    createdAt: 1789848040000,
  },
  {
    id: 'skipped',
    userId: 'mia',
    name: 'Mia',
    isAdmin: true,
    kind: 'skipped',
    text: queueDemoPlaylistItems[1].title,
    createdAt: 1789848050000,
  },
  {
    id: 'deleted',
    userId: 'mia',
    name: 'Mia',
    isAdmin: true,
    kind: 'deleted',
    text: queueDemoPlaylistItems[2].title,
    createdAt: 1789848060000,
  },
  {
    id: 'renamed',
    userId: 'sam',
    name: 'Sam',
    isAdmin: false,
    kind: 'renamed',
    text: 'Night owl',
    createdAt: 1789848070000,
  },
  {
    id: 'again',
    userId: 'sam',
    name: 'Night owl',
    isAdmin: false,
    kind: 'chat',
    text: 'One more, then home.',
    createdAt: 1789848080000,
  },
];

// One step per message, then a beat with Chat switched off on this device.
const durations = [1800, 1500, 1500, 1800, 1800, 1800, 1600, 1800, 3200, 3600];
const firstLoopedPhase = 3;

const watchCopy: Record<string, string> = {
  hello: 'Wait for the view around this corner.',
  added: watchDemoPlaylistItems[0].title,
  voted: watchDemoPlaylistItems[0].title,
  reply: 'That looks unreal. Where is this?',
  skipvoted: watchDemoPlaylistItems[1].title,
  skipped: watchDemoPlaylistItems[1].title,
  deleted: watchDemoPlaylistItems[2].title,
  renamed: 'Front row',
  again: 'One more film?',
};

const watchMessages: RoomMessage[] = messages.map((message) => ({
  ...message,
  name: message.id === 'again' ? 'Front row' : message.name,
  text: watchCopy[message.id] ?? message.text,
}));

export function useChatPreview(watch = false, autoplay = true) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const visible = usePageVisibility();
  const motionPreference = useReducedMotion();
  const [hydrated, setHydrated] = useState(false);
  const reducedMotion = hydrated && motionPreference === true;
  const [phase, setPhase] = useState(firstLoopedPhase);
  const [paused, setPaused] = useState(!autoplay);
  const playing = inView && visible && !reducedMotion && !paused;

  useEffect(() => setHydrated(true), []);

  useEffect(() => {
    if (!playing) return;

    const timeout = window.setTimeout(() => {
      setPhase((current) =>
        current + 1 >= durations.length ? firstLoopedPhase : current + 1,
      );
    }, durations[phase]);

    return () => window.clearTimeout(timeout);
  }, [phase, playing]);

  const count = Math.min(phase + 1, messages.length);
  const conversation = watch ? watchMessages : messages;

  return {
    ref,
    state: {
      playing,
      paused: paused || reducedMotion === true,
      toggle: () => setPaused((current) => !current),
      reducedMotion,
      chatEnabled: phase < messages.length,
      setChatEnabled: (enabled: boolean) => {
        if (!watch) setPaused(true);

        setPhase(enabled ? firstLoopedPhase : messages.length);
      },
      phase,
      messages:
        reducedMotion && watch
          ? conversation.slice(-6)
          : conversation.slice(Math.max(0, count - 6), count),
    },
  };
}
