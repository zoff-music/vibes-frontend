import {
  Await,
  useURLLocation as useLocation,
  useNavigationType,
} from '@kasperrt/smolter/preact';
import { usePageVisibility } from '@vibes/shared';
import {
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'preact/compat';
import { SitePage } from '../../../components/layout/SitePage';
import { useExperience } from '../../../hooks/useExperience';
import { isDesktopShell } from '../../../root/clientRootData';
import type { HomeLoaderData } from '../loader';
import { HeroHeadline } from './HeroHeadline';
import { LegalAcknowledgement } from './LegalAcknowledgement';
import { NightTrain } from './NightTrain';
import { ProductIntroduction } from './ProductIntroduction';
import { ProviderAttribution } from './ProviderAttribution';
import { RoomDiscovery, RoomDiscoverySkeleton } from './RoomDiscovery';
import { WatchIntroduction } from './WatchIntroduction';

interface HomeLandingProps extends HomeLoaderData {
  children: ReactNode;
  heroRef: RefObject<HTMLDivElement | null>;
  heroVisible: boolean;
  powered: boolean;
  departures: number;
  onJoinRoom: (roomId: string) => void;
  onGeneratePlaylist: () => void;
}

export function HomeLanding({
  children,
  heroRef,
  heroVisible,
  powered,
  departures,
  data,
  onJoinRoom,
  onGeneratePlaylist,
}: HomeLandingProps) {
  const watch = useExperience() === 'WATCH';
  const location = useLocation();
  const navigationType = useNavigationType();
  const navigationState: unknown = location.state;
  const switching =
    navigationType !== 'POP' &&
    typeof navigationState === 'object' &&
    navigationState !== null &&
    'experienceTransition' in navigationState &&
    navigationState.experienceTransition === true;
  const swapKey = watch ? 'watch' : 'music';
  const sheet = useRef<HTMLDivElement>(null);
  const pageVisible = usePageVisibility();
  // Start with the server's state and let CSS suppress motion from first
  // paint. Keep controls and timers in sync with OS changes after hydration.
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(preference.matches);
    sync();
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  }, []);
  const running = heroVisible && pageVisible && !reduced;

  return (
    <SitePage landing>
      {/* The non-sticky box tracks how much of the sticky scene is uncovered. */}
      <div
        ref={heroRef}
        aria-hidden="true"
        className="pointer-events-none col-start-1 row-start-1"
      />
      <section
        aria-labelledby="home-heading"
        data-experience={swapKey}
        data-covered={!heroVisible}
        onFocusIn={({ target }) => {
          // The sticky hero can still be in the viewport underneath the
          // sheet. Reveal keyboard focus when tabbing back from the list.
          if (
            !(target instanceof HTMLElement) ||
            !target.matches(':focus-visible')
          )
            return;
          const rooms = sheet.current;
          if (
            rooms &&
            rooms.getBoundingClientRect().top <
              target.getBoundingClientRect().bottom
          ) {
            window.scrollTo({ top: 0, behavior: 'instant' });
          }
        }}
        className="night-hero sticky top-0 isolate col-start-1 row-start-1"
      >
        {!isDesktopShell() && (
          <NightTrain
            powered={powered}
            departures={departures}
            running={running}
          />
        )}
        <div className="pointer-events-none relative mx-auto max-w-7xl px-3 pt-[calc(3.5rem+6vw)] pb-[68.5vw] sm:px-5 sm:pt-[clamp(5.5rem,9.6vw,9rem)] sm:pb-16">
          <HeroHeadline
            key={swapKey}
            watch={watch}
            switching={switching}
            paused={!running || powered}
          />
          <p className="mt-3 text-[clamp(0.875rem,4vw,1rem)] leading-snug text-[#42264e] sm:text-[clamp(1rem,1.65vw,1.3125rem)] dark:text-[#f4eaff]">
            Always free · No account needed
          </p>
          <div className="pointer-events-auto relative z-20 mt-4 sm:mt-5 sm:w-[clamp(22rem,48vw,36rem)] lg:w-[min(44vw,36rem)]">
            {children}
          </div>
          <div className="mt-1.5 h-11">
            <Await resolve={data.providers} fallback={null}>
              {(providers) => (
                <ProviderAttribution
                  providers={watch ? ['youtube'] : (providers ?? [])}
                />
              )}
            </Await>
          </div>
          <div className="mt-1 [&_a]:pointer-events-auto">
            <LegalAcknowledgement />
          </div>
        </div>
      </section>
      <div
        ref={sheet}
        className="night-sheet bg-theme relative z-10 col-start-1 [--sheet-radius:6vw] sm:[--sheet-radius:min(3.5vw,3rem)]"
      >
        <div className="mx-auto max-w-7xl px-3 sm:px-5">
          <button
            type="button"
            className="group focus-visible:ring-secondary mx-auto grid h-7 w-24 cursor-pointer place-items-center rounded-full focus-visible:ring-2 focus-visible:outline-none sm:h-9"
            onClick={() => {
              const rooms = sheet.current;
              if (!rooms) return;
              const behavior = reduced ? 'instant' : 'smooth';
              if (rooms.getBoundingClientRect().top <= 64) {
                window.scrollTo({ top: 0, behavior });
              } else {
                rooms.scrollIntoView({ behavior, block: 'start' });
              }
            }}
            aria-label="Scroll between the skyline and rooms"
          >
            <span className="h-1 w-10 rounded-full bg-[var(--theme-text-muted)] opacity-80 transition-opacity group-hover:opacity-100 sm:w-14" />
          </button>
          <Await
            resolve={data.roomDiscovery}
            fallback={<RoomDiscoverySkeleton />}
          >
            {(rooms) => (
              <RoomDiscovery
                key={swapKey}
                initial={rooms}
                onJoinRoom={onJoinRoom}
              />
            )}
          </Await>
          {!watch && (
            <ProductIntroduction onGeneratePlaylist={onGeneratePlaylist} />
          )}
          {watch && <WatchIntroduction />}
          <p
            lang="ja"
            className="jp-art text-theme-muted mt-8 text-center text-xs"
          >
            {watch ? '同じ瞬間を、一緒に。' : '音楽は共有するもの'}
          </p>
        </div>
      </div>
    </SitePage>
  );
}
