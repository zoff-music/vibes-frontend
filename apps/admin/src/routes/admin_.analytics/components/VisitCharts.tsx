import type { MeasurementGroup } from '@vibes/models';
import { classNames } from '@vibes/shared';
import { ProgressBar, SegmentedControl, Select } from '@vibes/ui/web';
import { useState } from 'preact/compat';
import { count, dailySeries, label, rate } from '../utils/report';

const breakdowns = [
  { value: 'entry', label: 'Entry page' },
  { value: 'source', label: 'Source' },
  { value: 'device', label: 'Screen' },
];

const measures = [
  { key: 'visits', title: 'Visits' },
  { key: 'setup', title: 'Opened setup' },
  { key: 'submitted', title: 'Submitted' },
  { key: 'created', title: 'Created a room' },
  { key: 'conversion', title: 'Conversion rate' },
] as const;

type Metric = (typeof measures)[number]['key'];

function value(row: MeasurementGroup, metric: Metric) {
  if (metric === 'conversion')
    return row.visits ? (row.created / row.visits) * 100 : 0;
  return row[metric];
}

function formatted(row: MeasurementGroup, metric: Metric) {
  return metric === 'conversion'
    ? rate(row.created, row.visits)
    : count(row[metric]);
}

function scale(rows: MeasurementGroup[], metric: Metric) {
  return metric === 'conversion'
    ? 100
    : Math.max(1, ...rows.map((row) => row[metric]));
}

interface VisitChartsProps {
  groups: MeasurementGroup[];
  days: number;
  lastDay: string;
  includesToday: boolean;
}

interface DailyProps extends VisitChartsProps {
  metric: Metric;
}

function Daily({ groups, days, lastDay, metric, includesToday }: DailyProps) {
  const series = dailySeries(groups, lastDay, days);
  const [selected, setSelected] = useState(
    () => series.filter(({ group }) => group).at(-1)?.date ?? lastDay,
  );
  const active =
    series.find(({ date }) => date === selected) ?? series[days - 1];
  const max = scale(groups, metric);
  const top = metric === 'conversion' ? '100%' : count(max);
  return (
    <div className="min-w-0 space-y-3">
      <h3 className="font-sans text-lg font-semibold tracking-normal normal-case">
        Daily activity
      </h3>
      <div className="flex gap-2">
        <div
          aria-hidden="true"
          className="text-theme-muted flex flex-col justify-between text-right text-xs tabular-nums"
        >
          <span>{top}</span>
          <span>0</span>
        </div>
        <div className="border-theme relative flex h-36 min-w-0 flex-1 border-y">
          <div className="border-theme pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed" />
          {series.map(({ date, group }) => (
            <button
              key={date}
              type="button"
              aria-label={`${date} · ${group ? formatted(group, metric) : 'No measured visits'}`}
              aria-pressed={date === active.date}
              onClick={() => setSelected(date)}
              className={classNames(
                'hover:bg-theme-elevated focus-visible:outline-secondary relative flex min-w-0 flex-1 cursor-pointer items-end justify-center rounded-t-md focus-visible:outline-2',
                date === active.date && 'bg-theme-elevated',
              )}
            >
              {group && (
                <span
                  className={classNames(
                    'w-3/4 max-w-12 rounded-t-md bg-linear-to-t from-primary to-secondary',
                    date !== active.date && 'opacity-65',
                  )}
                  style={{ height: `${(100 * value(group, metric)) / max}%` }}
                />
              )}
              {!group && (
                <span className="text-theme-muted mb-1 size-1 rounded-full bg-current" />
              )}
            </button>
          ))}
        </div>
      </div>
      <div className="text-theme-muted flex justify-between text-xs tabular-nums">
        {days > 1 && <span>{series[0].date}</span>}
        <span>
          {lastDay}
          {includesToday && ' · partial'}
        </span>
      </div>
      <div className="grid">
        <Select
          aria-label="Inspect day"
          value={active.date}
          onChange={(event) => setSelected(event.currentTarget.value)}
        >
          {series.map(({ date, group }) => (
            <option key={date} value={date}>
              {date} · {group ? formatted(group, metric) : 'No measured visits'}
            </option>
          ))}
        </Select>
      </div>
      <p
        aria-live="polite"
        className="text-theme-muted text-sm leading-relaxed tabular-nums"
      >
        {active.group && (
          <>
            {count(active.group.visits)} visits · {count(active.group.setup)}{' '}
            opened setup · {count(active.group.submitted)} submitted ·{' '}
            {count(active.group.created)} created ·{' '}
            {rate(active.group.created, active.group.visits)} conversion
          </>
        )}
        {!active.group && 'No measured visits on this date.'}
      </p>
      {days > 1 && (
        <p className="text-theme-muted text-xs">
          Select a day to see all steps. Dots mark days without measured visits.
        </p>
      )}
    </div>
  );
}

export function VisitCharts({
  groups,
  days,
  lastDay,
  includesToday,
}: VisitChartsProps) {
  const [dimension, setDimension] = useState('entry');
  const [choice, setChoice] = useState('visits');
  const metric = measures.find(({ key }) => key === choice)?.key ?? 'visits';
  const rows = groups
    .filter((g) => g.kind === dimension)
    .sort((a, b) => value(b, metric) - value(a, metric) || b.visits - a.visits);
  const max = scale(rows, metric);
  return (
    <section className="border-theme bg-theme-surface min-w-0 space-y-5 rounded-2xl border p-4 sm:p-6">
      <div className="grid gap-3 sm:flex sm:items-center sm:justify-between">
        <h2 className="font-pixel text-2xl normal-case">
          Visits and conversion
        </h2>
        <Select
          aria-label="Visit metric"
          value={metric}
          onChange={(event) => setChoice(event.currentTarget.value)}
        >
          {measures.map(({ key, title }) => (
            <option key={key} value={key}>
              {title}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        <Daily
          groups={groups.filter((g) => g.kind === 'day')}
          days={days}
          lastDay={lastDay}
          includesToday={includesToday}
          metric={metric}
        />
        <div className="min-w-0 space-y-4">
          <SegmentedControl
            label="Group visits by"
            value={dimension}
            onChange={setDimension}
            options={breakdowns}
          />
          <ul className="space-y-4">
            {rows.map((row) => (
              <li key={row.label} className="space-y-1.5">
                <div className="flex flex-wrap justify-between gap-x-2 text-sm">
                  <span>{label(row.label)}</span>
                  <strong className="tabular-nums">
                    {formatted(row, metric)}
                  </strong>
                </div>
                <ProgressBar
                  label={label(row.label)}
                  max={max}
                  value={value(row, metric)}
                />
                <p className="text-theme-muted text-xs tabular-nums">
                  {count(row.visits)} visits · {count(row.setup)} opened setup ·{' '}
                  {count(row.submitted)} submitted · {count(row.created)}{' '}
                  created · {rate(row.created, row.visits)}
                </p>
              </li>
            ))}
          </ul>
          {rows.length === 0 && <p>No visits for this breakdown.</p>}
          <p className="text-theme-muted text-xs">
            Visits are grouped by their first measured page, referrer and screen
            width.
          </p>
        </div>
      </div>
    </section>
  );
}
