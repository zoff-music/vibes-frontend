import type { MeasurementGroup } from '@vibes/models';
import { classNames } from '@vibes/shared';
import { count, funnelSteps, rate } from '../utils/report';

interface RoomFunnelProps {
  total: MeasurementGroup;
}

export function RoomFunnel({ total }: RoomFunnelProps) {
  const stages = funnelSteps(total);
  const largest = Math.max(...stages.map((stage) => stage.lost));
  const tied = stages.filter((stage) => stage.lost === largest).length > 1;
  const width = (value: number) => (value / total.visits) * 100;

  return (
    <section className="border-theme bg-theme-surface min-w-0 rounded-2xl border p-4 sm:p-6">
      <h2 className="font-pixel text-2xl normal-case">Room creation funnel</h2>
      <p className="text-theme-muted mt-1 text-sm">
        <strong className="text-theme text-xl tabular-nums">
          {rate(total.created, total.visits)}
        </strong>{' '}
        of visits led to a room
      </p>
      <ol className="my-5">
        {stages.map(({ name, value, previous, lost }, index) => {
          const start = width(previous);
          const end = width(value);
          const biggest = lost > 0 && lost === largest;
          return (
            <li
              key={name}
              className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] items-center gap-3 sm:grid-cols-2 sm:gap-5"
            >
              <div
                aria-hidden="true"
                className="relative flex h-full min-h-24 items-center justify-center"
              >
                {index > 0 && previous > 0 && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="fill-purple/20 dark:fill-purple/30 absolute inset-x-0 -top-1/2 h-full w-full"
                  >
                    <polygon
                      points={`${50 - start / 2},0 ${50 + start / 2},0 ${50 + end / 2},100 ${50 - end / 2},100`}
                    />
                  </svg>
                )}
                <div className="absolute inset-x-0 h-px bg-black/10 dark:bg-white/14" />
                <div
                  className="gradient-playback relative z-10 h-7 rounded-lg"
                  style={{ width: `${end}%` }}
                />
              </div>
              <div className="py-2 text-sm">
                <h3 className="font-sans font-medium tracking-normal normal-case">
                  {name}
                </h3>
                <p className="text-theme-muted tabular-nums">
                  <strong className="text-theme text-lg">{count(value)}</strong>
                  {' · '}
                  {rate(value, total.visits)}
                </p>
                {index > 0 && previous > 0 && (
                  <p
                    className={classNames(
                      'text-xs tabular-nums',
                      biggest
                        ? 'font-semibold text-pink-800 dark:text-pink-300'
                        : 'text-theme-muted',
                    )}
                  >
                    {biggest &&
                      (tied ? 'Tied largest drop · ' : 'Largest drop · ')}
                    {count(lost)} lost ({rate(lost, previous)})
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="text-theme-muted border-theme border-t pt-3 text-xs leading-relaxed">
        Width shows the share of all visits. Losses are measured from the
        previous step. Joining a room or using AI to create one can look like an
        exit.
      </p>
    </section>
  );
}
