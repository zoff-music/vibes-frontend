import { useFetcher } from '@kasperrt/smolter/preact';
import { changelogEmojis } from '@vibes/models';
import { classNames } from '@vibes/shared';
import { releaseReactionLabel, releaseReactionLabels } from '@vibes/ui/shared';
import { useEffect } from 'preact/compat';
import type { ReactionsData } from '../../routes/resources.reactions/clientLoader';
import { focusRing } from './desktopStyles';

interface ReleaseReactionsProps {
  version: string;
}

export function ReleaseReactions({ version }: ReleaseReactionsProps) {
  const fetcher = useFetcher<ReactionsData>();
  const load = fetcher.load;
  const url = `/resources/reactions?version=${encodeURIComponent(version)}`;
  useEffect(() => {
    void load(url);
  }, [url, load]);
  const reactions = fetcher.data?.reactions;
  return (
    <fieldset className="border-theme border-t py-3">
      <legend className="text-theme text-caption pr-2 font-semibold">
        React to this release
      </legend>
      <div className="grid max-w-xs grid-cols-4 gap-2">
        {changelogEmojis.map((emoji) => {
          const selected = reactions?.selected === emoji;
          const count = reactions?.counts[emoji] ?? 0;
          return (
            <button
              type="button"
              key={emoji}
              title={releaseReactionLabels[emoji]}
              aria-label={releaseReactionLabel(emoji, count)}
              aria-pressed={selected}
              disabled={!reactions || fetcher.state !== 'idle'}
              onClick={() => {
                if (!selected)
                  void fetcher.submit(
                    { version, emoji },
                    { method: 'post', action: url },
                  );
              }}
              className={classNames(
                'hover:bg-theme-hover text-theme inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full border px-3',
                focusRing,
                selected ? 'bg-primary/10 border-primary' : 'border-theme',
              )}
            >
              <span className="text-lg">{emoji}</span>
              {count > 0 && (
                <span className="text-caption tabular-nums">{count}</span>
              )}
              {selected && <span aria-hidden="true">✓</span>}
            </button>
          );
        })}
      </div>
      {fetcher.data?.error && (
        <p role="status" className="mt-2">
          {fetcher.data.error}{' '}
          <button
            type="button"
            className={classNames('underline', focusRing)}
            onClick={() => void load(url)}
          >
            Retry
          </button>
        </p>
      )}
    </fieldset>
  );
}
