import type { ReactNode } from 'preact/compat';
import { LinkButton } from './LinkButton';
import { VinylRecord } from './VinylRecord';

interface NotFoundViewProps {
  title?: ReactNode;
  description?: string;
  children?: ReactNode;
}

export function NotFoundView({
  title = (
    <>
      Lost the page.
      <br />
      Found the beat.
    </>
  ),
  description = 'There’s nothing at this address. Head back to the music and pick up where you left off.',
  children,
}: NotFoundViewProps) {
  return (
    <main className="relative z-10 mx-auto w-full max-w-5xl px-5 py-10 sm:px-6 sm:py-16">
      <section className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="text-center lg:text-left">
          <div
            aria-hidden="true"
            className="mb-6 flex items-center justify-center gap-2 lg:justify-start"
          >
            <span className="font-pixel text-theme text-9xl leading-none">
              4
            </span>
            <VinylRecord playing className="w-28 sm:w-36" />
            <span className="font-pixel text-theme text-9xl leading-none">
              4
            </span>
          </div>
          <p className="font-pixel text-secondary tracking-label text-xs">
            PAGE NOT FOUND
          </p>
          <h1 className="font-pixel text-theme mt-4 text-3xl normal-case sm:text-4xl">
            {title}
          </h1>
          <p className="text-theme-muted mx-auto mt-4 max-w-sm leading-relaxed lg:mx-0">
            {description}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3 lg:justify-start">
            <LinkButton to="/rooms/explore" variant="primary">
              Find a room
            </LinkButton>
            <LinkButton to="/" variant="tertiary">
              Back home
            </LinkButton>
          </div>
        </div>
        {children}
      </section>
    </main>
  );
}
