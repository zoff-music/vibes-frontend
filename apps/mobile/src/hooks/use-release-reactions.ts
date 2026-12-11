import type { ChangelogEmoji, ChangelogReactions } from '@vibes/models';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  loadReleaseReactions,
  setReleaseReaction,
} from '@/requests/changelog-reactions';

export function useReleaseReactions(version: string) {
  const pending = useRef<AbortController | null>(null);
  const [reactions, setReactions] = useState<ChangelogReactions | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const request = useCallback(
    async (emoji?: ChangelogEmoji) => {
      if (pending.current) return false;
      const controller = new AbortController();
      pending.current = controller;
      setBusy(true);
      setError('');
      const [failure, result] = emoji
        ? await setReleaseReaction(version, emoji, controller.signal)
        : await loadReleaseReactions(version, controller.signal);
      if (controller.signal.aborted) return false;
      if (failure || !result) {
        setError(
          emoji ? 'Couldn’t save your reaction.' : 'Couldn’t load reactions.',
        );
      } else {
        setReactions(result);
      }
      pending.current = null;
      setBusy(false);
      return !failure && Boolean(result);
    },
    [version],
  );
  useEffect(() => {
    setReactions(null);
    void request();
    return () => {
      pending.current?.abort();
      pending.current = null;
    };
  }, [request]);
  return { reactions, busy, error, request };
}
