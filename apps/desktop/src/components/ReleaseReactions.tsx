import type { ChangelogReactions } from '@vibes/models';
import { classNames } from '@vibes/shared';
import { useRequestSignal } from '@vibes/shared/use-request';
import { releaseReactionCounts, releaseReactionLabel } from '@vibes/ui/shared';
import { AddReactionIcon } from '@vibes/ui/web';
import { lazy, Suspense, useEffect, useState } from 'preact/compat';
import { useCallback } from 'preact/hooks';
import { readReactions, saveReaction } from '../requests/reactions';
import { focusRing } from '../utils/desktopStyles';

const ReactionPicker = lazy(() =>
  import('./ReactionPicker').then((module) => ({
    default: module.ReactionPicker,
  })),
);

interface ReleaseReactionsProps {
  version: string;
}

export function ReleaseReactions({ version }: ReleaseReactionsProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [cancel, start] = useRequestSignal();
  const [reactions, setReactions] = useState<ChangelogReactions | null>(null);
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);

  const load = useCallback(
    async (emoji?: string) => {
      const signal = start();
      setPending(true);
      const result = emoji
        ? await saveReaction(version, emoji, signal)
        : await readReactions(version, signal);
      if (signal.aborted) return;
      if (result.reactions) setReactions(result.reactions);
      setError(result.error);
      setPending(false);
    },
    [start, version],
  );
  useEffect(() => {
    setReactions(null);
    void load();
    return cancel;
  }, [load, cancel]);
  const busy = !reactions || pending;
  const pickerLabel = reactions?.selected ? 'Change reaction' : 'Add reaction';

  function react(emoji: string) {
    setTrigger(null);
    if (busy || reactions?.selected === emoji) return;
    void load(emoji);
  }

  return (
    <fieldset aria-label="Release reactions">
      <div className="flex flex-wrap items-center gap-2">
        {releaseReactionCounts(reactions).map(([emoji, count]) => {
          const selected = reactions?.selected === emoji;
          return (
            <button
              type="button"
              key={emoji}
              aria-label={releaseReactionLabel(emoji, count)}
              aria-pressed={selected}
              disabled={busy}
              onClick={() => react(emoji)}
              className={classNames(
                'hover:bg-theme-hover text-theme inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full border px-3',
                focusRing,
                selected ? 'bg-primary/10 border-primary' : 'border-theme',
              )}
            >
              <span className="text-lg">{emoji}</span>
              <span className="text-caption tabular-nums">{count}</span>
              {selected && <span aria-hidden="true">✓</span>}
            </button>
          );
        })}
        <button
          type="button"
          aria-label={pickerLabel}
          title={pickerLabel}
          aria-haspopup="dialog"
          aria-expanded={Boolean(trigger)}
          aria-disabled={busy}
          onClick={(event) => {
            if (!busy) setTrigger(event.currentTarget);
          }}
          className={classNames(
            'border-theme bg-theme-surface hover:bg-theme-hover text-theme-muted hover:text-theme inline-flex size-9 items-center justify-center rounded-full border aria-disabled:opacity-50',
            focusRing,
          )}
        >
          <AddReactionIcon aria-hidden="true" className="size-5" />
        </button>
      </div>
      {trigger && (
        <Suspense fallback={null}>
          <ReactionPicker
            trigger={trigger}
            selected={reactions?.selected ?? null}
            onChoose={react}
            onClose={() => setTrigger(null)}
          />
        </Suspense>
      )}
      {error && (
        <p role="status" className="mt-2">
          {error}{' '}
          {!reactions && (
            <button
              type="button"
              className={classNames('underline', focusRing)}
              onClick={() => void load()}
            >
              Retry
            </button>
          )}
        </p>
      )}
    </fieldset>
  );
}
