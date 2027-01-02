import type { RoomPageRequest } from '@vibes/shared/requests';
import { useRoomPage } from '@vibes/shared/use-room-page';
import { useState } from 'react';
import { loadRoomPage } from '@/requests/load-room-page';
import type {
  LibraryRoom,
  LibraryTab,
  RoomTypeFilter,
} from '@/utils/room-library';

export function useRoomLibraryPage(library: LibraryRoom[], visible: boolean) {
  const [activeTab, setActiveTab] = useState<LibraryTab>('discover');
  const [roomType, setRoomType] = useState<RoomTypeFilter>('ALL');
  const [query, setQuery] = useState('');
  const [offset, setOffset] = useState(0);

  const options = (
    tab: LibraryTab,
    type: RoomTypeFilter,
    from: number,
  ): RoomPageRequest => {
    if (tab === 'discover')
      return { roomType: type, from, ...(query && { query }) };
    const filter = query.toLowerCase();
    const saved = library.filter((room) => {
      if (type !== 'ALL' && type !== room.roomType) return false;
      if (filter && !room.name.toLowerCase().includes(filter)) return false;
      if (tab === 'recent') return room.visitedAt > 0;
      return tab === 'favourites' ? room.favourite : room.admin;
    });
    if (tab === 'recent') saved.sort((a, b) => b.visitedAt - a.visitedAt);
    return { roomType: type, from, saved };
  };

  const [page, { prefetch, refresh }] = useRoomPage(
    loadRoomPage,
    options(activeTab, roomType, offset),
    visible,
    activeTab,
  );
  const selectTab = (tab: LibraryTab) => {
    if (activeTab === tab) return;
    setActiveTab(tab);
    setOffset(0);
  };
  const selectType = (type: RoomTypeFilter) => {
    if (type === roomType) return;
    setRoomType(type);
    setOffset(0);
  };
  const search = (text: string) => {
    if (!offset && text.trim() === query) void refresh();
    setQuery(text.trim());
    setOffset(0);
  };
  const prefetchTab = (tab: LibraryTab) => {
    if (activeTab !== tab) prefetch(options(tab, roomType, 0));
  };
  const prefetchType = (type: RoomTypeFilter) => {
    if (roomType !== type) prefetch(options(activeTab, type, 0));
  };
  const prefetchPage = (from: number) => {
    if (from >= 0 && from < page.total)
      prefetch(options(activeTab, roomType, from));
  };

  return [
    { ...page, activeTab, roomType, query },
    {
      refresh,
      search,
      selectTab,
      selectType,
      goToPage: setOffset,
      prefetchTab,
      prefetchType,
      prefetchPage,
    },
  ] as const;
}
