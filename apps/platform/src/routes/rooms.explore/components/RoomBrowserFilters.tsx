import { Form, useSubmit } from '@kasperrt/smolter/preact';
import { Button, Input } from '@vibes/ui/web';
import { useEffect, useState } from 'preact/compat';
import type { RoomBrowserSearch } from '../utils/search';

interface RoomBrowserFiltersProps {
  search: RoomBrowserSearch;
  pending: boolean;
}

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
      {
        q: query.trim(),
        live: value,
        type: search.roomType?.toLowerCase() ?? 'all',
      },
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
      className="grid items-end gap-3 sm:grid-cols-[auto_auto_minmax(0,1fr)]"
    >
      <label className="text-theme-muted grid gap-2 text-xs font-medium">
        Room type
        <select
          name="type"
          value={search.roomType?.toLowerCase() ?? 'all'}
          onChange={(event) =>
            submit(
              { q: query.trim(), live, type: event.currentTarget.value },
              {
                method: 'get',
                action: '/rooms/explore',
                preventScrollReset: true,
              },
            )
          }
          className="border-theme bg-theme-surface text-theme focus-visible:ring-secondary h-11 rounded-xl border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
        >
          <option value="all">All rooms</option>
          <option value="music">Music</option>
          <option value="watch">Watch</option>
        </select>
      </label>
      <label className="text-theme-muted grid gap-2 text-xs font-medium">
        Activity
        <select
          name="live"
          value={live}
          onChange={(event) => changeFilter(event.currentTarget.value)}
          className="border-theme bg-theme-surface text-theme focus-visible:ring-secondary h-11 rounded-xl border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
        >
          <option value="true">Live rooms</option>
          <option value="false">All public rooms</option>
        </select>
      </label>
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
