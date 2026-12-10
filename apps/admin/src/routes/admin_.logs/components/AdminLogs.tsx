import { useLoaderData } from '@kasperrt/smolter/preact';
import { adminDateTimeFormatter } from '../../../constants/adminDateTimeFormatter';
import type { AdminLogsLoaderData } from '../loader';

export function AdminLogs() {
  const { moderationLog } = useLoaderData<AdminLogsLoaderData>();

  return (
    <main className="space-y-6">
      <header>
        <h1 className="font-pixel text-3xl tracking-tight normal-case">Logs</h1>
        <p className="text-theme-muted mt-1 text-sm">
          Latest 200 room moderation actions · UTC
        </p>
      </header>
      {moderationLog.length === 0 && (
        <div className="border-theme bg-theme-surface rounded-2xl border p-6 text-sm">
          <p className="text-theme-muted">No moderation actions recorded.</p>
        </div>
      )}
      {moderationLog.length > 0 && (
        <div className="border-theme bg-theme-surface overflow-x-auto rounded-2xl border shadow-xs">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">
              Latest 200 room moderation actions · UTC
            </caption>
            <thead>
              <tr className="border-theme text-theme-muted border-b text-xs font-semibold tracking-wider uppercase">
                {['Time', 'Room', 'Action', 'Listener', 'Room admin'].map(
                  (label) => (
                    <th key={label} scope="col" className="px-4 py-3">
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {moderationLog.map((entry) => (
                <tr key={entry.id} className="border-theme border-t">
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
    </main>
  );
}
