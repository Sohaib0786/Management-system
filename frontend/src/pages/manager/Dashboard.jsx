import api from '../../services/api.js';
import useAsync from '../../hooks/useAsync.js';
import usePolling from '../../hooks/usePolling.js';
import { Badge, Card, EmptyState, ErrorBanner, PageHeader, Spinner, Stat } from '../../components/ui.jsx';
import { fmtDate, fmtDuration, fmtPoints, fmtTime } from '../../utils/format.js';

const STATE = {
  in: (s) => <Badge tone="green">In since {fmtTime(s.today.firstIn)}</Badge>,
  out: () => <Badge tone="slate">Checked out</Badge>,
  absent: () => <Badge tone="amber">Not in yet</Badge>,
};

export default function Dashboard() {
  const { data, loading, error, reload, refresh } = useAsync(() => api.get('/dashboard/manager').then((r) => r.data), []);
  usePolling(reload, 30000);

  if (loading && !data) return <Spinner />;
  const k = data?.kpis;

  return (
    <>
      <PageHeader title="Team today" subtitle={data ? fmtDate(data.date) : ''} />
      <ErrorBanner message={error} onRetry={refresh} />
      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            <Stat label="Checked in" value={`${k.checkedIn} of ${k.activeStaff}`} tone="teal" />
            <Stat label="Open tasks" value={k.openTasks} />
            <Stat label="Overdue" value={k.overdue} tone={k.overdue ? 'red' : 'slate'} />
            <Stat label="Blocked" value={k.blocked} tone={k.blocked ? 'amber' : 'slate'} />
            <Stat label="Done today" value={k.doneToday} tone="green" />
            <Stat label="Awaiting acknowledgement" value={k.awaitingAck} tone={k.awaitingAck ? 'amber' : 'slate'} />
          </div>

          <Card className="overflow-x-auto">
            <h2 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-900">Staff</h2>
            {data.staff.length === 0 ? (
              <EmptyState title="No active staff">Add your team on the Staff page.</EmptyState>
            ) : (
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="text-slate-500">
                  <tr>
                    <th className="px-4 py-2 font-medium">Name</th>
                    <th className="px-4 py-2 font-medium">Attendance</th>
                    <th className="px-4 py-2 text-right font-medium">Hours today</th>
                    <th className="px-4 py-2 text-right font-medium">Open</th>
                    <th className="px-4 py-2 text-right font-medium">Overdue</th>
                    <th className="px-4 py-2 text-right font-medium">Blocked</th>
                    <th className="px-4 py-2 text-right font-medium">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.staff.map((s) => (
                    <tr key={s._id}>
                      <td className="px-4 py-2.5">
                        <p className="font-medium text-slate-900">{s.name}</p>
                        <p className="text-xs text-slate-500">{s.email}</p>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1">
                          {STATE[s.today.state](s)}
                          {s.today.flags.map((f) => <Badge key={f} tone="amber">{f}</Badge>)}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{fmtDuration(s.today.minutes)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{s.stats.open}</td>
                      <td className={`px-4 py-2.5 text-right tabular-nums ${s.stats.overdue ? 'font-medium text-red-700' : ''}`}>{s.stats.overdue}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{s.stats.blocked}</td>
                      <td className="px-4 py-2.5 text-right font-medium tabular-nums">{fmtPoints(s.points)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
