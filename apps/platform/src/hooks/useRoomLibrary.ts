import { useFetcher } from '@kasperrt/smolter/preact';
import type { PublicRoomV3, RoomType } from '@vibes/models';
import type { RoomPageEntry } from '@vibes/shared/requests';
import {
  ROOM_PAGE_PREFETCH_MS,
  type RoomDiscoveryTab,
  type RoomLibrarySnapshot,
  roomLibraryPage,
  savedRooms,
  useRoomLibraryStore,
} from '@vibes/shared/room-library';
import { ROOM_SUGGESTION_DELAY_MS } from '@vibes/shared/room-suggestions';
import { useEffect, useMemo, useRef, useState } from 'preact/compat';
import type { LibraryTab } from '../components/rooms/LibraryTabs';
import type { clientLoader } from '../routes/resources.summaries/clientLoader';

interface RoomLibraryOptions {
  preview?: boolean;
  initial?: RoomLibrarySnapshot | undefined;
  publicRooms?: PublicRoomV3[] | null | undefined;
  tab: RoomDiscoveryTab;
  roomType?: RoomType | undefined;
  query?: string;
}

function pageUrl(
  tab: RoomDiscoveryTab,
  from: number | undefined,
  type: RoomType | undefined,
  query: string,
) {
  const params = new URLSearchParams({ tab });
  if (from === undefined) params.set('preview', '1');
  else params.set('from', String(from));
  if (type) params.set('type', type);
  if (query) params.set('q', query);
  return `/resources/summaries?${params}`;
}

