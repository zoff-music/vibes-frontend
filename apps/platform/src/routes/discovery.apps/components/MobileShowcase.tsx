import { ArrowRightIcon, LinkButton } from '@vibes/ui/web';
import mobilePlayerPng from '../../../assets/product/mobile-player.png?url';
import mobilePlayer from '../../../assets/product/mobile-player.webp?url';
import mobilePlayerSmall from '../../../assets/product/mobile-player-small.webp?url';
import mobileRemotePng from '../../../assets/product/mobile-remote.png?url';
import mobileRemote from '../../../assets/product/mobile-remote.webp?url';
import mobileRemoteSmall from '../../../assets/product/mobile-remote-small.webp?url';
import mobileRoomsPng from '../../../assets/product/mobile-rooms.png?url';
import mobileRooms from '../../../assets/product/mobile-rooms.webp?url';
import mobileRoomsSmall from '../../../assets/product/mobile-rooms-small.webp?url';
import mobileSearchPng from '../../../assets/product/mobile-search.png?url';
import mobileSearch from '../../../assets/product/mobile-search.webp?url';
import mobileSearchSmall from '../../../assets/product/mobile-search-small.webp?url';
import { appStoreUrl, playStoreUrl } from '../../../seo/metadata';
import type { System } from '../utils/downloads';
import { SystemIcon } from './SystemIcon';

interface MobileShowcaseProps {
  system: System;
}

const mobileScreens = [
  {
    title: 'Discover live rooms',
    caption: 'See what is playing now with inline artwork and listener counts.',
    source: mobileRooms,
    smallSource: mobileRoomsSmall,
    fallback: mobileRoomsPng,
    width: 520,
    height: 1130,
    alt: 'Zoff mobile Discover screen showing live public rooms with now-playing track artwork',
  },
  {
    title: 'Now playing & queue',
    caption:
      'Vote tracks up, browse chat and people, and match the theme to cover art.',
    source: mobilePlayer,
    smallSource: mobilePlayerSmall,
    fallback: mobilePlayerPng,
    width: 520,
    height: 1130,
    alt: 'Zoff mobile room view showing the video player, segmented Up Next, Chat, and People tabs, and queued songs',
  },
  {
    title: 'Fast track search',
    caption:
      'Search YouTube or SoundCloud in one clean sheet and queue in a tap.',
    source: mobileSearch,
    smallSource: mobileSearchSmall,
    fallback: mobileSearchPng,
    width: 484,
    height: 1052,
    alt: 'Zoff mobile Add Song search sheet with YouTube and SoundCloud results',
  },
  {
    title: 'Sofa remote control',
    caption:
      'Pair with a TV or desktop player to pause, skip, or seek without extra audio.',
    source: mobileRemote,
    smallSource: mobileRemoteSmall,
    fallback: mobileRemotePng,
    width: 484,
    height: 1052,
    alt: 'Zoff mobile Remote screen controlling a paired room player',
  },
];

export function MobileShowcase({ system }: MobileShowcaseProps) {
  return (
    <section
      id="mobile-apps"
      aria-labelledby="mobile-apps-heading"
      className="border-theme scroll-mt-16 border-t py-14 sm:py-18"
    >
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div className="max-w-2xl min-w-0">
          <p className="font-pixel text-2xs tracking-label dark:text-primary mb-2.5 text-pink-700">
            IPHONE, IPAD &amp; ANDROID
          </p>
          <h2
            id="mobile-apps-heading"
            className="font-pixel text-3xl leading-tight tracking-tight normal-case sm:text-4xl"
          >
            The room in your pocket.
          </h2>
          <p className="text-theme-muted mt-4 leading-relaxed sm:text-lg">
            Adaptive layouts for iPhone, iPad, and Android phones and tablets.
            Join any room, cast to a TV, or switch into remote mode from the
            couch.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <LinkButton
            to={appStoreUrl}
            variant={system === 'ios' ? 'primary' : 'tertiary'}
            className="min-h-11 gap-2.5 rounded-xl px-4"
          >
            <SystemIcon system="ios" className="size-4 shrink-0" />
            <span>App Store</span>
            <ArrowRightIcon aria-hidden="true" className="size-4 shrink-0" />
          </LinkButton>
          <LinkButton
            to={playStoreUrl}
            variant={system === 'android' ? 'primary' : 'tertiary'}
            className="min-h-11 gap-2.5 rounded-xl px-4"
          >
            <SystemIcon system="android" className="size-4 shrink-0" />
            <span>Google Play</span>
            <ArrowRightIcon aria-hidden="true" className="size-4 shrink-0" />
          </LinkButton>
        </div>
      </div>

      <figure className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {mobileScreens.map((screen) => (
          <div
            key={screen.title}
            className="border-theme bg-theme-surface flex flex-col rounded-2xl border p-4"
          >
            <div className="border-theme mx-auto w-full max-w-52 overflow-hidden rounded-[1.75rem] border bg-[#0e0818] p-1.5 shadow-lg">
              <picture>
                <source
                  type="image/webp"
                  sizes="(min-width: 1024px) 220px, (min-width: 640px) 42vw, 70vw"
                  srcSet={`${screen.smallSource} 360w, ${screen.source} ${screen.width}w`}
                />
                <img
                  src={screen.fallback}
                  width={screen.width}
                  height={screen.height}
                  loading="lazy"
                  decoding="async"
                  alt={screen.alt}
                  className="block h-auto w-full rounded-[1.35rem]"
                />
              </picture>
            </div>
            <div className="mt-4">
              <h3 className="font-pixel text-sm normal-case">{screen.title}</h3>
              <p className="text-theme-muted mt-1.5 text-xs leading-relaxed">
                {screen.caption}
              </p>
            </div>
          </div>
        ))}
        <figcaption className="sr-only">
          Four screens from the Zoff iOS and Android apps: Discover live rooms,
          Now playing and queue, track search, and remote control.
        </figcaption>
      </figure>
    </section>
  );
}
