import tvRoomPng from '../../../assets/product/tv-room.png?url';
import tvRoom from '../../../assets/product/tv-room.webp?url';
import tvRoomSmall from '../../../assets/product/tv-room-small.webp?url';

const tvHighlights = [
  {
    title: 'Android TV & Google TV',
    body: 'Native 10-foot interface designed for D-pad navigation, living-room readability, and continuous playback.',
  },
  {
    title: 'Samsung Tizen TV',
    body: 'Dedicated big-screen app for Samsung Smart TVs with instant room joining and synced playback.',
  },
  {
    title: 'Chromecast & scan-to-join',
    body: 'Cast straight from your phone or browser, and let guests scan the on-screen QR code to add songs.',
  },
];

export function TvShowcase() {
  return (
    <section
      id="tv-and-cast"
      aria-labelledby="tv-and-cast-heading"
      className="border-theme scroll-mt-16 border-t py-14 sm:py-18"
    >
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 lg:col-span-5">
          <p className="font-pixel text-2xs tracking-label dark:text-secondary mb-2.5 text-cyan-800">
            LIVING ROOM &amp; CAST
          </p>
          <h2
            id="tv-and-cast-heading"
            className="font-pixel text-3xl leading-tight tracking-tight normal-case sm:text-4xl"
          >
            Put the queue on the big screen.
          </h2>
          <p className="text-theme-muted mt-4 leading-relaxed sm:text-lg">
            Let the TV play the music videos while everyone in the room queues
            songs and votes from their phones.
          </p>

          <ul className="mt-6 space-y-3">
            {tvHighlights.map((item) => (
              <li
                key={item.title}
                className="border-theme bg-theme-surface rounded-2xl border p-4"
              >
                <h3 className="text-theme font-sans text-sm font-medium tracking-normal normal-case">
                  {item.title}
                </h3>
                <p className="text-theme-muted mt-1 text-xs leading-relaxed">
                  {item.body}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <figure className="min-w-0 lg:col-span-7">
          <div className="border-theme overflow-hidden rounded-2xl border-2 bg-[#0b0714] p-2 shadow-2xl sm:rounded-3xl sm:p-2.5">
            <div className="overflow-hidden rounded-xl sm:rounded-2xl">
              <picture>
                <source
                  type="image/webp"
                  sizes="(min-width: 1024px) 660px, 100vw"
                  srcSet={`${tvRoomSmall} 760w, ${tvRoom} 1280w`}
                />
                <img
                  src={tvRoomPng}
                  width={1280}
                  height={720}
                  loading="lazy"
                  decoding="async"
                  alt="Zoff TV app showing an active shared music room on a widescreen television with Up Next queue and scan-to-join QR code"
                  className="block h-auto w-full"
                />
              </picture>
            </div>
          </div>
          <div
            aria-hidden="true"
            className="mx-auto mt-1.5 h-1.5 w-28 rounded-full bg-white/15 dark:bg-white/10"
          />
          <figcaption className="text-theme-muted mt-3 text-center text-xs">
            Zoff TV on Android TV, Google TV, and Samsung Tizen — with live
            queue and instant phone join.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
