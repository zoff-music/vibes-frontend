import { classNames } from '@vibes/shared';
import type { ReactNode, RefObject } from 'preact/compat';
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

  return (
    <SitePage>
      <section
        ref={heroRef}
        aria-labelledby="home-heading"
        data-experience={watch ? 'watch' : 'music'}
        className="experience-hero mx-auto flex max-w-3xl flex-col items-center pt-10 pb-8 text-center sm:pt-16 sm:pb-12"
      >
        <p className="border-theme bg-theme-surface text-theme-muted inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium">
          <span
            aria-hidden="true"
            className={classNames(
              'size-1.5 rounded-full',
              watch ? 'bg-secondary' : 'bg-primary',
            )}
          />
          {watch ? 'Synced watch rooms' : 'Shared music rooms'}
        </p>

        <h1
          id="home-heading"
          className="font-pixel text-theme mt-5 text-4xl leading-[1.08] tracking-tight normal-case sm:text-5xl lg:text-[3.5rem]"
        >
          <span
            data-sizer={watch ? 'Listen to music' : ''}
            className="grid before:invisible before:col-start-1 before:row-start-1 before:content-[attr(data-sizer)]"
          >
            <span className="col-start-1 row-start-1 self-end">
              {watch ? 'Watch YouTube' : 'Listen to music'}
            </span>
          </span>{' '}
          <span
            className={classNames(
              'block',
              watch
                ? 'text-cyan-700 dark:text-secondary'
                : 'text-pink-700 dark:text-primary',
            )}
          >
            together.
          </span>
        </h1>

        <p className="text-theme-muted mx-auto mt-4 max-w-xl text-base leading-relaxed sm:text-lg">
          <span
            data-sizer={watch ? musicDescription : ''}
            className="grid before:invisible before:col-start-1 before:row-start-1 before:content-[attr(data-sizer)]"
          >
            <span className="col-start-1 row-start-1">
              {watch
                ? 'Watch videos in sync with friends. Share a free room, build a YouTube queue and chat together. No extension needed.'
                : musicDescription}
            </span>
          </span>
        </p>

        <div className="mt-7 w-full max-w-xl text-left">{children}</div>

        <div className="text-theme-muted mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs">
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

      <RoomDiscovery
        key={watch ? 'watch' : 'music'}
        initial={data.roomDiscovery}
        onJoinRoom={onJoinRoom}
      />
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
