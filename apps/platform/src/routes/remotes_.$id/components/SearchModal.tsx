import type { FetcherWithComponents } from '@kasperrt/smolter/preact';
import {
  type Providers,
  providerSearchMinLength,
  type RoomType,
  type SourceType,
} from '@vibes/models';
import { classNames } from '@vibes/shared';
import { getProviderDisplayName, getRoomLabels } from '@vibes/ui/shared';
import {
  Button,
  CloseIcon,
  Modal,
  MotionProvider,
  PlusIcon,
  ProviderMark,
  SearchField,
} from '@vibes/ui/web';
import { useState } from 'preact/compat';
import type { ControllerActionData } from '../clientAction';

interface Props {
  fetcher: FetcherWithComponents<ControllerActionData>;
  isOpen: boolean;
  onClose: () => void;
  providers: Providers;
  roomId: string;
  roomType: RoomType;
}

export function PlaylistItemSearchModal({
  fetcher,
  isOpen,
  onClose,
  providers,
  roomId,
  roomType,
}: Props) {
  const labels = getRoomLabels(roomType);
  const [selected, setProvider] = useState<SourceType>('youtube');
  const provider = providers.includes(selected) ? selected : providers[0];
  const [query, setQuery] = useState('');
  const busy = fetcher.state !== 'idle';
  const searching = busy && fetcher.formData?.get('intent') === 'search';
  const canSearch =
    Boolean(provider) &&
    !busy &&
    query.trim().length >= providerSearchMinLength;
  const search = fetcher.data?.search;
  const current =
    !searching &&
    fetcher.data?.roomId === roomId &&
    search?.provider === provider &&
    search?.query === query.trim();
  const results = current ? search?.results : null;

  return (
    <MotionProvider>
      <Modal
        ariaLabelledBy="remote-search-title"
        isOpen={isOpen}
        onClose={onClose}
        size="md"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="remote-search-title"
              className="text-theme font-sans text-base font-semibold tracking-normal normal-case"
            >
              {labels.add}
            </h2>
            <p className="text-theme-muted mt-1 text-xs">
              {provider
                ? `Enter at least ${providerSearchMinLength} characters to search.`
                : 'This room has no enabled providers.'}
            </p>
          </div>
          <Button
            type="button"
            onClick={onClose}
            variant="ghost"
            size="icon"
            aria-label="Close search"
          >
            <CloseIcon className="h-4 w-4" />
          </Button>
        </div>

        <div
          className={classNames(
            'mt-4 grid grid-cols-1 gap-2',
            providers.length > 1 && 'min-[360px]:grid-cols-2',
          )}
        >
          {providers.map((source) => (
            <Button
              key={source}
              type="button"
              size="none"
              aria-label={getProviderDisplayName(source)}
              aria-pressed={provider === source}
              onClick={() => setProvider(source)}
              className={classNames(
                'h-11 min-w-0 px-2 py-0',
                provider === source && 'border-primary/60 bg-primary/10',
              )}
              variant={provider === source ? 'tertiary-active' : 'tertiary'}
            >
              <ProviderMark provider={source} />
            </Button>
          ))}
        </div>

        <fetcher.Form
          method="post"
          aria-busy={searching}
          onSubmit={(event) => {
            if (!canSearch) event.preventDefault();
          }}
          className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-stretch gap-2"
        >
          <input type="hidden" name="intent" value="search" />
          <input type="hidden" name="roomId" value={roomId} />
          {provider && <input type="hidden" name="provider" value={provider} />}
          <SearchField
            name="query"
            label={
              provider
                ? `Search ${getProviderDisplayName(provider)}`
                : `Search ${labels.items}`
            }
            minLength={providerSearchMinLength}
            value={query}
            onInput={setQuery}
            onClear={() => setQuery('')}
            disabled={!provider}
            required
          />
          <Button
            size="field"
            type="submit"
            variant="primary"
            disabled={!canSearch}
          >
            {searching ? 'Searching…' : 'Search'}
          </Button>
        </fetcher.Form>
        {current && fetcher.data?.error && (
          <p role="alert" className="text-error mt-3">
            {fetcher.data.error}
          </p>
        )}

        <div className="mt-4 max-h-[50vh] space-y-2 overflow-y-auto">
          {results?.length === 0 && (
            <p
              role="status"
              className="text-theme-muted py-4 text-center text-sm"
            >
              No results found.
            </p>
          )}
          {results?.map((result) => (
            <fetcher.Form
              key={`${result.source}-${result.id}`}
              method="post"
              className="border-theme bg-theme-surface flex items-center gap-3 rounded-2xl border py-2 pr-2 pl-3"
            >
              <input type="hidden" name="intent" value="addPlaylistItem" />
              <input type="hidden" name="roomId" value={roomId} />
              <input type="hidden" name="sourceType" value={result.source} />
              <input type="hidden" name="sourceId" value={result.id} />
              <input
                type="hidden"
                name="providerUrl"
                value={result.providerUrl ?? ''}
              />
              <input type="hidden" name="title" value={result.title} />
              <input
                type="hidden"
                name="publisher"
                value={result.publisher ?? ''}
              />
              <input
                type="hidden"
                name="thumbnailUrl"
                value={result.thumbnailUrl ?? ''}
              />
              <input
                type="hidden"
                name="duration"
                value={result.duration ?? ''}
              />
              <img
                src={result.thumbnailUrl}
                alt=""
                className="h-12 w-12 shrink-0 rounded-lg object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="text-theme line-clamp-2 text-xs">
                  {result.title}
                </p>
                <p className="text-theme-muted mt-1 truncate text-xs">
                  {result.publisher}
                </p>
              </div>
              <Button
                type="submit"
                variant="primary"
                size="icon"
                disabled={busy}
                aria-label={`Add ${result.title}`}
              >
                <PlusIcon className="h-4 w-4" />
              </Button>
            </fetcher.Form>
          ))}
        </div>
      </Modal>
    </MotionProvider>
  );
}
