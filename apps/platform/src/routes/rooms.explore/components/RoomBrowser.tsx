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
import {
  type LibraryTab,
  LibraryTabs,
} from '../../../components/rooms/LibraryTabs';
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
  const [query, setQuery] = useState(search.q);
  const [mounted, setMounted] = useState(false);
  const libraryRooms = useRoomLibraryStore((state) => state.rooms);
  const pending =
    navigation.location?.pathname === '/rooms/explore' ||
    navigation.state === 'loading';

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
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

  const isDiscover = exploreTab === 'discover';
  const savedQuery = query.trim().toLowerCase();
  const savedList = (
    exploreTab === 'favourites' ? favouriteRooms : myRooms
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
            {exploreTab === 'discover' && 'Explore public rooms'}
            {exploreTab === 'favourites' && 'Favourite rooms'}
            {exploreTab === 'mine' && 'My rooms'}
          </h1>
          <p
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="text-theme-subtle min-h-4 text-xs tabular-nums"
          >
            {summary}
          </p>
        </div>
        <p className="text-theme-muted mt-1.5 max-w-2xl text-sm leading-relaxed text-pretty">
          {exploreTab === 'discover' &&
            'Rooms listening and watching together, most people first.'}
          {exploreTab === 'favourites' &&
            'Rooms you keep close, saved in this browser.'}
          {exploreTab === 'mine' &&
            'Rooms where this browser has admin access.'}
        </p>

        <div className="border-theme mt-5 border-b">
          <LibraryTabs
            label="Room library section"
            tabs={tabs}
            selected={exploreTab}
            onSelect={setExploreTab}
          />
        </div>

        <div className="mt-4">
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
            aria-busy={pending}
            className={classNames(
              'scroll-mt-6 pt-3 transition-opacity duration-150 focus:outline-none',
              pending && 'opacity-60',
            )}
          >
            {result && result.count > 0 && (
              <RoomBrowserResults rooms={result.rooms} onJoin={joinRoom} />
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

            {!result && (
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
          <section
            aria-label={
              exploreTab === 'favourites' ? 'Favourite rooms' : 'My rooms'
            }
            className="pt-3"
          >
            {savedList.length > 0 && (
              <RoomBrowserResults rooms={savedList} onJoin={joinRoom} />
            )}
            {savedList.length === 0 && (
              <div className="px-5 py-14 text-center sm:py-20">
                <h2 className="font-pixel text-theme text-lg text-balance normal-case">
                  {savedQuery && 'No matching rooms'}
                  {!savedQuery &&
                    (exploreTab === 'favourites'
                      ? 'No favourite rooms yet'
                      : 'No admin rooms yet')}
                </h2>
                <p className="text-theme-muted mx-auto mt-2 max-w-sm text-sm text-pretty">
                  {savedQuery && 'Try another name or room type.'}
                  {!savedQuery &&
                    (exploreTab === 'favourites'
                      ? 'Use the heart on any room to keep it here.'
                      : 'Create a room, or sign in as admin from Room Settings.')}
                </p>
                {!savedQuery && exploreTab === 'favourites' && (
                  <button
                    type="button"
                    onClick={() => setExploreTab('discover')}
                    className="font-pixel focus-visible:ring-secondary dark:text-secondary mt-4 inline-flex cursor-pointer items-center gap-1 rounded text-xs text-cyan-800 focus-visible:ring-2 focus-visible:outline-none"
                  >
                    Discover rooms <span aria-hidden="true">→</span>
                  </button>
                )}
                {!savedQuery && exploreTab === 'mine' && (
                  <LinkButton
                    to={`/rooms/create${search.roomType === 'WATCH' ? '?type=watch' : ''}`}
                    variant="primary"
                    className="mt-4"
                  >
                    Create a room
                  </LinkButton>
                )}
              </div>
            )}
          </section>
        )}
      </div>
    </SitePage>
  );
}
