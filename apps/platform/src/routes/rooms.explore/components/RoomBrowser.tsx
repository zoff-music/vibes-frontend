import {
  Link,
  useNavigate,
  useNavigation,
  useRevalidator,
} from '@kasperrt/smolter/preact';
import { classNames } from '@vibes/shared';
import { Button } from '@vibes/ui/web';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/compat';
import { SitePage } from '../../../components/layout/SitePage';
import { TextLink } from '../../../components/layout/TextLink';
import {
  type LibraryTab,
  LibraryTabs,
} from '../../../components/rooms/LibraryTabs';
import { useRoomListRef } from '../../../components/rooms/useRoomListRef';
import { useRoomLibraryStore } from '../../../stores/roomLibraryStore';
import { type RoomBrowserLoaderData, roomBrowserUrl } from '../utils/search';
import { RoomBrowserFilters } from './RoomBrowserFilters';
import { RoomBrowserPagination } from './RoomBrowserPagination';
import { RoomBrowserResults } from './RoomBrowserResults';

type ExploreTab = 'discover' | 'recent' | 'favourites' | 'mine';

// The desktop library's sections, worded for a browser instead of a Mac.
const emptyMessages: Record<Exclude<ExploreTab, 'discover'>, string> = {
  recent: 'Rooms you join will appear here.',
  favourites: 'Use the heart on any room to keep it here.',
  mine: 'Create a room, or sign in as admin from Room Settings.',
};

const pages: Record<ExploreTab, { title: string; description: string }> = {
  discover: {
    title: 'Explore public music and watch rooms',
    description:
      'Join a room to follow its playback and vote on what plays next.',
  },
  recent: {
    title: 'Recent Rooms',
    description: 'Rooms you have joined in this browser, newest first.',
  },
  favourites: {
    title: 'Favourite Rooms',
    description: 'Rooms you’ve saved with the heart.',
  },
  mine: {
    title: 'My Rooms',
    description: 'Rooms where you are signed in as an administrator.',
  },
};

