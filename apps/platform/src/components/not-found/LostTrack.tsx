import { PlayIcon, VinylRecord } from '@vibes/ui/web';
import { useEffect, useRef, useState } from 'preact/compat';

const lostTrackUrl =
  'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&playsinline=1&rel=0';

export function LostTrack() {
  const [playing, setPlaying] = useState(false);
  const playerRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (playing) playerRef.current?.focus();
  }, [playing]);

  return (
    <section
      aria-labelledby="lost-track-title"
      className="border-theme bg-theme-surface shadow-panel mx-auto w-full max-w-md overflow-hidden rounded-3xl border"
    >
      <div className="relative aspect-video w-full bg-[#100b18]">
        {playing && (
          <iframe
            ref={playerRef}
            src={lostTrackUrl}
            title="Rick Astley, Never Gonna Give You Up, on YouTube"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 size-full"
          />
        )}
        {!playing && (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="group focus-visible:outline-secondary absolute inset-0 flex cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:-outline-offset-4"
          >
            <VinylRecord playing className="w-36 opacity-80 sm:w-40" />
            <span className="bg-primary text-on-primary shadow-primary-soft absolute flex size-16 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-110 motion-reduce:transition-none">
              <PlayIcon className="ml-1 size-7" />
            </span>
            <span className="sr-only">Play the lost track</span>
          </button>
        )}
      </div>
      <div className="p-5 sm:p-6">
        <p className="font-pixel text-secondary tracking-label text-xs">
          NOW PLAYING IN ROOM 404
        </p>
        <h2
          id="lost-track-title"
          className="font-pixel text-theme mt-2 text-lg normal-case"
        >
          {playing ? 'Never Gonna Give You Up' : 'The lost track'}
        </h2>
        <p className="text-theme-muted mt-1 text-sm">
          {playing
            ? 'Rick Astley. You just got rickrolled.'
            : 'We couldn’t find your page, but we found this. Press play.'}
        </p>
      </div>
    </section>
  );
}
