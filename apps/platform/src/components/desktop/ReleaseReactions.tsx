import { useFetcher } from '@kasperrt/smolter/preact';
import { type ChangelogReactions, isChangelogEmoji } from '@vibes/models';
import { classNames, safeWrapAsync } from '@vibes/shared';
import { releaseReactionCounts, releaseReactionLabel } from '@vibes/ui/shared';
import { useEffect, useRef, useState } from 'preact/compat';
import type { ReactionsData } from '../../routes/resources.reactions/clientLoader';
import { desktopBridge } from '../../utils/desktopBridge';
import { textField } from './controls';
import { focusRing } from './desktopStyles';

interface ReleaseReactionsProps {
  version: string;
}

export function ReleaseReactions({ version }: ReleaseReactionsProps) {
  const fetcher = useFetcher<ReactionsData>();
  const load = fetcher.load;
  const url = `/resources/reactions?version=${encodeURIComponent(version)}`;
  const [reactions, setReactions] = useState<ChangelogReactions | null>(null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const submitted = useRef<string | null>(null);

  useEffect(() => {
    void load(url);
  }, [url, load]);
  useEffect(() => {
    const saved = fetcher.data?.reactions;
    if (!saved) return;
    setReactions(saved);
    if (submitted.current && saved.selected === submitted.current) {
      setAdding(false);
      setDraft('');
      submitted.current = null;
      addButton.current?.focus();
    }
  }, [fetcher.data]);
  useEffect(() => {
    if (!adding) return;
    input.current?.focus();
    const bridge = desktopBridge();
    if (bridge?.showEmojiPicker) void safeWrapAsync(bridge.showEmojiPicker());
  }, [adding]);

  const busy = !reactions || fetcher.state !== 'idle';
  const valid = isChangelogEmoji(draft);
  const canSave = !busy && valid && draft !== reactions?.selected;

  function react(emoji: string) {
    if (busy || reactions?.selected === emoji) return;
    submitted.current = emoji;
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
          ref={addButton}
          disabled={busy}
          aria-expanded={adding}
          onClick={() => setAdding(!adding)}
          className={classNames(
            'border-theme hover:bg-theme-hover text-theme text-ui min-h-9 rounded-full border px-3 disabled:opacity-50',
            focusRing,
          )}
        >
          {adding ? 'Cancel' : 'Add emoji'}
        </button>
      </div>
      {adding && (
        <form
          className="mt-2 flex max-w-xs flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (canSave) react(draft);
          }}
        >
          <input
            ref={input}
            className={classNames(textField, 'flex-1')}
            aria-label="Reaction emoji"
            placeholder="Type or paste an emoji"
            value={draft}
            disabled={busy}
            aria-invalid={Boolean(draft) && !valid}
            onInput={(event) => setDraft(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.stopPropagation();
                setAdding(false);
                addButton.current?.focus();
              }
            }}
          />
          <button
            type="submit"
            disabled={!canSave}
            className={classNames(
              'border-theme hover:bg-theme-hover text-theme text-ui rounded-md border px-3 py-1 disabled:opacity-50',
              focusRing,
            )}
          >
            React
          </button>
          {draft && !valid && (
            <span
              role="status"
              className="text-theme-muted text-caption basis-full"
            >
              Choose one emoji.
            </span>
          )}
        </form>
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
