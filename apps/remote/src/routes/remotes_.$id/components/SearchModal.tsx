import type { FetcherWithComponents } from '@kasperrt/smolter/preact';
import type { RoomType, SourceType } from '@vibes/models';
import { classNames, getProviderItemUrl } from '@vibes/shared';
import { getRoomLabels } from '@vibes/ui/shared';
import {
  Button,
  CloseIcon,
  Input,
  Modal,
  PlusIcon,
  ProviderAttributionMark,
  ProviderMark,
} from '@vibes/ui/web';
import { useState } from 'preact/compat';
import type { ControllerActionData } from '../clientAction';

interface Props {
  fetcher: FetcherWithComponents<ControllerActionData>;
  isOpen: boolean;
  onClose: () => void;
  providers: string[];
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
  const [provider, setProvider] = useState<SourceType>('youtube');
  const results =
    fetcher.data?.intent === 'search' ? (fetcher.data.searchResults ?? []) : [];

  return (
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
            className="font-display text-theme text-lg"
          >
            {labels.add}
          </h2>
          <p className="text-theme-muted mt-2 text-sm">
            Search enabled providers from the remote.
          </p>
        </div>
        <Button
          type="button"
          onClick={onClose}
          variant="ghost"
          size="icon"
          aria-label="Close search"
        >
          <CloseIcon className="h-5 w-5" />
        </Button>
      </div>

      <div
        className={classNames(
          'mt-5 grid grid-cols-1 gap-2',
          providers.length > 1 && 'min-[360px]:grid-cols-2',
        )}
      >
        {providers.map((item) => {
          const source = item as SourceType;

          return (
            <Button
              key={item}
              type="button"
              size="none"
              aria-pressed={provider === source}
              onClick={() => setProvider(source)}
              className={classNames(
                'h-14 min-w-0 px-2 py-0',
                provider === source && 'ring-1 ring-secondary/40',
              )}
              variant={provider === source ? 'tertiary-active' : 'tertiary'}
            >
              <ProviderMark provider={source} />
            </Button>
          );
        })}
      </div>

      <fetcher.Form
        method="post"
        className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] items-stretch gap-3"
      >
        <input type="hidden" name="intent" value="search" />
        <input type="hidden" name="roomId" value={roomId} />
        <input type="hidden" name="provider" value={provider} />
        <Input
          containerClassName="mb-0!"
          name="query"
          minLength={3}
          placeholder={`Search ${labels.items}`}
          required
        />
        <Button className="h-full" type="submit" variant="primary">
          Search
        </Button>
      </fetcher.Form>
      {fetcher.data?.intent === 'search' && fetcher.data.error && (
        <p role="alert" className="text-error mt-3">
          {fetcher.data.error}
        </p>
      )}

      <div className="mt-4 max-h-[50vh] space-y-2 overflow-y-auto">
        {results.map((result) => {
          const providerUrl = getProviderItemUrl(
            result.source,
            result.id,
            result.providerUrl,
          );

          return (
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
              <ProviderAttributionMark
                provider={result.source}
                title={result.title}
                {...(providerUrl && { href: providerUrl })}
              />
              <Button
                type="submit"
                variant="secondary"
                size="icon"
                aria-label={`Add ${result.title}`}
              >
                <PlusIcon className="h-4 w-4" />
              </Button>
            </fetcher.Form>
          );
        })}
      </div>
    </Modal>
  );
}
