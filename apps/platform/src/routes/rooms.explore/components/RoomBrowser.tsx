import {
  Link,
  useFetcher,
  useNavigate,
  useNavigation,
  useRevalidator,
} from '@kasperrt/smolter/preact';
import { classNames } from '@vibes/shared';
import { PUBLIC_ROOM_PAGE_SIZE } from '@vibes/shared/constants';
import { Button } from '@vibes/ui/web';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'preact/compat';
import { SitePage } from '../../../components/layout/SitePage';
import { TextLink } from '../../../components/layout/TextLink';
import { LibraryTabs } from '../../../components/rooms/LibraryTabs';
import { RoomPagination } from '../../../components/rooms/RoomPagination';
import { useRoomListRef } from '../../../components/rooms/useRoomListRef';
import { useRoomLibrary } from '../../../hooks/useRoomLibrary';
import {
  type RoomDiscoveryTab,
  saveRoomDiscoveryTab,
} from '../../../utils/roomDiscovery';
import { type RoomBrowserLoaderData, roomBrowserUrl } from '../utils/search';
import { RoomBrowserFilters } from './RoomBrowserFilters';
import { RoomBrowserPagination } from './RoomBrowserPagination';
import { RoomBrowserResults } from './RoomBrowserResults';

// The desktop library's sections, worded for a browser instead of a Mac.
const emptyMessages: Record<Exclude<RoomDiscoveryTab, 'public'>, string> = {
  recent: 'Rooms you join will appear here.',
  favourites: 'Use the heart on any room to keep it here.',
  mine: 'Create a room, or sign in as admin from Room Settings.',
};

const pages: Record<RoomDiscoveryTab, { title: string; description: string }> =
  {
    public: {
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
  library: initial,
  tab = 'public',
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
  const publicResult = firstPage
    ? settled?.request === firstPage
      ? settled.value
      : undefined
    : loaded;
  const navigate = useNavigate();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const prefetcher = useFetcher();
  const [query, setQuery] = useState(search.q);
  const savedQuery = query.trim().toLowerCase();
  const [opening] = useState({ initial, tab });
  const library = useRoomLibrary({
    initial: opening.initial,
    publicRooms: publicResult?.rooms,
    tab: opening.tab,
    roomType: search.roomType,
    query: savedQuery,
  });
  const { selected: exploreTab, tabs, favouriteIds, adminIds } = library;
  const selectView = (view: RoomDiscoveryTab) => {
    if (view === exploreTab) return;
    library.select(view);
    saveRoomDiscoveryTab(view, 'EXPLORE');
    if (view === 'public' && tab !== 'public')
      void revalidator({ route: '/rooms/explore' });
  };
  const warmTab = (view: RoomDiscoveryTab) => {
    if (view !== 'public') return library.prefetch(view, 0, search.roomType);
    if (tab === 'public' || prefetcher.state !== 'idle') return;
    const url = new URL(roomBrowserUrl(search), window.location.origin);
    url.searchParams.set('intent', 'prefetch');
    void prefetcher.load(`${url.pathname}${url.search}`);
  };
  const isDiscover = exploreTab === 'public';
  const result = tab === 'public' ? publicResult : undefined;
  const from = isDiscover ? search.from : library.from;
  const previousPage = useRef(from);
  const watch = search.roomType === 'WATCH';
  const heading =
    isDiscover && search.roomType
      ? watch
        ? 'Explore public YouTube watch rooms'
        : 'Explore public music rooms'
      : pages[exploreTab].title;
  const resultsRef = useRoomListRef(
    'explore',
    isDiscover ? result === undefined : library.pending,
  );
  const pending = navigation.location?.pathname === '/rooms/explore';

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
    if (previousPage.current !== from) {
      const results = resultsRef.current;
      results?.focus({ preventScroll: true });

      if (results && results.getBoundingClientRect().top < 0) {
        results.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    }

    previousPage.current = from;
  }, [resultsRef, from]);

  const savedList = library.rooms;

  let summary = '';

  if (isDiscover && result) {
    summary = `${result.total} ${result.total === 1 ? 'room' : 'rooms'}`;

    if (result.count > 0 && result.total > result.count) {
      summary = `${result.from + 1}–${result.to + 1} of ${summary}`;
    }
  }

  if (!isDiscover && library.total > 0) {
    summary = `${library.total} ${library.total === 1 ? 'room' : 'rooms'} · Saved in this browser`;
    if (library.total > PUBLIC_ROOM_PAGE_SIZE) {
      summary = `${from + 1}–${Math.min(from + PUBLIC_ROOM_PAGE_SIZE, library.total)} of ${summary}`;
    }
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

        <div
          data-nosnippet=""
          className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-8"
        >
          <LibraryTabs
            label="Room library section"
            tabs={tabs}
            selected={exploreTab}
            onSelect={selectView}
            onIntent={warmTab}
          />
          <RoomBrowserFilters
            search={search}
            query={query}
            local={!isDiscover}
            onTypeIntent={(type) => library.prefetch(exploreTab, 0, type)}
            onQueryChange={setQuery}
          />
        </div>

        {isDiscover && (
          <section
            ref={resultsRef}
            tabIndex={-1}
            aria-label="Public room results"
            data-measure="rooms"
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
                {Array.from(
                  { length: PUBLIC_ROOM_PAGE_SIZE },
                  (_, row) => row,
                ).map((row) => (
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
                favouriteIds={favouriteIds}
                adminIds={adminIds}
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
                  onClick={() => revalidator({ route: '/rooms/explore' })}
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
          <section
            ref={resultsRef}
            tabIndex={-1}
            aria-label={pages[exploreTab].title}
            aria-busy={library.pending}
            className="pt-3"
          >
            {savedList.length > 0 && (
              <RoomBrowserResults
                favouriteIds={favouriteIds}
                adminIds={adminIds}
                rooms={savedList}
                onJoin={joinRoom}
              />
            )}
            {library.pending && !savedList.length && (
              <p role="status" className="text-theme-muted py-5 text-sm">
                Loading rooms…
              </p>
            )}
            <RoomPagination
              from={library.from}
              total={library.total}
              pending={library.pending}
              onPage={library.setOffset}
              onIntent={(start) =>
                library.prefetch(exploreTab, start, search.roomType)
              }
            />
            {library.failed && (
              <p role="status" className="text-theme-muted mt-2 text-sm">
                Could not refresh rooms. Showing the last loaded details.
              </p>
            )}
            {savedList.length === 0 && !library.pending && (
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
                  onClick={() => selectView('public')}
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
