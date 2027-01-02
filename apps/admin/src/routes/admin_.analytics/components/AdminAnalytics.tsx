import { Form, useLoaderData, useNavigation } from '@kasperrt/smolter/preact';
import { measuredPages, trafficSources, viewportGroups } from '@vibes/models';
import { Button, ChevronDownIcon, Select } from '@vibes/ui/web';
import type { AnalyticsData } from '../loader';
import { label, periods } from '../utils/report';
import { ExperimentChart } from './ExperimentChart';
import { PageEngagement } from './PageEngagement';
import { RoomFunnel } from './RoomFunnel';
import { VisitCharts } from './VisitCharts';

export function AnalyticsReport({
  groups,
  filters,
  lastDay,
}: Omit<AnalyticsData, 'period'>) {
  const total = groups.find((group) => group.kind === 'total');
  if (!total?.visits)
    return (
      <p className="border-theme bg-theme-surface text-theme-muted rounded-2xl border p-6">
        No measured visits for these filters.
        {filters.offset > 0 && ' Select Today so far to check new traffic.'}
      </p>
    );
  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <RoomFunnel total={total} />
        <ExperimentChart
          variants={groups.filter((group) => group.kind === 'variant')}
        />
      </div>
      <VisitCharts
        groups={groups}
        days={filters.days}
        lastDay={lastDay}
        includesToday={filters.offset === 0}
      />
      <PageEngagement groups={groups} />
    </div>
  );
}

export function AdminAnalytics() {
  const { filters, groups, period, lastDay } = useLoaderData<AnalyticsData>();
  const pending = useNavigation().state !== 'idle';
  const active = periods.find(
    (item) => item.days === filters.days && item.offset === filters.offset,
  );
  const selection = [
    active?.name,
    filters.entry && label(filters.entry),
    filters.source && label(filters.source),
    filters.device && label(filters.device),
  ]
    .filter(Boolean)
    .join(' · ');
  const key = JSON.stringify(filters);
  return (
    <main key={key} className="space-y-5 pb-12">
      <header className="space-y-1">
        <h1 className="font-pixel text-3xl tracking-tight normal-case">
          Analytics
        </h1>
        <p className="text-theme-muted text-sm">
          Public pages and room setup · Oslo time · 30-minute visits per tab
        </p>
      </header>
      <details className="group border-theme bg-theme-surface rounded-xl border">
        <summary className="focus-visible:outline-secondary flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm focus-visible:outline-2 [&::-webkit-details-marker]:hidden">
          <span>{selection}</span>
          <span className="text-theme-muted flex shrink-0 items-center gap-2">
            Filters <ChevronDownIcon className="size-4 group-open:rotate-180" />
          </span>
        </summary>
        <Form
          method="get"
          action="/admin/analytics"
          role="search"
          aria-label="Filter analytics"
          className="grid grid-cols-1 items-end gap-3 px-4 pb-4 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]"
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
      </details>
      <AnalyticsReport groups={groups} filters={filters} lastDay={lastDay} />
    </main>
  );
}
