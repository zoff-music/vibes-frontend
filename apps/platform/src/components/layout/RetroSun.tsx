import { classNames } from '@vibes/shared';
import { RetroSunGradient } from '@vibes/ui/web';
import { useId } from 'preact/compat';

interface RetroSunProps {
  paused: boolean;
  watch?: boolean;
  animate?: boolean;
}

interface OrbitArtworkProps {
  watch: boolean;
  className: string;
}

const sunBands = [
  { top: 48, height: 6, delay: 'motion-safe:[animation-delay:-3s]' },
  { top: 56, height: 6, delay: 'motion-safe:[animation-delay:-2.4s]' },
  { top: 65, height: 6, delay: 'motion-safe:[animation-delay:-1.8s]' },
  { top: 75, height: 5, delay: 'motion-safe:[animation-delay:-1.2s]' },
  { top: 85, height: 5, delay: 'motion-safe:[animation-delay:-0.6s]' },
  { top: 95, height: 5, delay: 'motion-safe:[animation-delay:0s]' },
];

export function RetroSun({
  paused,
  watch = false,
  animate = false,
}: RetroSunProps) {
  return (
    <div
      aria-hidden="true"
      data-paused={paused}
      className={classNames(
        'group/sun relative aspect-square w-full',
        !animate && 'motion-safe:animate-sun-rise',
      )}
    >
      <div
        className={classNames(
          'sun-glow absolute -inset-1/2 rounded-full',
          'group-data-[paused=true]/sun:animation-paused motion-safe:animate-sunset-glow',
        )}
      />
      {animate && (
        <OrbitArtwork watch={!watch} className="experience-orbit-outgoing" />
      )}
      <OrbitArtwork
        watch={watch}
        className={classNames(animate && 'experience-orbit-incoming')}
      />
    </div>
  );
}

function OrbitArtwork({ watch, className }: OrbitArtworkProps) {
  const id = useId();
  const gradientId = `${id}-sun-gradient`;
  const maskId = `${id}-sun-bands`;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 100 100"
      className={classNames(
        'retro-orbit-art absolute inset-0 h-full w-full opacity-85',
        className,
      )}
    >
      <defs>
        <RetroSunGradient id={gradientId} watch={watch} />
        <mask
          id={maskId}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="100"
          height="100"
        >
          <rect width="100" height="47" className="fill-white" />
          {sunBands.map((band) => (
            <rect
              key={band.top}
              y={band.top}
              width="100"
              height={band.height}
              className={classNames(
                'transform-fill origin-center fill-white',
                'motion-safe:animate-sun-ripple',
                'group-data-[paused=true]/sun:animation-paused',
                band.delay,
              )}
            />
          ))}
        </mask>
      </defs>
      <circle
        cx="50"
        cy="50"
        r="50"
        fill={`url(#${gradientId})`}
        mask={`url(#${maskId})`}
      />
      {watch && (
        <circle
          cx="46"
          cy="45"
          r="42"
          className="fill-[#e8dcf4] dark:fill-[#171125]"
        />
      )}
      {watch && (
        <ellipse
          cx="50"
          cy="50"
          rx="49"
          ry="18"
          fill="none"
          className="stroke-[#7653a5] dark:stroke-[#c4b5fd]"
          strokeWidth="0.35"
          transform="rotate(-32 50 50)"
          opacity=".6"
        />
      )}
    </svg>
  );
}
