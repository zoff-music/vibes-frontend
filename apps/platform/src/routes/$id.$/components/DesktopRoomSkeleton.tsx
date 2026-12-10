import { useParams } from '@kasperrt/smolter/preact';
import { useAppRootData } from '../../../root/clientRootData';

const queueRows = Array.from({ length: 10 }, (_, index) => index);

/**
 * The desktop room while its data loads: the player, Up Next and transport
 * keep their places, so only the network-backed parts are placeholders.
 */
export function DesktopRoomSkeleton() {
  const { id = '' } = useParams();
  const floating = useAppRootData()?.floating;

  if (floating) {
    return <div aria-busy="true" className="h-dvh w-full bg-black" />;
  }

  return (
    <section
      aria-busy="true"
      aria-label={`Room ${id}`}
      className="desktop-room-grid desktop-room-grid-inspector grid h-[calc(100dvh-3.25rem)] w-full min-w-0 grid-cols-[minmax(0,1fr)_22.5rem] grid-rows-[minmax(0,1fr)_4.5rem] overflow-hidden"
    >
      <div className="flex min-h-0 items-center justify-center p-5">
        <div className="aspect-video max-h-full w-full rounded-2xl bg-black" />
      </div>
      <aside
        aria-hidden="true"
        className="border-theme bg-theme-surface flex min-h-0 flex-col border-l"
      >
        <div className="flex h-12 shrink-0 items-center px-4">
          <span className="text-theme text-sm font-semibold">Up Next</span>
        </div>
        <ul className="space-y-3 overflow-hidden px-4 pt-2">
          {queueRows.map((row) => (
            <li key={row} className="flex items-center gap-3">
              <span className="bg-theme-hover size-10 shrink-0 animate-pulse rounded-md" />
              <span className="min-w-0 flex-1 space-y-1.5">
                <span className="bg-theme-hover block h-3 w-3/4 animate-pulse rounded" />
                <span className="bg-theme-hover block h-2.5 w-1/2 animate-pulse rounded" />
              </span>
            </li>
          ))}
        </ul>
      </aside>
      <div
        aria-hidden="true"
        className="border-theme bg-theme-surface col-span-2 flex items-center gap-3 border-t px-4"
      >
        <span className="bg-theme-hover size-10 shrink-0 animate-pulse rounded-md" />
        <span className="w-40 space-y-1.5">
          <span className="bg-theme-hover block h-3 w-3/4 animate-pulse rounded" />
          <span className="bg-theme-hover block h-2.5 w-1/2 animate-pulse rounded" />
        </span>
      </div>
    </section>
  );
}
