import { Button, Input, Select } from '@vibes/ui/web';
import {
  type ChangeEvent,
  type FormEvent,
  useEffect,
  useState,
} from 'preact/compat';
import type { AdminRoomSearch } from '../loader';

interface AdminRoomFiltersProps {
  disabled: boolean;
  onSearch: (query: string) => void;
  onSort: (
    sortBy: AdminRoomSearch['sortBy'],
    order: AdminRoomSearch['order'],
  ) => void;
  search: AdminRoomSearch;
}

export function AdminRoomFilters({
  disabled,
  onSearch,
  onSort,
  search,
}: AdminRoomFiltersProps) {
  const [query, setQuery] = useState(search.q);

  useEffect(() => {
    setQuery(search.q);
  }, [search.q]);

  const handleQueryChange = (event: ChangeEvent<HTMLInputElement>) => {
    setQuery(event.currentTarget.value);
  };

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    onSearch(query.trim());
  };

  const handleSort = (event: ChangeEvent<HTMLSelectElement>) => {
    const [sortBy, order] = event.currentTarget.value.split(':');

    if (
      (sortBy !== 'listeners' && sortBy !== 'playlistItems') ||
      (order !== 'asc' && order !== 'desc')
    ) {
      return;
    }

    onSort(sortBy, order);
  };

  return (
    <form
      className="border-theme bg-theme-surface flex flex-col gap-3 rounded-2xl border p-4 shadow-xs sm:flex-row"
      onSubmit={handleSearch}
    >
      <Input
        aria-label="Search rooms by name"
        containerClassName="mb-0 min-w-0 flex-1"
        disabled={disabled}
        maxLength={roomQueryMaximumLength}
        onChange={handleQueryChange}
        placeholder="Search rooms by name…"
        type="search"
        value={query}
      />
      <Select
        aria-label="Sort rooms"
        disabled={disabled}
        onChange={handleSort}
        value={`${search.sortBy}:${search.order}`}
      >
        {roomSortOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
      <Button disabled={disabled} size="field" type="submit" variant="tertiary">
        Search
      </Button>
    </form>
  );
}

const roomSortOptions = [
  { label: 'Most participants', value: 'listeners:desc' },
  { label: 'Fewest participants', value: 'listeners:asc' },
  { label: 'Most playlist items', value: 'playlistItems:desc' },
  { label: 'Fewest playlist items', value: 'playlistItems:asc' },
];

const roomQueryMaximumLength = 100;
