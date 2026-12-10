import desktopLibraryPng from '../../../assets/product/desktop-library.png?url';
import desktopLibrary from '../../../assets/product/desktop-library.webp?url';
import desktopLibrarySmall from '../../../assets/product/desktop-library-small.webp?url';
import desktopRoomPng from '../../../assets/product/desktop-room.png?url';
import desktopRoom from '../../../assets/product/desktop-room.webp?url';
import desktopRoomSmall from '../../../assets/product/desktop-room-small.webp?url';

const desktopScreens = [
  {
    title: 'Room player & shared queue',
    caption:
      'Keep your favourite rooms in the sidebar, browse the live queue, and control playback from one window.',
    windowTitle: 'Zoff — electro',
    source: desktopRoom,
    smallSource: desktopRoomSmall,
    fallback: desktopRoomPng,
    alt: 'Zoff Desktop app playing a shared music room with sidebar navigation, video player, transport bar, and Up Next queue',
  },
  {
    title: 'Discover & live rooms',
    caption:
      'See what public rooms are playing right now, filter by Music or Watch, and preview rooms without joining.',
    windowTitle: 'Zoff — Discover',
    source: desktopLibrary,
    smallSource: desktopLibrarySmall,
    fallback: desktopLibraryPng,
    alt: 'Zoff Desktop app Discover library showing live rooms with cover art and public room listings',
  },
];

// Two real Zoff Desktop windows, sized to fit cleanly above the download cards.
export function DesktopScreenshots() {
  return (
    <figure className="mt-10 grid gap-6 lg:grid-cols-2">
      {desktopScreens.map((screen) => (
        <div key={screen.title} className="min-w-0">
          <div className="border-theme overflow-hidden rounded-2xl border bg-[#120b1e] shadow-xl">
            <div
              aria-hidden="true"
              className="flex h-7 items-center gap-1.5 border-b border-white/10 bg-[#1a102a] px-3"
            >
              <span className="size-2.5 rounded-full bg-[#ff5f57]/85" />
              <span className="size-2.5 rounded-full bg-[#febc2e]/85" />
              <span className="size-2.5 rounded-full bg-[#28c840]/85" />
              <span className="ml-2 truncate text-[11px] text-white/55">
                {screen.windowTitle}
              </span>
            </div>
            <picture>
              <source
                type="image/webp"
                sizes="(min-width: 1024px) 540px, 100vw"
                srcSet={`${screen.smallSource} 760w, ${screen.source} 1280w`}
              />
              <img
                src={screen.fallback}
                width={1280}
                height={800}
                loading="lazy"
                decoding="async"
                alt={screen.alt}
                className="block h-auto w-full"
              />
            </picture>
          </div>
          <div className="mt-3 px-1">
            <p className="font-pixel text-sm normal-case">{screen.title}</p>
            <p className="text-theme-muted mt-1 text-sm leading-relaxed">
              {screen.caption}
            </p>
          </div>
        </div>
      ))}
      <figcaption className="sr-only">
        Screenshots of the Zoff Desktop app showing an active room and the
        Discover library.
      </figcaption>
    </figure>
  );
}
