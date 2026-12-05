import { useLoaderData } from '@kasperrt/smolter/preact';
import { adminDateTimeFormatter } from '../../../constants/adminDateTimeFormatter';
import type { AdminLogsLoaderData } from '../loader';

export function AdminLogs() {
  const { moderationLog } = useLoaderData<AdminLogsLoaderData>();

  return (
    <main className="space-y-6">
      <h1 className="text-3xl font-black tracking-tight">Logs</h1>
      {moderationLog.length === 0 && (
        <p className="text-theme-muted">No moderation actions recorded.</p>
      )}
      {moderationLog.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="text-theme-muted text-left">
              Latest 200 room moderation actions · UTC
            </caption>
            <thead>
              <tr>
                {['Time', 'Room', 'Action', 'Listener', 'Room admin'].map(
                  (label) => (
                    <th key={label} scope="col" className="p-2">
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {moderationLog.map((entry) => (
                <tr key={entry.id} className="border-theme border-t">
                  <td className="p-2">
                    {adminDateTimeFormatter.format(entry.createdAt)}
                  </td>
                  <td className="p-2" title={entry.roomId}>
                    {entry.roomName}
                  </td>
                  <td className="p-2">{entry.action}</td>
                  <td className="p-2" title={entry.userId}>
                    {entry.name}
                  </td>
                  <td className="p-2" title={entry.actorId}>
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
