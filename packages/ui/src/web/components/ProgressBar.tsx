import { classNames } from '@vibes/shared';

interface ProgressBarProps {
  label: string;
  max?: number;
  /** A download can start before its total size is known. */
  value: number | null;
}

export function ProgressBar({ label, max = 100, value }: ProgressBarProps) {
  const limit = Math.max(1, max);
  const current = value === null ? null : Math.min(limit, Math.max(0, value));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={limit}
      {...(current !== null && { 'aria-valuenow': current })}
      className="h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/14 forced-colors:outline"
    >
      <div
        className={classNames(
          'gradient-playback h-full rounded-full forced-colors:bg-[Highlight] forced-colors:bg-none forced-colors:forced-color-adjust-none',
          current === null && 'mx-auto w-1/3 motion-safe:animate-pulse',
        )}
        {...(current !== null && {
          style: { width: `${(current / limit) * 100}%` },
        })}
      />
    </div>
  );
}
