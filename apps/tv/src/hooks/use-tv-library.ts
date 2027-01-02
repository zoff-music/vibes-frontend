import type { RoomPageRequest } from '@vibes/shared/requests';
import { useRoomPage } from '@vibes/shared/use-room-page';
import { useEffect, useState } from 'react';
import { isAppVisible, subscribeToAppVisibility } from '@/lib/app-visibility';
import { loadRoomPage } from '@/requests/load-room-page';
import type { RecentTvRoom, TvRoomTypeFilter } from '@/utils/recent-rooms';

type LibraryTab = 'discover' | 'recent' | 'browse';

export function useTvLibrary(
  roomType: TvRoomTypeFilter,
  recentRooms: RecentTvRoom[],
) {
  const [activeTab, setActiveTab] = useState<LibraryTab>('discover');
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [position, setPosition] = useState({ from: 0, roomType });
  const [visible, setVisible] = useState(isAppVisible);
  useEffect(() => {
    if (position.roomType !== roomType) setPosition({ from: 0, roomType });
  }, [position, roomType]);

  const options = (
    tab: LibraryTab,
    type: TvRoomTypeFilter,
    from: number,
  ): RoomPageRequest => ({
    from,
    roomType: type,
    ...(tab === 'browse' && {
      query: activeTab === 'browse' ? submitted : query.trim(),
    }),
    ...(tab === 'recent' && {
      saved: recentRooms.filter(
        (room) => type === 'ALL' || room.roomType === type,
      ),
    }),
  });
  const offset = position.roomType === roomType ? position.from : 0;
  const [page, { prefetch, refresh, cancel }] = useRoomPage(
    loadRoomPage,
    options(activeTab, roomType, offset),
    visible,
    activeTab,
  );

  useEffect(
    () =>
      subscribeToAppVisibility((active) => {
        if (!active) cancel();
        setVisible(active);
      }),
    [cancel],
  );

  // Paging and filtering use the submitted search, never the remote's draft.
  const goToPage = (from: number) => setPosition({ from, roomType });
  const search = () => {
    if (!offset && submitted === query.trim()) void refresh();
    setSubmitted(query.trim());
    goToPage(0);
  };
  const selectTab = (tab: LibraryTab) => {
    if (tab === activeTab) {
      if (tab === 'browse') search();
      return;
    }
    if (tab === 'browse') setSubmitted(query.trim());
    goToPage(0);
    setActiveTab(tab);
  };
  const prefetchTab = (tab: LibraryTab) => {
    if (tab !== activeTab) prefetch(options(tab, roomType, 0));
  };
  const prefetchType = (type: TvRoomTypeFilter) => {
    if (type !== roomType) prefetch(options(activeTab, type, 0));
  };
  const prefetchPage = (from: number) => {
    if (from >= 0 && from < page.total)
      prefetch(options(activeTab, roomType, from));
  };

  return [
    {
      activeTab,
      cards: page.rooms,
      error: page.error,
      loading: page.loading,
      query,
      from: page.from,
      totalCount: page.total,
    },
    {
      selectTab,
      setQuery,
      search,
      goToPage,
      prefetchTab,
      prefetchType,
      prefetchPage,
    },
  ] as const;
}
