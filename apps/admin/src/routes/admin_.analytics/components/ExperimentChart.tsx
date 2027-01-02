import type { MeasurementGroup } from '@vibes/models';
import { classNames } from '@vibes/shared';
import { Select } from '@vibes/ui/web';
import { useState } from 'preact/compat';
import {
  difference,
  type Estimate,
  estimate,
  metrics,
  points,
} from '../utils/experiment';
import { count, label, rate } from '../utils/report';

interface RangePlotProps {
  range: Estimate;
  comparison?: boolean;
}

function RangePlot({ range, comparison = false }: RangePlotProps) {
  const extent =
    Math.ceil(100 * Math.max(Math.abs(range.low), Math.abs(range.high))) || 1;
  const x = (n: number) => (comparison ? 50 + (n * 5000) / extent : 100 * n);
  return (
    <div aria-hidden="true" className="mx-1.5">
      <div className="relative flex h-6 items-center">
        <span className="absolute inset-x-0 h-1 rounded-full bg-black/10 dark:bg-white/14" />
        <span className="border-theme-strong absolute left-1/2 h-5 border-l border-dashed" />
        <span
          className="dark:bg-secondary absolute flex h-1 items-center justify-between bg-violet-600"
          style={{
            left: `${x(range.low)}%`,
            width: `${x(range.high) - x(range.low)}%`,
          }}
        >
          <span className="h-3 w-0.5 bg-inherit" />
          <span className="h-3 w-0.5 bg-inherit" />
        </span>
        <span
          className="bg-theme-elevated absolute size-3.5 -translate-x-1/2 rounded-full border-[3px] border-current"
          style={{ left: `${x(range.point)}%` }}
        />
      </div>
      <div className="text-theme-muted -mx-1.5 grid grid-cols-3 text-xs tabular-nums">
        <span>{comparison ? `−${extent} pp` : '0%'}</span>
        <span className="text-center">{comparison ? 'No change' : '50%'}</span>
        <span className="text-right">
          {comparison ? `+${extent} pp` : '100%'}
        </span>
      </div>
    </div>
  );
}

interface ExperimentChartProps {
  variants: MeasurementGroup[];
}

export function ExperimentChart({ variants }: ExperimentChartProps) {
  const [choice, setChoice] = useState<string>('created');
  const metric =
    metrics.find((option) => option.value === choice) ?? metrics[0];
  const arms = ['control', 'shortcut'].map((key) => {
    const group = variants.find((row) => row.label === key);
    const range = group
      ? estimate(group[metric.value], group[metric.base])
      : null;
    return { key, group, range };
  });
  const delta = difference(arms[0].range, arms[1].range);
  return (
    <section className="border-theme bg-theme-surface min-w-0 space-y-4 rounded-2xl border p-4 sm:p-6">
      <div>
        <h2 className="font-pixel text-2xl normal-case">
          Start room · A/B test
        </h2>
        <p className="text-theme-muted mt-1 text-sm">
          Does moving the button help more visitors create a room?
        </p>
      </div>
      <div className="grid">
        <Select
          aria-label="Compare test metric"
          value={metric.value}
          onChange={(event) => setChoice(event.currentTarget.value)}
        >
          {metrics.map(({ value, name }) => (
            <option key={value} value={value}>
              {name}
              {value === 'created' && ' · primary goal'}
            </option>
          ))}
        </Select>
      </div>
      <div className="space-y-4" aria-live="polite">
        {arms.map(({ key, group, range }) => (
          <div key={key}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-2">
              <h3 className="font-sans font-semibold tracking-normal normal-case">
                {label(key)}
              </h3>
              <span className="text-lg font-bold tabular-nums">
                {range ? rate(range.point, 1) : '—'}
              </span>
            </div>
            {group && range && (
              <>
                <p className="text-theme-muted flex flex-wrap justify-between gap-x-2 text-xs tabular-nums">
                  <span>
                    {count(group[metric.value])} of {count(group[metric.base])}{' '}
                    {group[metric.base] === 1
                      ? metric.unit.slice(0, -1)
                      : metric.unit}
                  </span>
                  <span>
                    95% range {rate(range.low, 1)} – {rate(range.high, 1)}
                  </span>
                </p>
                <RangePlot range={range} />
              </>
            )}
            {!range && (
              <p className="text-theme-muted text-sm">No {metric.unit} yet.</p>
            )}
          </div>
        ))}
        <div
          className={classNames(
            'border-theme bg-theme-elevated rounded-xl border p-3 text-sm',
            delta && 'space-y-2',
          )}
        >
          {!delta && (
            <p>Waiting for {metric.unit} in both groups to compare A and B.</p>
          )}
          {delta && (
            <>
              <p className="flex flex-wrap justify-between gap-x-2 font-semibold">
                <span>B minus A</span>
                <span>{points(delta.point)} percentage points</span>
              </p>
              <RangePlot range={delta} comparison />
              <p className="text-theme-muted text-xs">
                95% range {points(delta.low)} to {points(delta.high)} points.
                {delta.low <= 0 &&
                  delta.high >= 0 &&
                  ' Either placement could perform better.'}
              </p>
            </>
          )}
        </div>
      </div>
      <p className="text-theme-muted text-xs leading-relaxed">
        Dots show the estimates. Lines show approximate 95% intervals. Repeat
        visits and daily checks can skew results. Use room creation as the main
        decision metric.
      </p>
    </section>
  );
}
