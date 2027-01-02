import type { MeasurementGroup } from '@vibes/models';
import { ProgressBar, SegmentedControl, Select } from '@vibes/ui/web';
import { useState } from 'preact/compat';
import { count, label, placementLabel, rate } from '../utils/report';

interface PageEngagementProps {
  groups: MeasurementGroup[];
}

const modes = [
  { value: 'reach', label: 'Reach' },
  { value: 'clicks', label: 'Click-through' },
];

export function PageEngagement({ groups }: PageEngagementProps) {
  const pages = groups
    .filter((g) => g.kind === 'page')
    .sort((a, b) => b.views - a.views);
  const [selected, setSelected] = useState('');
  const [mode, setMode] = useState('reach');
  const page = pages.find((row) => row.label === selected) ?? pages[0];
  if (!page) return null;
  const reach = mode === 'reach';
  const placements = groups
    .filter((g) => g.kind === 'placement' && g.label === page.label)
    .sort((a, b) => a.slot - b.slot);
  const depth = [
    { name: '25%', value: page.quarter },
    { name: '50%', value: page.half },
    { name: '75%', value: page.threeQuarters },
    { name: 'End', value: page.end },
  ];
  return (
    <section className="border-theme bg-theme-surface min-w-0 space-y-5 rounded-2xl border p-4 sm:p-6">
      <div className="grid gap-3 sm:flex sm:items-center sm:justify-between">
        <h2 className="font-pixel text-2xl normal-case">Page engagement</h2>
        <Select
          aria-label="Inspect page"
          value={page.label}
          onChange={(event) => setSelected(event.currentTarget.value)}
        >
          {pages.map((p) => (
            <option key={p.label} value={p.label}>
              {label(p.label)} · {count(p.views)} views
            </option>
          ))}
        </Select>
      </div>
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div className="min-w-0 space-y-4">
          <dl className="grid grid-cols-3 gap-2">
            {[
              { name: 'Views', value: count(page.views) },
              {
                name: 'Active / view',
                value: page.views
                  ? `${(page.activeMs / page.views / 1000).toFixed(1)} s`
                  : '—',
              },
              { name: 'Clicks', value: count(page.clicks) },
            ].map(({ name, value }) => (
              <div key={name}>
                <dt className="text-theme-muted text-xs">{name}</dt>
                <dd className="text-lg font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <h3 className="font-sans text-lg font-semibold tracking-normal normal-case">
            Scroll depth
          </h3>
          <ol className="grid grid-cols-4 gap-2 text-center text-sm tabular-nums">
            {depth.map(({ name, value }) => (
              <li key={name} className="space-y-2">
                <strong>{rate(value, page.views)}</strong>
                <div
                  aria-hidden="true"
                  className="mx-auto flex h-28 max-w-12 items-end overflow-hidden rounded-lg bg-black/10 dark:bg-white/14"
                >
                  <div
                    className="from-primary to-secondary w-full rounded-t-md bg-linear-to-t"
                    style={{
                      height: `${page.views ? (value * 100) / page.views : 0}%`,
                    }}
                  />
                </div>
                <p className="text-theme-muted">
                  <span className="sr-only">Reached </span>
                  {name}
                </p>
              </li>
            ))}
          </ol>
          <p className="text-theme-muted text-xs leading-relaxed">
            Share of views that reached each depth for at least 750 ms. Active
            time counts focused time within five seconds of interaction.
          </p>
        </div>
        <div className="min-w-0 space-y-4">
          <h3 className="font-sans text-lg font-semibold tracking-normal normal-case">
            Sections and buttons
          </h3>
          <SegmentedControl
            label="Placement metric"
            value={mode}
            options={modes}
            onChange={setMode}
          />
          {placements.length === 0 && (
            <p className="text-theme-muted text-sm">
              No measured sections on this page.
            </p>
          )}
          <ul className="space-y-4">
            {placements.map((g) => {
              const numerator = reach ? g.impressions : g.clicked;
              const denominator = reach ? g.views : g.impressions;
              return (
                <li key={g.slot} className="space-y-1.5">
                  <div className="flex flex-wrap justify-between gap-x-2 text-sm">
                    <span>{placementLabel(g)}</span>
                    <strong>{rate(numerator, denominator)}</strong>
                  </div>
                  {denominator > 0 && (
                    <ProgressBar
                      label={placementLabel(g)}
                      value={numerator}
                      max={denominator}
                    />
                  )}
                  <p className="text-theme-muted text-xs tabular-nums">
                    {count(g.views)} views · {count(g.impressions)} impressions
                    · {count(g.clicked)} clicked views
                  </p>
                </li>
              );
            })}
          </ul>
          <p className="text-theme-muted text-xs leading-relaxed">
            {reach &&
              'An impression counts once per view after half the section or available screen was visible for 750 ms, or on a click.'}
            {!reach &&
              'Click-through is the share of impressions with a click. A dash means no impressions yet.'}
          </p>
        </div>
      </div>
    </section>
  );
}
