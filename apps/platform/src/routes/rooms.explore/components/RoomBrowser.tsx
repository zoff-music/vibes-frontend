import {
  Link,
  useNavigate,
  useNavigation,
  useRevalidator,
} from '@kasperrt/smolter/preact';
import { classNames } from '@vibes/shared';
import { Button, LinkButton } from '@vibes/ui/web';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/compat';
import { SitePage } from '../../../components/layout/SitePage';
import { useRoomLibraryStore } from '../../../stores/roomLibraryStore';
import { type RoomBrowserLoaderData, roomBrowserUrl } from '../utils/search';
import { RoomBrowserFilters } from './RoomBrowserFilters';
import { RoomBrowserPagination } from './RoomBrowserPagination';
import { RoomBrowserResults } from './RoomBrowserResults';

type ExploreTab = 'discover' | 'favourites' | 'mine';

export function RoomBrowser({ result, search }: RoomBrowserLoaderData) {
  const navigate = useNavigate();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const resultsRef = useRef<HTMLElement>(null);
  const previousPage = useRef(search.from);
  const [exploreTab, setExploreTab] = useState<ExploreTab>('discover');
  const [mounted, setMounted] = useState(false);
  const libraryRooms = useRoomLibraryStore((state) => state.rooms);
  const pending =
    navigation.location?.pathname === '/rooms/explore' ||
    navigation.state === 'loading';

  useEffect(() => {
    setMounted(true);
  }, []);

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
  }, [search.from]);

  const publicRoomMap = useMemo(() => {
    const map = new Map(
      (result?.rooms ?? []).map((room) => [room.id, room] as const),
    );
    return map;
  }, [result?.rooms]);

  const scopedLibrary = useMemo(
    () =>
      mounted
        ? libraryRooms.filter((entry) => entry.roomType === search.roomType)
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

  const myRooms = useMemo(
    () =>
      scopedLibrary
        .filter((entry) => entry.admin)
        .map((entry) => publicRoomMap.get(entry.id) ?? entry),
    [publicRoomMap, scopedLibrary],
  );

  let summary = 'Rooms are temporarily unavailable.';

  if (result) {
    summary = `${result.total} ${result.total === 1 ? 'room' : 'rooms'}`;

    if (result.count > 0 && result.total > result.count) {
      summary = `${result.from + 1}–${result.to + 1} of ${summary}`;
    }
  }

  if (pending) summary = 'Loading rooms…';

  const tabs: { id: ExploreTab; label: string; count?: number }[] = [
    { id: 'discover', label: 'Discover' },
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

  const savedList = exploreTab === 'favourites' ? favouriteRooms : myRooms;

  return (
    <SitePage>
      <div className="pt-8 pb-12 sm:pt-10 sm:pb-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
          <div>
            <p className="text-theme-muted mb-2 text-xs font-medium tracking-wide uppercase">
              {search.roomType === 'WATCH' ? 'Watch library' : 'Music library'}
            </p>
            <h1 className="font-pixel text-theme text-3xl leading-tight tracking-normal normal-case sm:text-4xl">
              {exploreTab === 'discover' && 'Find a room.'}
              {exploreTab === 'favourites' && 'Favourite rooms.'}
              {exploreTab === 'mine' && 'My rooms.'}
            </h1>
            <p className="text-theme-muted mt-2 max-w-2xl text-sm leading-relaxed">
              {exploreTab === 'discover' &&
                (search.roomType === 'WATCH'
                  ? 'Join people watching now, or explore public watch rooms.'
                  : 'Join people listening now, or explore public music rooms.')}
              {exploreTab === 'favourites' &&
                'Rooms you have pinned on this browser for quick access.'}
              {exploreTab === 'mine' &&
                'Rooms where this browser has remembered administrator access.'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Room library section"
            className="border-theme bg-theme-surface inline-flex items-center gap-1 rounded-xl border p-1"
          >
            {tabs.map((tab) => {
              const active = exploreTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setExploreTab(tab.id)}
                  className={classNames(
                    'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary',
                    active
                      ? 'border-theme-strong bg-theme-elevated text-theme shadow-xs'
                      : 'border-transparent text-theme-muted hover:text-theme',
                  )}
                >
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span className="text-theme-subtle tabular-nums">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {exploreTab === 'discover' && (
          <>
            <RoomBrowserFilters search={search} pending={pending} />

            <section
              ref={resultsRef}
              tabIndex={-1}
              aria-label="Public room results"
              className="scroll-mt-6 pt-6 focus:outline-none"
            >
              <div className="text-theme-muted mb-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                <p role="status" aria-live="polite" aria-atomic="true">
                  {summary}
                </p>
                <p>
                  {search.roomType === 'WATCH'
                    ? 'Most watchers first'
                    : 'Most listeners first'}
                </p>
              </div>
              <div aria-busy={pending}>
                {result && result.count > 0 && (
                  <RoomBrowserResults rooms={result.rooms} onJoin={joinRoom} />
                )}

                {result && result.count === 0 && (
                  <div className="border-theme bg-theme-surface rounded-2xl border px-5 py-12 text-center sm:py-16">
                    <h2 className="font-pixel text-theme text-xl normal-case">
                      {search.q && `No rooms matching “${search.q}”.`}
                      {!search.q && search.live && 'No live rooms right now.'}
                      {!search.q && !search.live && 'No public rooms yet.'}
                    </h2>
                    <p className="text-theme-muted mt-3 text-sm">
                      {search.live &&
                        'Browse all public rooms, including those without listeners.'}
                      {!search.live &&
                        'Try another name, or start a room with your friends.'}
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
                      className="border-theme bg-theme-elevated text-theme hover:border-theme-strong focus-visible:ring-secondary mt-5 inline-flex h-10 items-center rounded-xl border px-4 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
                    >
                      {!search.q && !search.live
                        ? 'Start a room'
                        : 'Browse all public rooms'}
                    </Link>
                  </div>
                )}

                {!result && (
                  <div className="border-theme bg-theme-surface rounded-2xl border p-6 text-center">
                    <p className="text-theme-muted">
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
              </div>
            </section>
          </>
        )}

        {exploreTab !== 'discover' && (
          <section
            aria-label={
              exploreTab === 'favourites' ? 'Favourite rooms' : 'My rooms'
            }
          >
            {savedList.length > 0 && (
              <RoomBrowserResults rooms={savedList} onJoin={joinRoom} />
            )}
            {savedList.length === 0 && (
              <div className="border-theme bg-theme-surface rounded-2xl border px-6 py-12 text-center">
                <h2 className="font-pixel text-theme text-xl normal-case">
                  {exploreTab === 'favourites'
                    ? 'No favourite rooms yet.'
                    : 'No admin rooms yet.'}
                </h2>
                <p className="text-theme-muted mx-auto mt-2.5 max-w-md text-sm">
                  {exploreTab === 'favourites'
                    ? 'Click the heart icon on any room card or inside a room header to pin it here.'
                    : 'Create a new room or sign in as administrator from Room Settings to manage it here.'}
                </p>
                <div className="mt-5 flex justify-center gap-2">
                  {exploreTab === 'favourites' && (
                    <Button
                      variant="tertiary"
                      onClick={() => setExploreTab('discover')}
                    >
                      Browse public rooms
                    </Button>
                  )}
                  {exploreTab === 'mine' && (
                    <LinkButton
                      to={`/rooms/create${search.roomType === 'WATCH' ? '?type=watch' : ''}`}
                      variant="primary"
                    >
                      Create a room
                    </LinkButton>
                  )}
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </SitePage>
  );
}
