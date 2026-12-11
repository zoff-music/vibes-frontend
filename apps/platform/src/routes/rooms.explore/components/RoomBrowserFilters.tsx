import { Form, useNavigate } from '@kasperrt/smolter/preact';
import { CloseIcon, SearchIcon } from '@vibes/ui/web';
import { useRef } from 'preact/compat';
import { RoomTypeLinks } from '../../../components/rooms/RoomTypeLinks';
import { type RoomBrowserSearch, roomBrowserUrl } from '../utils/search';

interface RoomBrowserFiltersProps {
  search: RoomBrowserSearch;
  query: string;
  /** Saved rooms live in this browser, so their search filters in place. */
  local: boolean;
  onQueryChange: (query: string) => void;
}

export function RoomBrowserFilters({
  search,
  query,
  local,
  onQueryChange,
}: RoomBrowserFiltersProps) {
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const placeholder = local ? 'Filter rooms' : 'Search public rooms';

  const clear = () => {
    onQueryChange('');
    input.current?.focus();
    if (local || !search.q) return;
    void navigate(roomBrowserUrl({ ...search, q: '', from: 0 }), {
      replace: true,
      preventScrollReset: true,
    });
  };

  return (
    <div className="flex w-full min-w-0 items-center justify-between gap-2 max-sm:flex-col max-sm:items-stretch lg:w-auto lg:flex-1 lg:justify-end">
      <Form
        action="/rooms/explore"
        method="get"
        preventScrollReset
        role="search"
        aria-label={placeholder}
        onSubmit={(event) => {
          if (local) event.preventDefault();
        }}
        className="border-theme bg-theme-surface text-theme-muted focus-within:ring-secondary flex h-11 min-w-0 items-center gap-2 rounded-xl border px-3 focus-within:ring-2 sm:flex-1 lg:max-w-sm"
      >
        <SearchIcon aria-hidden="true" className="size-4 shrink-0" />
        <input
          ref={input}
          name="q"
          type="search"
          aria-label={placeholder}
          placeholder={placeholder}
          maxLength={100}
          value={query}
          onInput={(event) => onQueryChange(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && query) clear();
          }}
          className="text-theme placeholder:text-theme-subtle min-w-0 flex-1 bg-transparent text-sm outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {search.roomType && (
          <input
            type="hidden"
            name="type"
            value={search.roomType.toLowerCase()}
          />
        )}
        {search.live && <input type="hidden" name="live" value="true" />}
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={clear}
            className="text-theme-subtle hover:text-theme focus-visible:ring-secondary inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md focus-visible:ring-2 focus-visible:outline-none"
          >
            <CloseIcon className="size-3.5" />
          </button>
        )}
      </Form>
      <RoomTypeLinks
        selected={search.roomType}
        href={(roomType) => roomBrowserUrl({ ...search, roomType, from: 0 })}
      />
    </div>
  );
}
