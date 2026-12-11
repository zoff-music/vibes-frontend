import { getRoomLabels } from '@vibes/ui/shared';
import { VinylRecord } from '@vibes/ui/web';
import { useCast } from './CastProvider';

export function IdleView() {
  const { statusText, roomInfo } = useCast();
  const labels = getRoomLabels(roomInfo?.roomType ?? 'MUSIC');

  return (
    <main className="cast-short:gap-3 relative flex w-full max-w-5xl flex-col items-center gap-6 px-6 text-center">
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute -inset-16 rounded-full bg-linear-to-r from-pink-500/25 to-cyan-400/20 blur-3xl"
        />
        <VinylRecord
          artworkUrl={castLogoUrl}
          className="cast-short:size-24 size-44 sm:size-56 2xl:size-72"
        />
      </div>
      <div className="relative w-full">
        <p className="font-pixel text-text dark:text-dark-text text-2xl tracking-tight normal-case sm:text-3xl 2xl:text-4xl">
          Zoff
        </p>
        <h1
          aria-live="polite"
          className="cast-short:text-2xl text-text dark:text-dark-text mt-3 line-clamp-2 font-sans text-3xl leading-tight font-bold tracking-normal wrap-anywhere normal-case sm:text-5xl 2xl:text-6xl"
        >
          {roomInfo?.name ?? statusText}
        </h1>
        <p className="text-text-muted dark:text-dark-text-muted mt-3 text-base sm:text-xl 2xl:text-2xl">
          {roomInfo
            ? `Add a ${labels.item} from your phone to start ${labels.activity}.`
            : 'Open a room in Zoff and choose this TV from the Cast menu.'}
        </p>
      </div>
      {roomInfo && (
        <div className="text-text-muted dark:text-dark-text-muted flex items-center justify-center gap-2 text-lg tabular-nums">
          <span
            aria-hidden="true"
            className="bg-secondary size-2 rounded-full"
          />
          {roomInfo.participantCount}{' '}
          {roomInfo.participantCount === 1
            ? labels.participant
            : labels.participants}
        </div>
      )}
    </main>
  );
}

const castLogoUrl = `${import.meta.env.BASE_URL}logo.png?v=7b2e5f3343`;