export function useRoomLibrary({
  initial,
  publicRooms,
  tab,
  roomType,
  query = '',
  preview = false,
}: RoomLibraryOptions) {
  const stored = useRoomLibraryStore((state) => state.rooms);
  const [opening] = useState({ roomType, tab });
  const [choice, setChoice] = useState<RoomDiscoveryTab>();
  const selected = choice ?? opening.tab;
  const [position, setPosition] = useState({ from: 0, roomType, query });
  const offset =
    position.roomType === roomType && position.query === query
      ? position.from
      : 0;
  const setOffset = (from: number) => {
    setChoice(selected);
    setPosition({ from, roomType, query });
  };
  const [hydrated, setHydrated] = useState(false);
  const { load, data, state, error } = useFetcher<typeof clientLoader>();
  const [last, setLast] = useState<typeof data>();
  const intent = useRef<
    | {
        url: string;
        expires: number;
        stored: typeof stored;
      }
    | undefined
  >(undefined);

  useEffect(() => {
    if (position.roomType !== roomType || position.query !== query)
      setPosition({ from: 0, roomType, query });
  }, [position, roomType, query]);

  useEffect(() => setHydrated(true), []);

  // The server and the first client render share a snapshot. Once mounted,
  // local storage also covers older or truncated cookies. Matching IDs reuse
  // the server's summaries without another read.
  const page = useMemo(() => {
    if (initial && !hydrated) {
      return {
        entries: initial.entries,
        counts: initial.counts,
        from: 0,
        total: selected === 'public' ? 0 : initial.counts[selected],
      };
    }
    return roomLibraryPage(
      { entries: savedRooms(stored) },
      {
        tab: selected,
        roomType,
        query,
        from: offset,
        preview,
        publicRooms,
      },
    );
  }, [
    initial,
    hydrated,
    stored,
    roomType,
    query,
    offset,
    preview,
    selected,
    publicRooms,
  ]);

  const key = page.entries.map((entry) => entry.id).join(',');
  const onServerPage =
    initial &&
    !choice &&
    selected === opening.tab &&
    key === initial.entries.map((entry) => entry.id).join(',');
  const needsPage = selected !== 'public' && !!key && !onServerPage;
  const url = needsPage
    ? pageUrl(selected, preview ? undefined : page.from, roomType, query)
    : '';
  const matches =
    data?.tab === selected &&
    data.entries.map((entry) => entry.id).join(',') === key;
  const current = matches ? data : last;
  const ready =
    current?.tab === selected &&
    current.entries.map((entry) => entry.id).join(',') === key;
  const pending = needsPage && !error && !ready;

  useEffect(() => {
    if (matches && data) setLast(data);
  }, [data, matches]);

  // The summary request depends on visible IDs. Updating a favourite badge or
  // a room outside this list should not fetch the same summaries again.
  useEffect(() => {
    if (!url || !key) return;
    const warm = intent.current;
    intent.current = undefined;
    if (
      warm?.url === url &&
      warm.stored === useRoomLibraryStore.getState().rooms &&
      warm.expires > Date.now()
    )
      return;
    if (!query) {
      void load(url);
      return;
    }
    const timer = setTimeout(() => void load(url), ROOM_SUGGESTION_DELAY_MS);
    return () => clearTimeout(timer);
  }, [key, url, query, load]);

  // Keep one intent read on this page's fetcher. It never enters the shared
  // public cache or replaces the currently displayed page just by hovering.
  const prefetch = (view: RoomDiscoveryTab, from = 0, type?: RoomType) => {
    if (pending || state !== 'idle' || view === 'public') return;
    const target = pageUrl(view, preview ? undefined : from, type, query);
    const warm = intent.current;
    if (
      warm?.url === target &&
      warm.stored === stored &&
      warm.expires > Date.now()
    )
      return;
    intent.current = {
      url: target,
      expires: Date.now() + ROOM_PAGE_PREFETCH_MS,
      stored,
    };
    void load(target);
  };

  const previous =
    last?.tab === selected && last.query === query && last.roomType === roomType
      ? last
      : selected === opening.tab && roomType === opening.roomType && !query
        ? initial
        : undefined;
  const visible =
    pending && previous && previous.from !== page.from ? previous : page;
  const details = useMemo(() => {
    const map = new Map<string, PublicRoomV3>();
    for (const room of publicRooms ?? []) map.set(room.id, room);
    for (const room of initial?.rooms ?? []) map.set(room.id, room);
    for (const room of current?.rooms ?? []) map.set(room.id, room);
    return map;
  }, [publicRooms, initial, current]);

  const rooms = useMemo<RoomPageEntry[]>(() => {
    if (selected === 'public') return publicRooms ?? [];
    if (
      pending &&
      visible === page &&
      visible.entries.some(({ id }) => !details.has(id))
    )
      return [];
    return visible.entries.map((room) => details.get(room.id) ?? room);
  }, [selected, publicRooms, pending, visible, page, details]);

  const favouriteIds = useMemo(
    () =>
      new Set(
        visible.entries.filter((room) => room.favourite).map((room) => room.id),
      ),
    [visible],
  );
  const adminIds = useMemo(
    () =>
      new Set(
        visible.entries.filter((room) => room.admin).map((room) => room.id),
      ),
    [visible],
  );

  const { recent, favourites, mine } = page.counts;
  const tabs: LibraryTab<RoomDiscoveryTab>[] = [
    { id: 'public', label: 'Discover' },
    { id: 'recent', label: 'Recent', ...(recent && { count: recent }) },
    {
      id: 'favourites',
      label: 'Favourites',
      ...(favourites && { count: favourites }),
    },
    { id: 'mine', label: 'My Rooms', ...(mine && { count: mine }) },
  ];

  return {
    selected,
    prefetch,
    select: (view: RoomDiscoveryTab) => {
      setChoice(view);
      setPosition({ from: 0, roomType, query });
    },
    from: visible.from,
    total: page.total,
    setOffset,
    rooms,
    tabs,
    favouriteIds,
    adminIds,
    pending,
    failed:
      selected !== 'public' &&
      (onServerPage
        ? initial.failed
        : needsPage && (Boolean(error) || (ready && current.failed))),
  };
}
