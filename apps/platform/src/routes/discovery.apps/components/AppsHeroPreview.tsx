import desktopRoomPng from '../../../assets/product/desktop-room.png?url';
import desktopRoom from '../../../assets/product/desktop-room.webp?url';
import desktopRoomSmall from '../../../assets/product/desktop-room-small.webp?url';
import mobilePlayerPng from '../../../assets/product/mobile-player.png?url';
import mobilePlayer from '../../../assets/product/mobile-player.webp?url';
import mobilePlayerSmall from '../../../assets/product/mobile-player-small.webp?url';

// Layered Desktop window + Mobile 0.9 phone frame showing one synced room across screens.
export function AppsHeroPreview() {
  return (
    <figure className="relative mx-auto w-full max-w-2xl pb-6 sm:pr-6 sm:pb-10">
      <div className="border-theme overflow-hidden rounded-2xl border bg-[#120b1e] shadow-2xl">
        <div
          aria-hidden="true"
          className="flex h-7 items-center gap-1.5 border-b border-white/10 bg-[#1a102a] px-3"
        >
          <span className="size-2.5 rounded-full bg-[#ff5f57]/85" />
          <span className="size-2.5 rounded-full bg-[#febc2e]/85" />
          <span className="size-2.5 rounded-full bg-[#28c840]/85" />
          <span className="ml-2 truncate text-[11px] text-white/55">
            Zoff — electro
          </span>
        </div>
        <picture>
          <source
            type="image/webp"
            sizes="(min-width: 1024px) 620px, 100vw"
            srcSet={`${desktopRoomSmall} 760w, ${desktopRoom} 1280w`}
          />
          <img
            src={desktopRoomPng}
            width={1280}
            height={800}
            fetchPriority="high"
            decoding="async"
            alt="Zoff Desktop playing a shared music room with sidebar navigation, video player, transport dock, and Up Next queue"
            className="block h-auto w-full"
          />
        </picture>
      </div>

      <div className="border-theme absolute right-1 bottom-0 z-10 w-[30%] max-w-44 min-w-28 overflow-hidden rounded-[1.5rem] border bg-[#0e0818] p-1 shadow-2xl ring-1 ring-white/10 sm:right-0 sm:rounded-[1.75rem] sm:p-1.5">
        <picture>
          <source
            type="image/webp"
            sizes="(min-width: 640px) 176px, 30vw"
            srcSet={`${mobilePlayerSmall} 360w, ${mobilePlayer} 520w`}
          />
          <img
            src={mobilePlayerPng}
            width={520}
            height={1130}
            fetchPriority="high"
            decoding="async"
            alt="Zoff on iPhone synced to the same live room with player, Up Next queue, and adaptive theme"
            className="block h-auto w-full rounded-[1.2rem] sm:rounded-[1.35rem]"
          />
        </picture>
      </div>

      <figcaption className="sr-only">
        Zoff Desktop and Zoff for iPhone joined to the same shared music room in
        real time.
      </figcaption>
    </figure>
  );
}
