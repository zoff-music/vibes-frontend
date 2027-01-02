import { Form, useNavigate } from '@kasperrt/smolter/preact';
import { SearchField } from '@vibes/ui/web';
import { RoomTypeLinks } from '../../../components/rooms/RoomTypeLinks';
import { type RoomBrowserSearch, roomBrowserUrl } from '../utils/search';

interface RoomBrowserFiltersProps {
  search: RoomBrowserSearch;
  query: string;
  /** Saved rooms live in this browser, so their search filters in place. */
  local: boolean;
  onTypeIntent: (type: RoomBrowserSearch['roomType']) => void;
  onQueryChange: (query: string) => void;
}

export function RoomBrowserFilters({
  search,
  query,
  local,
  onTypeIntent,
  onQueryChange,
}: RoomBrowserFiltersProps) {
  const navigate = useNavigate();
  const placeholder = local ? 'Filter rooms' : 'Search public rooms';

  const clear = () => {
    onQueryChange('');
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
        className="min-w-0 sm:flex-1 lg:max-w-sm"
      >
        <SearchField
          name="q"
          label={placeholder}
          maxLength={100}
          value={query}
          onInput={onQueryChange}
          onClear={clear}
        />
        {search.roomType && (
          <input
            type="hidden"
            name="type"
            value={search.roomType.toLowerCase()}
          />
        )}
        {search.live && <input type="hidden" name="live" value="true" />}
      </Form>
      <RoomTypeLinks
        selected={search.roomType}
        {...(local && { onIntent: onTypeIntent })}
        href={(roomType) =>
          roomBrowserUrl({
            ...search,
            ...(local && { q: '', live: false }),
            roomType,
            from: 0,
          })
        }
      />
    </div>
  );
}
