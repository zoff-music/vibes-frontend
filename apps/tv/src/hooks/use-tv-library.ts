import type { PlaylistItem, PublicRoomResultV3, RoomType } from '@vibes/models';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRoomPlaybacks } from '@/hooks/use-room-playbacks';
import { loadPublicRooms } from '@/requests/load-public-rooms';
import type { RecentTvRoom, TvRoomTypeFilter } from '@/utils/recent-rooms';

type LibraryTab = 'discover' | 'recent' | 'browse';

interface RoomCard {
  id: string;
  name: string;
  roomType: RoomType;
  listenerCount?: number;
  playlistItemCount?: number;
  currentPlaylistItem?: PlaylistItem | null;
}

export function useTvLibrary(
  roomType: TvRoomTypeFilter,
  recentRooms: RecentTvRoom[],
) {
  const [activeTab, setActiveTab] = useState<LibraryTab>('discover');
  const [query, setQuery] = useState('');
  const submitted = useRef('');
  const pending = useRef<AbortController | null>(null);
  const [result, setResult] = useState<PublicRoomResultV3 | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const goToPage = useCallback(
    async (from: number) => {
      pending.current?.abort();
      setResult(null);
      setError('');
      if (activeTab === 'recent') {
        setLoading(false);
        return;
      }
      const request = new AbortController();
      pending.current = request;
      setLoading(true);
      const response = await loadPublicRooms({
        from,
        roomType,
        ...(activeTab === 'browse' && { query: submitted.current }),
        signal: request.signal,
      });
      if (request.signal.aborted) return;
      setResult(response.data);
      setError(response.error);
      setLoading(false);
    },
    [activeTab, roomType],
  );

  useEffect(() => {
    void goToPage(0);
    return () => pending.current?.abort();
  }, [goToPage]);

  // Paging and changing the filter use the last submitted search. Typing
  // with a remote should never start a request on each keystroke.
  const search = () => {
    submitted.current = query.trim();
    void goToPage(0);
  };
  const selectTab = (tab: LibraryTab) => {
    if (tab === activeTab && tab === 'browse') {
      search();
      return;
    }
    if (tab === 'browse') submitted.current = query.trim();
    setActiveTab(tab);
  };

  const publicRooms = activeTab === 'recent' ? null : result?.rooms;
  const cards = useMemo<RoomCard[]>(() => {
    if (activeTab === 'recent') {
      return recentRooms.filter(
        (room) => roomType === 'ALL' || room.roomType === roomType,
      );
    }
    return publicRooms?.slice(0, 12) ?? [];
  }, [activeTab, recentRooms, publicRooms, roomType]);
  const missingPlaybackIds = useMemo(
    () =>
      cards
        .filter((room) => room.currentPlaylistItem === undefined)
        .map((room) => room.id),
    [cards],
  );
  const playbacks = useRoomPlaybacks(missingPlaybackIds);
  const totalCount =
    activeTab === 'recent' ? cards.length : (result?.total ?? 0);

  return [
    { activeTab, cards, error, loading, playbacks, query, result, totalCount },
    { selectTab, setQuery, search, goToPage },
  ] as const;
}
