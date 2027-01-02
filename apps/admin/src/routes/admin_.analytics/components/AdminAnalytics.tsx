import { Form, useLoaderData, useNavigation } from '@kasperrt/smolter/preact';
import {
  type MeasurementGroup,
  measuredPages,
  trafficSources,
  viewportGroups,
} from '@vibes/models';
import { Button, Select } from '@vibes/ui/web';
import type { AnalyticsData } from '../loader';
import {
  conversionInterval,
  label,
  periods,
  placementLabel,
  rate,
} from '../utils/report';

interface ReportTableProps {
  title: string;
  columns: string[];
  rows: (string | number)[][];
  note: string;
}

function ReportTable({ title, columns, rows, note }: ReportTableProps) {
  return (
    <section className="space-y-3">
      <h2 className="font-pixel text-2xl normal-case">{title}</h2>
      <p className="text-theme-muted max-w-3xl text-sm leading-relaxed">
        {note}
      </p>
      {rows.length === 0 && (
        <p className="text-theme-muted text-sm">
          No observations in this selection.
        </p>
      )}
      {rows.length > 0 && (
        <div className="border-theme bg-theme-surface overflow-x-auto rounded-2xl border">
          <table className="w-full text-right text-sm whitespace-nowrap tabular-nums">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th
                    key={column}
                    scope="col"
                    className="text-theme-muted px-4 py-3 font-medium first:text-left"
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row[0]} className="border-theme border-t">
                  <th scope="row" className="px-4 py-3 text-left font-medium">
                    {row[0]}
                  </th>
                  {row.slice(1).map((value, index) => (
                    <td key={columns[index + 1]} className="px-4 py-3">
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

interface FunnelProps {
  total: MeasurementGroup;
}

function Funnel({ total }: FunnelProps) {
  const stages = [
    { name: 'Measured visits', count: total.visits },
    { name: 'Opened room setup', count: total.setup },
    { name: 'Submitted a room', count: total.submitted },
    { name: 'Created a room', count: total.created },
  ];
  return (
    <section className="border-theme bg-theme-surface space-y-5 rounded-2xl border p-5 sm:p-6">
      <h2 className="font-pixel text-2xl normal-case">Room creation funnel</h2>
      <ol className="space-y-5">
        {stages.map(({ name, count }, index) => {
          const previous = stages[index - 1]?.count ?? 0;
          return (
            <li key={name} className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                <span className="font-medium">{name}</span>
                <span className="tabular-nums">
                  <strong>{count}</strong> · {rate(count, total.visits)}
                </span>
              </div>
              <progress
                className="accent-primary block h-2.5 w-full"
                aria-label={name}
                max={total.visits}
                value={count}
              />
              {previous > 0 && (
                <p className="text-theme-muted text-xs">
                  {previous - count} lost since the previous step (
                  {rate(previous - count, previous)})
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <p className="text-theme-muted max-w-3xl text-xs leading-relaxed">
        Each step counts a visit once. Creation requires a successful room API
        response. Joining a room, downloads and AI-generated rooms have
        different goals and can appear as exits here.
      </p>
    </section>
  );
}

export function AdminAnalytics() {
  const { filters, groups, period } = useLoaderData<AnalyticsData>();
  const pending = useNavigation().state !== 'idle';
  const total = groups.find((group) => group.kind === 'total');
  const rows = (kind: MeasurementGroup['kind']) =>
    groups.filter((g) => g.kind === kind);
  const segments = (kind: MeasurementGroup['kind']) =>
    rows(kind).map((g) => [
      label(g.label),
      g.visits,
      g.setup,
      g.submitted,
      g.created,
      rate(g.created, g.visits),
    ]);
  const funnelColumns = [
    'Visits',
    'Setup',
    'Submitted',
    'Created',
    'Conversion',
  ];
  return (
    <main className="space-y-9 pb-12">
      <header className="space-y-2">
        <h1 className="font-pixel text-3xl tracking-tight normal-case">
          Analytics
        </h1>
        <p className="text-theme-muted text-sm">
          Public pages and room setup · Oslo calendar days · 30-minute visits
          per tab
        </p>
      </header>
      <Form
        key={JSON.stringify(filters)}
        method="get"
        action="/admin/analytics"
        role="search"
        aria-label="Filter analytics"
        className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]"
      >
        <Select aria-label="Period" name="period" defaultValue={period}>
          {periods.map((p) => (
            <option key={p.name} value={`${p.days}-${p.offset}`}>
              {p.name}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Entry page"
          name="entry"
          defaultValue={filters.entry ?? ''}
        >
          <option value="">All entry pages</option>
          {measuredPages.map((page) => (
            <option key={page} value={page}>
              {label(page)}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Traffic source"
          name="source"
          defaultValue={filters.source ?? ''}
        >
          <option value="">All sources</option>
          {trafficSources.map((source) => (
            <option key={source} value={source}>
              {label(source)}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Screen width"
          name="device"
          defaultValue={filters.device ?? ''}
        >
          <option value="">All widths</option>
          {viewportGroups.map((device) => (
            <option key={device} value={device}>
              {label(device)}
            </option>
          ))}
        </Select>
        <Button
          type="submit"
          variant="tertiary"
          disabled={pending}
          size="field"
        >
          Apply filters
        </Button>
      </Form>
      {!total?.visits && (
        <p className="border-theme bg-theme-surface text-theme-muted rounded-2xl border p-6">
          No measured visits for these filters. Select today to check new
          traffic.
        </p>
      )}
      {total && total.visits > 0 && (
        <>
          <Funnel total={total} />
          <ReportTable
            title="Start room placement · A/B test"
            note="A keeps the button after settings. B puts it below the name field. The goal is successful creations per setup visit. The 95% ranges are estimates. Repeat visitors and small samples can skew the results."
            columns={[
              'Placement',
              'Setup visits',
              'Button reach',
              'Click-through',
              'Submitted',
              'Created',
              'Conversion',
              '95% range',
            ]}
            rows={rows('variant').map((g) => [
              label(g.label),
              g.visits,
              rate(g.impressions, g.views),
              rate(g.clicked, g.impressions),
              g.submitted,
              g.created,
              rate(g.created, g.visits),
              conversionInterval(g),
            ])}
          />
          <ReportTable
            title="Entry pages"
            note="The first measured page of the visit gets credit for a later room creation."
            columns={['Entry', ...funnelColumns]}
            rows={segments('entry')}
          />
          <ReportTable
            title="Page engagement"
            note="Active time counts focused time within five seconds of interaction. Depth shows the share of views that reached each point for at least 750 ms."
            columns={[
              'Page',
              'Views',
              'Active / view',
              'Clicks',
              '25%',
              '50%',
              '75%',
              'End',
            ]}
            rows={rows('page').map((g) => [
              label(g.label),
              g.views,
              `${(g.activeMs / g.views / 1000).toFixed(1)} s`,
              g.clicks,
              rate(g.quarter, g.views),
              rate(g.half, g.views),
              rate(g.threeQuarters, g.views),
              rate(g.end, g.views),
            ])}
          />
          <ReportTable
            title="Section and button visibility"
            note="One impression per view when at least half the section or available viewport is visible for 750 ms, or on a click. Click-through counts views with a click divided by impressions."
            columns={[
              'Page · placement',
              'Views',
              'Impressions',
              'Reach',
              'Clicked views',
              'Click-through',
            ]}
            rows={rows('placement').map((g) => [
              `${label(g.label)} · ${placementLabel(g)}`,
              g.views,
              g.impressions,
              rate(g.impressions, g.views),
              g.clicked,
              rate(g.clicked, g.impressions),
            ])}
          />
          <ReportTable
            title="Acquisition"
            note="Source comes from the referring site at entry. Missing referrers appear as direct or unknown."
            columns={['Source', ...funnelColumns]}
            rows={segments('source')}
          />
          <ReportTable
            title="Daily visits"
            note="Grouped by the first measured view in Oslo time. Only dates with measured visits are listed."
            columns={['Day', ...funnelColumns]}
            rows={segments('day').sort((a, b) =>
              String(b[0]).localeCompare(String(a[0])),
            )}
          />
          <ReportTable
            title="Screen width"
            note="Width is recorded once at the start of each visit."
            columns={['Width', ...funnelColumns]}
            rows={segments('device')}
          />
        </>
      )}
    </main>
  );
}