export function RoomBrowser({
  result: loaded,
  firstPage,
  search,
}: RoomBrowserLoaderData) {
  // Resolve in the results area so a slow network never remounts the search
  // field or resets a library tab the visitor has already selected.
  const [settled, setSettled] = useState<{
    request: NonNullable<RoomBrowserLoaderData['firstPage']>;
    value: RoomBrowserLoaderData['result'];
  }>();
  useLayoutEffect(() => {
    if (!firstPage) return;
    let current = true;
    void firstPage.then((value) => {
      if (current) setSettled({ request: firstPage, value });
    });
    return () => {
      current = false;
    };
  }, [firstPage]);
  const result = firstPage
    ? settled?.request === firstPage
      ? settled.value
      : undefined
    : loaded;
  const navigate = useNavigate();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const previousPage = useRef(search.from);
  const [exploreTab, setExploreTab] = useState<ExploreTab>('discover');
  const isDiscover = exploreTab === 'discover';
  const watch = search.roomType === 'WATCH';
  const heading =
    isDiscover && search.roomType
      ? watch
        ? 'Explore public YouTube watch rooms'
        : 'Explore public music rooms'
      : pages[exploreTab].title;
  const resultsRef = useRoomListRef(
    'explore',
    result === undefined,
    isDiscover,
  );
  const [query, setQuery] = useState(search.q);
  const [mounted, setMounted] = useState(false);
  const libraryRooms = useRoomLibraryStore((state) => state.rooms);
  const pending = navigation.location?.pathname === '/rooms/explore';

  useEffect(() => {
    setMounted(true);
  }, []);

  // Synchronize URL changes before the first keystroke can reach the field.
  useLayoutEffect(() => {
    setQuery(search.q);
  }, [search.q]);

  const joinRoom = useCallback(
    (roomId: string) => {
      navigate(`/${encodeURIComponent(roomId)}`);
    },
    [navigate],
  );

  useEffect(() => {
    if (previousPage.current !== search.from) {
      const results = resultsRef.current;
      results?.focus({ preventScroll: true });

      if (results && results.getBoundingClientRect().top < 0) {
        results.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    }

    previousPage.current = search.from;
  }, [resultsRef, search.from]);

  const publicRoomMap = useMemo(() => {
    const map = new Map(
      (result?.rooms ?? []).map((room) => [room.id, room] as const),
    );
    return map;
  }, [result?.rooms]);

  const scopedLibrary = useMemo(
    () =>
      mounted
        ? libraryRooms.filter(
            (entry) => !search.roomType || entry.roomType === search.roomType,
          )
        : [],
    [libraryRooms, mounted, search.roomType],
  );

  const favouriteRooms = useMemo(
    () =>
      scopedLibrary
        .filter((entry) => entry.favourite)
        .map((entry) => publicRoomMap.get(entry.id) ?? entry),
    [publicRoomMap, scopedLibrary],
  );

  const recentRooms = useMemo(
    () =>
      scopedLibrary
        .filter((entry) => entry.visitedAt > 0)
        .sort((a, b) => b.visitedAt - a.visitedAt)
        .map((entry) => publicRoomMap.get(entry.id) ?? entry),
    [publicRoomMap, scopedLibrary],
  );

  const myRooms = useMemo(
    () =>
      scopedLibrary
        .filter((entry) => entry.admin)
        .map((entry) => publicRoomMap.get(entry.id) ?? entry),
    [publicRoomMap, scopedLibrary],
  );

  const tabs: LibraryTab<ExploreTab>[] = [
    { id: 'discover', label: 'Discover' },
    {
      id: 'recent',
      label: 'Recent',
      ...(mounted && recentRooms.length > 0 && { count: recentRooms.length }),
    },
    {
      id: 'favourites',
      label: 'Favourites',
      ...(mounted &&
        favouriteRooms.length > 0 && {
          count: favouriteRooms.length,
        }),
    },
    {
      id: 'mine',
      label: 'My Rooms',
      ...(mounted && myRooms.length > 0 && { count: myRooms.length }),
    },
  ];

  const savedQuery = query.trim().toLowerCase();
  const savedRooms = {
    recent: recentRooms,
    favourites: favouriteRooms,
    mine: myRooms,
  };
  const savedList = (
    exploreTab === 'discover' ? [] : savedRooms[exploreTab]
  ).filter((room) => room.name.toLowerCase().includes(savedQuery));

  let summary = '';

  if (isDiscover && result) {
    summary = `${result.total} ${result.total === 1 ? 'room' : 'rooms'}`;

    if (result.count > 0 && result.total > result.count) {
      summary = `${result.from + 1}–${result.to + 1} of ${summary}`;
    }
  }

  if (!isDiscover && savedList.length > 0) {
    summary = `${savedList.length} ${savedList.length === 1 ? 'room' : 'rooms'} · Saved in this browser`;
  }

  return (
    <SitePage>
      <div className="pt-8 pb-12 sm:pt-10 sm:pb-16">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h1 className="font-pixel text-theme text-2xl leading-tight text-balance normal-case sm:text-3xl">
            {heading}
          </h1>
          <span
            role="status"
            aria-live="polite"
            aria-atomic="true"
            data-nosnippet=""
            className="text-theme-subtle min-h-4 text-xs tabular-nums"
          >
            {summary}
          </span>
        </div>
        {pages[exploreTab].description && (
          <p className="text-theme-muted mt-1.5 max-w-2xl text-sm leading-relaxed text-pretty">
            {pages[exploreTab].description}
            {isDiscover && (
              <>
                {' '}
                Or{' '}
                <TextLink
                  to={watch ? '/rooms/create?type=watch' : '/rooms/create'}
                >
                  start your own room
                </TextLink>{' '}
                and invite friends with a link.
              </>
            )}
          </p>
        )}

        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
          <LibraryTabs
            label="Room library section"
            tabs={tabs}
            selected={exploreTab}
            onSelect={setExploreTab}
          />
          <RoomBrowserFilters
            search={search}
            query={query}
            local={!isDiscover}
            onQueryChange={setQuery}
          />
        </div>

        {isDiscover && (
          <section
            ref={resultsRef}
            tabIndex={-1}
            aria-label="Public room results"
            aria-busy={pending || result === undefined}
            className={classNames(
              'scroll-mt-6 pt-5 transition-opacity duration-150 focus:outline-none',
              result === undefined && 'overflow-clip',
              pending && 'opacity-60',
            )}
          >
            {result === undefined && (
              <div
                role="status"
                className="grid gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-3"
              >
                <span className="sr-only">Loading public rooms…</span>
                {[1, 2, 3, 4, 5, 6].map((row) => (
                  <div
                    key={row}
                    aria-hidden="true"
                    className="bg-theme-surface h-16 rounded-xl motion-safe:animate-pulse"
                  />
                ))}
              </div>
            )}
            {result && result.count > 0 && (
              <RoomBrowserResults
                rooms={result.rooms}
                onJoin={joinRoom}
                featureLive={search.from === 0 && !search.q}
              />
            )}

            {result && result.count === 0 && (
              <div className="px-5 py-14 text-center sm:py-20">
                <h2 className="font-pixel text-theme text-lg text-balance normal-case">
                  {search.q && `No rooms matching “${search.q}”.`}
                  {!search.q && search.live && 'No live rooms right now.'}
                  {!search.q && !search.live && 'No public rooms yet.'}
                </h2>
                <p className="text-theme-muted mt-2 text-sm text-pretty">
                  {search.q || search.live
                    ? 'Try another name, or browse every public room.'
                    : 'Start a room and share the link with your friends.'}
                </p>
                <Link
                  to={
                    !search.q && !search.live
                      ? `/rooms/create${search.roomType === 'WATCH' ? '?type=watch' : ''}`
                      : roomBrowserUrl({
                          ...search,
                          q: '',
                          live: false,
                          from: 0,
                        })
                  }
                  className="font-pixel focus-visible:ring-secondary dark:text-secondary mt-4 inline-flex items-center gap-1 rounded text-xs text-cyan-800 focus-visible:ring-2 focus-visible:outline-none"
                >
                  {!search.q && !search.live
                    ? 'Start a room'
                    : 'Browse all public rooms'}{' '}
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            )}

            {result === null && (
              <div className="px-5 py-14 text-center">
                <p className="text-theme-muted text-sm">
                  We couldn’t load the rooms. Give it another try.
                </p>
                <Button
                  onClick={() => revalidator()}
                  disabled={pending}
                  variant="tertiary"
                  className="mt-4"
                >
                  Try again
                </Button>
              </div>
            )}

            {result && (
              <RoomBrowserPagination
                result={result}
                search={search}
                pending={pending}
              />
            )}
          </section>
        )}

        {!isDiscover && (
          <section aria-label={pages[exploreTab].title} className="pt-3">
            {savedList.length > 0 && (
              <RoomBrowserResults rooms={savedList} onJoin={joinRoom} />
            )}
            {savedList.length === 0 && (
              <div className="px-5 py-14 text-center sm:py-20">
                <h2 className="font-pixel text-theme text-sm normal-case">
                  {savedQuery || search.roomType
                    ? 'No matching rooms'
                    : 'Nothing here yet'}
                </h2>
                <p className="text-theme-muted mx-auto mt-1 max-w-sm text-sm leading-5 text-pretty">
                  {savedQuery || search.roomType
                    ? 'Try another name or room type.'
                    : emptyMessages[exploreTab]}
                </p>
                <button
                  type="button"
                  onClick={() => setExploreTab('discover')}
                  className="font-pixel focus-visible:ring-secondary dark:text-secondary mt-4 inline-flex cursor-pointer items-center gap-1 rounded text-xs text-cyan-800 focus-visible:ring-2 focus-visible:outline-none"
                >
                  Discover rooms <span aria-hidden="true">→</span>
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    </SitePage>
  );
}
