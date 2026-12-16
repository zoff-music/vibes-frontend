import { Await, useFetcher, useLoaderData } from '@kasperrt/smolter/preact';
import type { StatsV2 } from '@vibes/models';
import { AnimatedNumber } from '@vibes/ui/web';
import { useEffect } from 'preact/compat';
import type { clientLoader } from '../../resources.statistics/clientLoader';
import type { HomeLoaderData } from '../loader';

interface CommunityStatsProps {
  stats: StatsV2 | null;
}

export function CommunityStats() {
  const { data } = useLoaderData<HomeLoaderData>();
  const { stats } = data;
  const fetcher = useFetcher<typeof clientLoader>();
  const load = fetcher.load;

  useEffect(() => {
    if (stats !== null) return;

    void load('/resources/statistics');
  }, [stats, load]);

  return (
    <Await
      resolve={stats ?? fetcher.data?.stats ?? null}
      fallback={<StatsSummary stats={null} />}
      errorElement={<StatsSummary stats={null} />}
    >
      {(result: StatsV2 | null) => <StatsSummary stats={result} />}
    </Await>
  );
}

function StatsSummary({ stats }: CommunityStatsProps) {
  return (
    <section
      aria-label="Zoff community statistics"
      data-nosnippet=""
      className="border-theme mt-10 border-y py-6 sm:mt-14 sm:py-8"
    >
      <dl className="grid grid-cols-3 items-start text-center">
        <div className="pr-3 sm:pr-6">
          <dt className="text-theme-muted flex items-center justify-center text-xs whitespace-nowrap">
            Rooms
          </dt>
          <dd className="font-pixel text-theme mt-1.5 text-2xl tabular-nums sm:text-4xl">
            {stats && <AnimatedNumber value={stats.totalRooms} />}
            {!stats && <UnavailableCount />}
          </dd>
        </div>
        <div className="border-theme border-l px-3 sm:px-6">
          <dt className="text-theme-muted flex items-center justify-center text-xs whitespace-nowrap">
            Items queued
          </dt>
          <dd className="font-pixel text-theme mt-1.5 text-2xl tabular-nums sm:text-4xl">
            {stats && <AnimatedNumber value={stats.totalPlaylistItems} />}
            {!stats && <UnavailableCount />}
          </dd>
        </div>
        <div className="border-theme border-l pl-3 sm:pl-6">
          <dt className="text-theme-muted flex items-center justify-center gap-1.5 text-xs whitespace-nowrap">
            <span
              aria-hidden="true"
              className="bg-secondary h-1.5 w-1.5 rounded-full"
            />
            Online
          </dt>
          <dd className="font-pixel text-theme mt-1.5 text-2xl tabular-nums sm:text-4xl">
            {stats && <AnimatedNumber value={stats.totalListeners} />}
            {!stats && <UnavailableCount />}
          </dd>
        </div>
      </dl>
    </section>
  );
}

function UnavailableCount() {
  return (
    <>
      <span aria-hidden="true">—</span>
      <span className="sr-only">Not available yet</span>
    </>
  );
}
