import { useRootData } from '@kasperrt/smolter/preact';
import { useThemeStore } from '@vibes/shared/themeStore';
import { memo, useEffect, useRef } from 'preact/compat';
import { landscape, portrait } from '../../../constants/skyline';
import type { RootLoaderData } from '../../../root/loader';
import { useTrainSpeed } from '../hooks/useTrainSpeed';

interface NightTrainProps {
  powered: boolean;
  departures: number;
  running: boolean;
}

export const NightTrain = memo(function NightTrain({
  powered,
  departures,
  running,
}: NightTrainProps) {
  const panorama = useParallax(running);
  const train = useTrainSpeed(powered, departures, running);
  return (
    <div
      className="night-city absolute inset-0 overflow-clip"
      data-powered={powered}
      data-running={running}
    >
      <div
        ref={panorama}
        aria-hidden="true"
        className="night-panorama absolute inset-x-0 bottom-0 mx-auto aspect-[2/3] w-full max-w-[100rem] [image-rendering:pixelated] sm:aspect-[620/251]"
      >
        <Skyline />
        <div className="night-lights absolute top-[20%] right-[7%] h-[28%] w-[23%] sm:right-1/2 sm:w-[15%]" />
        <div className="night-rail absolute overflow-hidden">
          <div ref={train} className="night-cars absolute bottom-0 left-0" />
          <div className="night-sparks absolute inset-0">
            {powered && departures > 0 && (
              <div key={departures} className="night-pulse absolute inset-0" />
            )}
          </div>
        </div>
        <div className="night-shade absolute inset-0" />
      </div>
      <button
        type="button"
        aria-label="Launch fireworks over the skyline"
        disabled={!running}
        className="focus-visible:ring-secondary absolute inset-0 cursor-default focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset motion-reduce:hidden"
        onClick={launchFireworks}
      />
    </div>
  );
});

// Move only the scenery. Batch pointer samples into one compositor update
// per frame, without reading layout or rerendering the form.
function useParallax(running: boolean) {
  const panorama = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const art = panorama.current;
    if (!running || !art || !window.matchMedia('(any-pointer: fine)').matches)
      return;

    let frame = 0;
    let x = 0;
    let y = 0;
    const paint = () => {
      frame = 0;
      art.style.setProperty('--pointer-x', `${x}px`);
      art.style.setProperty('--pointer-y', `${y}px`);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const center = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      art.style.removeProperty('--pointer-x');
      art.style.removeProperty('--pointer-y');
    };
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', center);
    window.addEventListener('blur', center);
    return () => {
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', center);
      window.removeEventListener('blur', center);
      center();
    };
  }, [running]);
  return panorama;
}

// Let the preload scanner request exactly one responsive image before
// hydration, even when the system colour scheme is unknown to the server.
function Skyline() {
  const root = useRootData() as RootLoaderData | undefined;
  const preference = useThemeStore((state) => state.themeId);
  const theme =
    typeof document === 'undefined' ? (root?.theme ?? 'auto') : preference;
  const scheme = theme === 'dark' ? 'dark' : 'light';

  return (
    <picture>
      {theme === 'auto' && (
        <>
          <source
            media={`${landscape.media} and (prefers-color-scheme: dark)`}
            srcSet={landscape.dark}
          />
          <source media="(prefers-color-scheme: dark)" srcSet={portrait.dark} />
        </>
      )}
      <source media={landscape.media} srcSet={landscape[scheme]} />
      <img
        alt=""
        width={320}
        height={480}
        fetchPriority="high"
        src={portrait[scheme]}
        className="absolute inset-0 size-full object-cover object-bottom"
      />
    </picture>
  );
}

function launchFireworks(
  event: MouseEvent & { currentTarget: HTMLButtonElement },
) {
  const sky = event.currentTarget;
  const bounds = sky.getBoundingClientRect();
  // The outermost sparks extend 49px either side of the burst.
  const inset = Math.min(52, bounds.width / 2);
  const target = event.detail
    ? event.clientX - bounds.left
    : bounds.width * 0.72;
  const x = Math.min(bounds.width - inset, Math.max(inset, target));
  const y = event.detail ? event.clientY - bounds.top : bounds.height * 0.54;
  const burst = document.createElement('span');
  burst.className = 'night-firework';
  sky.append(burst);
  const origin = `translate(${x}px, ${y}px) translate(-50%,-50%)`;
  const animation = burst.animate(
    [
      { transform: `${origin} translateY(12px) scale(0.04)`, opacity: 0 },
      { transform: `${origin} scale(0.14)`, opacity: 0.9, offset: 0.16 },
      { transform: `${origin} scale(0.78)`, opacity: 1, offset: 0.48 },
      {
        transform: `${origin} translateY(6px) scale(0.92)`,
        opacity: 0.65,
        offset: 0.7,
      },
      { transform: `${origin} translateY(20px) scale(1)`, opacity: 0 },
    ],
    { duration: 1200, easing: 'cubic-bezier(0.25, 0.6, 0.35, 1)' },
  );
  animation.onfinish = animation.oncancel = () => burst.remove();
}
