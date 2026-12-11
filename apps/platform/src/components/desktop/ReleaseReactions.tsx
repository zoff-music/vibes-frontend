import { useFetcher } from '@kasperrt/smolter/preact';
import type { ChangelogReactions } from '@vibes/models';
import { classNames } from '@vibes/shared';
import { releaseReactionCounts, releaseReactionLabel } from '@vibes/ui/shared';
import { AddReactionIcon } from '@vibes/ui/web';
import { lazy, Suspense, useEffect, useState } from 'preact/compat';
import type { ReactionsData } from '../../routes/resources.reactions/clientLoader';
import { focusRing } from './desktopStyles';

const ReactionPicker = lazy(() =>
  import('./ReactionPicker').then((module) => ({
    default: module.ReactionPicker,
  })),
);

interface ReleaseReactionsProps {
  version: string;
}

export function ReleaseReactions({ version }: ReleaseReactionsProps) {
  const fetcher = useFetcher<ReactionsData>();
  const load = fetcher.load;
  const url = `/resources/reactions?version=${encodeURIComponent(version)}`;
  const [reactions, setReactions] = useState<ChangelogReactions | null>(null);
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);

  useEffect(() => {
    void load(url);
  }, [url, load]);
  useEffect(() => {
    const saved = fetcher.data?.reactions;
    if (saved) setReactions(saved);
  }, [fetcher.data]);

  const busy = !reactions || fetcher.state !== 'idle';
  const pickerLabel = reactions?.selected ? 'Change reaction' : 'Add reaction';

  function react(emoji: string) {
    setTrigger(null);
    if (busy || reactions?.selected === emoji) return;
    void fetcher.submit({ version, emoji }, { method: 'post', action: url });
  }

  return (
    <fieldset className="border-theme border-t py-3">
      <legend className="text-theme text-caption pr-2 font-semibold">
        React to this release
      </legend>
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
      {fetcher.data?.error && (
        <p role="status" className="mt-2">
          {fetcher.data.error}{' '}
          {!reactions && (
            <button
              type="button"
              className={classNames('underline', focusRing)}
              onClick={() => void load(url)}
            >
              Retry
            </button>
          )}
        </p>
      )}
    </fieldset>
  );
}
