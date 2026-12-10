import {
  useURLLocation as useLocation,
  useNavigationType,
} from '@kasperrt/smolter/preact';
import { classNames } from '@vibes/shared';
import { type ReactNode, type RefObject, useState } from 'preact/compat';
import { SitePage } from '../../../components/layout/SitePage';
import { useExperience } from '../../../hooks/useExperience';
import type { HomeLoaderData } from '../loader';
import { LegalAcknowledgement } from './LegalAcknowledgement';
import { ProductIntroduction } from './ProductIntroduction';
import { ProviderAttribution } from './ProviderAttribution';
import { RoomDiscovery } from './RoomDiscovery';
import { WatchIntroduction } from './WatchIntroduction';

interface HomeLandingProps extends HomeLoaderData {
  children: ReactNode;
  heroRef: RefObject<HTMLDivElement | null>;
  onJoinRoom: (roomId: string) => void;
  onGeneratePlaylist: () => void;
}

export function HomeLanding({
  children,
  heroRef,
  data,
  onJoinRoom,
  onGeneratePlaylist,
}: HomeLandingProps) {
  const watch = useExperience() === 'WATCH';
  const location = useLocation();
  const navigationType = useNavigationType();
  const navigationState: unknown = location.state;
  // Music/Watch switches swap the words in place; other arrivals rise in.
  const switching =
    navigationType !== 'POP' &&
    typeof navigationState === 'object' &&
    navigationState !== null &&
    'experienceTransition' in navigationState &&
    navigationState.experienceTransition === true;
  // Decided once on mount so returning via history never replays the intro.
  const [introOnMount] = useState(!switching);
  const intro = (step: 0 | 1 | 2 | 3 | 4 | 5) =>
    classNames(introOnMount && 'intro-rise', introOnMount && introDelays[step]);
  const swapKey = watch ? 'watch' : 'music';

  return (
    <SitePage>
      <section
        ref={heroRef}
        aria-labelledby="home-heading"
        data-experience={watch ? 'watch' : 'music'}
        className="experience-hero mx-auto flex max-w-3xl flex-col items-center pt-10 pb-8 text-center sm:pt-16 sm:pb-12"
      >
        <p
          className={classNames(
            'border-theme bg-theme-surface text-theme-muted inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium',
            intro(0),
          )}
        >
          <span
            aria-hidden="true"
            className={classNames(
              'size-1.5 rounded-full transition-colors duration-500',
              watch ? 'bg-secondary' : 'bg-primary',
            )}
          />
          <span
            key={swapKey}
            className={classNames(switching && 'experience-swap')}
          >
            {watch ? 'Synced watch rooms' : 'Shared music rooms'}
          </span>
        </p>

        <h1
          id="home-heading"
          className={classNames(
            'font-pixel text-theme mt-5 text-4xl leading-[1.08] tracking-tight normal-case sm:text-5xl lg:text-[3.5rem]',
            intro(1),
          )}
        >
          <span
            data-sizer={watch ? 'Listen to music' : ''}
            className="grid before:invisible before:col-start-1 before:row-start-1 before:content-[attr(data-sizer)]"
          >
            <span
              key={swapKey}
              className={classNames(
                'col-start-1 row-start-1 self-end',
                switching && 'experience-swap',
              )}
            >
              {watch ? 'Watch YouTube' : 'Listen to music'}
            </span>
          </span>{' '}
          <span
            className={classNames(
              'block transition-colors duration-500',
              watch
                ? 'text-cyan-700 dark:text-secondary'
                : 'text-pink-700 dark:text-primary',
            )}
          >
            together.
          </span>
        </h1>

        <p
          className={classNames(
            'text-theme-muted mx-auto mt-4 max-w-xl text-base leading-relaxed sm:text-lg',
            intro(2),
          )}
        >
          <span
            data-sizer={watch ? musicDescription : ''}
            className="grid before:invisible before:col-start-1 before:row-start-1 before:content-[attr(data-sizer)]"
          >
            <span
              key={swapKey}
              className={classNames(
                'col-start-1 row-start-1',
                switching && 'experience-swap experience-swap-late',
              )}
            >
              {watch
                ? 'Watch videos in sync with friends. Share a free room, build a YouTube queue and chat together. No extension needed.'
                : musicDescription}
            </span>
          </span>
        </p>

        <div
          className={classNames(
            'relative z-20 mt-7 w-full max-w-xl text-left',
            intro(3),
          )}
        >
          {children}
        </div>

        <div
          className={classNames(
            'text-theme-muted mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs',
            intro(4),
          )}
        >
          <ProviderAttribution
            providers={watch ? ['youtube'] : (data.providers ?? [])}
          />
          <span
            aria-hidden="true"
            className="text-theme-subtle hidden sm:inline"
          >
            ·
          </span>
          <span>Always free · No account needed</span>
          <span
            aria-hidden="true"
            className="text-theme-subtle hidden md:inline"
          >
            ·
          </span>
          <LegalAcknowledgement />
        </div>
      </section>

      <div className={intro(5)}>
        <RoomDiscovery
          key={swapKey}
          initial={data.roomDiscovery}
          onJoinRoom={onJoinRoom}
        />
      </div>
      {!watch && (
        <ProductIntroduction onGeneratePlaylist={onGeneratePlaylist} />
      )}
      {watch && <WatchIntroduction />}
      <p lang="ja" className="jp-art text-theme-muted mt-8 text-center text-xs">
        {watch ? '同じ瞬間を、一緒に。' : '音楽は共有するもの'}
      </p>
    </SitePage>
  );
}

const musicDescription =
  'A free shared music queue. Bring your friends, add your favourites, and find something new together.';

const introDelays = [
  'intro-delay-0',
  'intro-delay-1',
  'intro-delay-2',
  'intro-delay-3',
  'intro-delay-4',
  'intro-delay-5',
] as const;
