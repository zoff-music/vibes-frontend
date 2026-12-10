import { Form, useSubmit } from '@kasperrt/smolter/preact';
import { Button, Input, SegmentedControl } from '@vibes/ui/web';
import { useEffect, useState } from 'preact/compat';
import type { RoomBrowserSearch } from '../utils/search';

interface RoomBrowserFiltersProps {
  search: RoomBrowserSearch;
  pending: boolean;
}

const roomFilters = [
  { value: 'true', label: 'Live rooms' },
  { value: 'false', label: 'All public rooms' },
];

export function RoomBrowserFilters({
  search,
  pending,
}: RoomBrowserFiltersProps) {
  const [query, setQuery] = useState(search.q);
  const [live, setLive] = useState(String(search.live));
  const submit = useSubmit();

  useEffect(() => {
    setQuery(search.q);
    setLive(String(search.live));
  }, [search.q, search.live]);

  const changeFilter = (value: string) => {
    setLive(value);
    submit(
      { q: query.trim(), live: value, type: search.roomType.toLowerCase() },
      { method: 'get', action: '/rooms/explore', preventScrollReset: true },
    );
  };

  return (
    <Form
      action="/rooms/explore"
      method="get"
      preventScrollReset
      role="search"
      aria-label="Find public rooms"
      className="border-theme bg-theme-surface grid items-end gap-4 rounded-2xl border p-4 shadow-xs sm:p-5 md:grid-cols-2 md:gap-8"
    >
      <input type="hidden" name="type" value={search.roomType.toLowerCase()} />
      <div>
        <p className="text-theme-muted mb-2 text-xs font-medium">Show rooms</p>
        <SegmentedControl
          label="Room activity"
          name="live"
          value={live}
          options={roomFilters}
          onChange={changeFilter}
        />
      </div>
      <div className="flex min-w-0 items-end gap-2">
        <Input
          label="Search by name"
          name="q"
          type="search"
          placeholder="Find a room…"
          maxLength={100}
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          containerClassName="mb-0! min-w-0 flex-1"
        />
        <Button
          type="submit"
          disabled={pending}
          variant="tertiary"
          size="field"
          className="shrink-0"
        >
          Search
        </Button>
      </div>
    </Form>
  );
}
