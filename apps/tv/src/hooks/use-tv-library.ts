import { useEffect, useRef, useState } from 'react';
import type { TvRoomTypeFilter } from '@/utils/recent-rooms';

type LibraryTab = 'discover' | 'recent' | 'browse';

export function useTvLibrary(
  roomType: TvRoomTypeFilter,
  loadPage: (from: number, query: string) => void,
) {
  const [activeTab, setActiveTab] = useState<LibraryTab>('discover');
  const [query, setQuery] = useState('');
  const submitted = useRef('');
  const previousType = useRef(roomType);

  // Paging and changing the filter use the last submitted search. Typing
  // with a remote should never start a request on each keystroke.
  useEffect(() => {
    if (previousType.current === roomType) return;
    previousType.current = roomType;
    if (activeTab === 'browse') loadPage(0, submitted.current);
  }, [activeTab, loadPage, roomType]);

  const search = () => {
    submitted.current = query.trim();
    loadPage(0, submitted.current);
  };
  const selectTab = (tab: LibraryTab) => {
    setActiveTab(tab);
    if (tab === 'browse') search();
  };
  const goToPage = (from: number) => loadPage(from, submitted.current);

  return [
    { activeTab, query },
    { selectTab, setQuery, search, goToPage },
  ] as const;
}
