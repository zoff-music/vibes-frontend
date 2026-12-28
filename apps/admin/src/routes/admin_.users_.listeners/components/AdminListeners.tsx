import { useLoaderData } from '@kasperrt/smolter/preact';
import type { AdminListenerPage } from '@vibes/models';
import { LinkButton } from '@vibes/ui/web';
import { UserTabs } from '../../../components/UserTabs';
import type { AdminListenersLoaderData } from '../loader';
import { listenerPageSize, listenerPageUrl } from '../utils/page';

const clientLabels: Record<
  AdminListenerPage['entries'][number]['client'],
  string
> = {
  web: 'Web',
  mobile: 'Mobile',
  desktop: 'Desktop',
  tv: 'TV',
  embed: 'Embed',
  mcp: 'MCP',
  okhttp: 'OkHttp',
  cast: 'Cast',
  unknown: 'Unknown',
};

const deviceLabels: Record<
  AdminListenerPage['entries'][number]['device'],
  string
> = {
  ios: 'iOS',
  android: 'Android',
  'android-tv': 'Android TV',
  tizen: 'Tizen',
  macos: 'macOS',
  windows: 'Windows',
  linux: 'Linux',
  chromeos: 'ChromeOS',
  unknown: '',
};

export function AdminListeners() {
  const { listeners } = useLoaderData<AdminListenersLoaderData>();

  return (
    <main className="space-y-6">
      <UserTabs />
      <section className="space-y-1">
        <h2 className="text-theme font-sans text-base font-semibold normal-case">
          Active listeners ({listeners.total})
        </h2>
        <p className="text-theme-muted text-sm">
          Device labels are estimates. OkHttp alone can’t distinguish a phone
          from a TV.
        </p>
      </section>
      {listeners.count === 0 && (
        <div className="border-theme bg-theme-surface rounded-2xl border p-6 text-sm">
          <p className="text-theme-muted">No active listeners.</p>
        </div>
      )}
      {listeners.count > 0 && (
        <div className="border-theme bg-theme-surface overflow-x-auto rounded-2xl border shadow-xs">
          <table
            aria-label="Active listeners"
            className="w-full table-fixed text-left text-sm"
          >
            <thead className="text-theme-muted">
              <tr>
                <th scope="col" className="px-2 py-3 sm:px-4">
                  Name
                </th>
                <th scope="col" className="px-2 py-3 sm:px-4">
                  Room
                </th>
                <th scope="col" className="px-2 py-3 sm:px-4">
                  Connected via
                </th>
              </tr>
            </thead>
            <tbody>
              {listeners.entries.map((entry, index) => (
                <tr
                  key={listeners.from + index}
                  className="border-theme border-t"
                >
                  <th
                    scope="row"
                    className="px-2 py-3 font-medium wrap-anywhere sm:px-4"
                  >
                    {entry.name}
                  </th>
                  <td
                    className="px-2 py-3 wrap-anywhere sm:px-4"
                    title={entry.roomId}
                  >
                    {entry.roomName}
                  </td>
                  <td className="px-2 py-3 sm:px-4">
                    {clientLabels[entry.client]}
                    {entry.device !== 'unknown' && (
                      <span className="text-theme-muted block text-xs">
                        {deviceLabels[entry.device]}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {listeners.total > listenerPageSize && (
        <nav
          aria-label="Active listener pagination"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-theme-muted text-sm">
            {listeners.from + 1}–{listeners.to + 1} of {listeners.total}{' '}
            listeners
          </p>
          <div className="flex gap-2">
            {listeners.from > 0 && (
              <LinkButton
                size="small"
                variant="tertiary"
                to={listenerPageUrl(
                  Math.max(0, listeners.from - listenerPageSize),
                )}
              >
                Previous
              </LinkButton>
            )}
            {listeners.to + 1 < listeners.total && (
              <LinkButton
                size="small"
                variant="tertiary"
                to={listenerPageUrl(listeners.to + 1)}
              >
                Next
              </LinkButton>
            )}
          </div>
        </nav>
      )}
    </main>
  );
}
