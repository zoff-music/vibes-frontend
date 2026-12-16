import { useLoaderData } from '@kasperrt/smolter/preact';
import { LinkButton } from '@vibes/ui/web';
import { adminDateTimeFormatter } from '../../../constants/adminDateTimeFormatter';
import type { AdminLogsLoaderData } from '../loader';
import { logPageSize, logPageUrl } from '../utils/page';

export function AdminLogs() {
  const { moderationLog } = useLoaderData<AdminLogsLoaderData>();

  return (
    <main className="space-y-6">
      <header>
        <h1 className="font-pixel text-3xl tracking-tight normal-case">Logs</h1>
        <p className="text-theme-muted mt-1 text-sm">
          Room moderation actions · UTC
        </p>
      </header>
      {moderationLog.count === 0 && (
        <div className="border-theme bg-theme-surface rounded-2xl border p-6 text-sm">
          <p className="text-theme-muted">No moderation actions recorded.</p>
        </div>
      )}
      {moderationLog.count > 0 && (
        <div className="border-theme bg-theme-surface overflow-x-auto rounded-2xl border shadow-xs">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Room moderation actions · UTC</caption>
            <thead>
              <tr className="border-theme text-theme-muted border-b text-xs font-semibold tracking-wider uppercase">
                {['#', 'Time', 'Room', 'Action', 'Listener', 'Room admin'].map(
                  (label) => (
                    <th key={label} scope="col" className="px-4 py-3">
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {moderationLog.entries.map((entry, index) => (
                <tr key={entry.id} className="border-theme border-t">
                  <th
                    scope="row"
                    className="text-theme-muted px-4 py-3 font-normal tabular-nums"
                  >
                    {moderationLog.from + index + 1}
                  </th>
                  <td className="text-theme-muted px-4 py-3 tabular-nums">
                    {adminDateTimeFormatter.format(entry.createdAt)}
                  </td>
                  <td className="px-4 py-3 font-medium" title={entry.roomId}>
                    {entry.roomName}
                  </td>
                  <td className="px-4 py-3">{entry.action}</td>
                  <td className="px-4 py-3" title={entry.userId}>
                    {entry.name}
                  </td>
                  <td
                    className="text-theme-muted px-4 py-3"
                    title={entry.actorId}
                  >
                    {entry.actorName}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {moderationLog.total > logPageSize && (
        <nav
          aria-label="Moderation log pagination"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-theme-muted text-sm">
            {moderationLog.from + 1}–{moderationLog.to + 1} of{' '}
            {moderationLog.total} actions
          </p>
          <div className="flex gap-2">
            {moderationLog.from > 0 && (
              <LinkButton
                size="small"
                variant="tertiary"
                to={logPageUrl(Math.max(0, moderationLog.from - logPageSize))}
              >
                Previous
              </LinkButton>
            )}
            {moderationLog.to + 1 < moderationLog.total && (
              <LinkButton
                size="small"
                variant="tertiary"
                to={logPageUrl(moderationLog.to + 1)}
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
