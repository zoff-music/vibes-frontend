import { usePageVisibility } from '@vibes/shared';
import { RetroSunGradient } from '@vibes/ui/web';
import { useEffect, useId, useRef } from 'preact/compat';

const orbitDurationMs = 180_000;
const tilt = (-17 * Math.PI) / 180;

export function AdminEclipse() {
  const id = useId();
  const visible = usePageVisibility();
  const elapsed = useRef(0);
  const near = useRef<SVGCircleElement>(null);
  const far = useRef<SVGCircleElement>(null);
  const watch = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const front = near.current;
    const back = far.current;
    const color = watch.current;
    if (!visible || !front || !back || !color) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let previous: number | null = null;

    const animate = (now: number) => {
      if (previous !== null) elapsed.current += now - previous;
      previous = now;
      const angle =
        Math.PI / 2 + (elapsed.current / orbitDurationMs) * 2 * Math.PI;
      const depth = Math.sin(angle);
      const along = 112 * Math.cos(angle);
      const x = 46 + along * Math.cos(tilt);
      const y = 45 + along * Math.sin(tilt) - 12 * (1 - depth);
      // The two radii are 50 and 42. Blend only during the near-side transit.
      const overlap =
        depth > 0
          ? Math.min(1, Math.max(0, (92 - Math.hypot(x - 50, y - 50)) / 84))
          : 0;
      color.setAttribute(
        'opacity',
        String(overlap * overlap * (3 - 2 * overlap)),
      );
      const moon = depth >= 0 ? front : back;
      const hidden = depth >= 0 ? back : front;
      hidden.setAttribute('visibility', 'hidden');
      moon.setAttribute('visibility', 'visible');
      moon.setAttribute('cx', String(x));
      moon.setAttribute('cy', String(y));
      frame = requestAnimationFrame(animate);
    };

    const sync = () => {
      cancelAnimationFrame(frame);
      previous = null;
      if (!motion.matches) frame = requestAnimationFrame(animate);
    };
    sync();
    motion.addEventListener('change', sync);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener('change', sync);
    };
  }, [visible]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-24 left-1/2 w-screen -translate-x-1/2 overflow-x-clip sm:-top-32"
    >
      <div className="relative mx-auto aspect-square w-72 max-w-full sm:w-96">
        <div className="sun-glow absolute -inset-1/2 rounded-full" />
        <svg
          viewBox="0 0 100 100"
          focusable="false"
          className="relative size-full overflow-visible opacity-85"
        >
          <defs>
            <RetroSunGradient id={`${id}-music`} />
            <RetroSunGradient id={`${id}-watch`} watch />
          </defs>
          <circle ref={far} r="42" fill="#171125" visibility="hidden" />
          <circle cx="50" cy="50" r="50" fill={`url(#${id}-music)`} />
          <circle
            ref={watch}
            cx="50"
            cy="50"
            r="50"
            fill={`url(#${id}-watch)`}
          />
          <circle ref={near} cx="46" cy="45" r="42" fill="#171125" />
        </svg>
      </div>
    </div>
  );
}
