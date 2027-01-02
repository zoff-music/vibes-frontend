import { useFetcher } from '@kasperrt/smolter/preact';
import type { PublicRoomResultV3 } from '@vibes/models';
import { RoomPagination } from '../../../components/rooms/RoomPagination';
import { type RoomBrowserSearch, roomBrowserUrl } from '../utils/search';

interface RoomBrowserPaginationProps {
  result: PublicRoomResultV3;
  search: RoomBrowserSearch;
  pending: boolean;
}

export function RoomBrowserPagination({
  result,
  search,
  pending,
}: RoomBrowserPaginationProps) {
  const prefetcher = useFetcher();
  const prefetch = (from: number) => {
    if (pending || prefetcher.state !== 'idle') return;

    const url = new URL(
      roomBrowserUrl({ ...search, from }),
      window.location.origin,
    );
    url.searchParams.set('intent', 'prefetch');
    void prefetcher.load(`${url.pathname}${url.search}`);
  };

  return (
    <RoomPagination
      from={search.from}
      total={result.total}
      pending={pending}
      onIntent={prefetch}
      href={(from) => roomBrowserUrl({ ...search, from })}
    />
  );
}
