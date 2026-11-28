import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import api from '../services/api.js';
import useAsync from '../hooks/useAsync.js';
import { Badge, Card, EmptyState, ErrorBanner, Spinner, Stat, inputCls } from './ui.jsx';
import { PhotoThumb } from './AuthImage.jsx';
import { currentMonth, fmtDate, fmtDay, fmtDuration, fmtTime } from '../utils/format.js';

/** Daily durations, weekly and monthly totals and missing-punch flags. `userId` is for the manager's view. */
export default function HoursReport({ userId }) {
  const [month, setMonth] = useState(currentMonth());
  const { data, loading, error, refresh } = useAsync(
    () => api.get('/attendance/hours', { params: { month, ...(userId ? { userId } : {}) } }).then((r) => r.data),
    [month, userId]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium text-slate-700">
          Month
          <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className={`${inputCls} mt-1 w-44`} />
        </label>
      </div>

      <ErrorBanner message={error} onRetry={refresh} />
      {loading && !data && <Spinner />}

      {data && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Month total" value={fmtDuration(data.monthMinutes)} tone="teal" />
            <Stat label="Days worked" value={data.days.filter((d) => d.minutes > 0).length} />
            <Stat label="Days with a missing punch" value={data.missingPunchDays} tone={data.missingPunchDays ? 'amber' : 'slate'} />
          </div>

          <Card>
            <h2 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-900">Weekly totals</h2>
            {data.weeks.length === 0 ? (
              <EmptyState title="No hours recorded">Weekly totals appear once there are check-ins this month.</EmptyState>
            ) : (
              <ul className="divide-y divide-slate-100">
                {data.weeks.map((w) => (
                  <li key={w.weekStart} className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className="text-slate-600">{fmtDate(w.weekStart)} to {fmtDate(w.weekEnd)}</span>
                    <span className="font-medium tabular-nums text-slate-900">{fmtDuration(w.minutes)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="overflow-x-auto">
            <h2 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-900">Daily detail</h2>
            {data.days.length === 0 ? (
              <EmptyState title="Nothing for this month" />
            ) : (
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="text-slate-500">
                  <tr>
                    <th className="px-4 py-2 font-medium">Day</th>
                    <th className="px-4 py-2 font-medium">Punches</th>
                    <th className="px-4 py-2 text-right font-medium">Duration</th>
                    <th className="px-4 py-2 font-medium">Flags</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.days.map((d) => (
                    <tr key={d.date} className={d.flags.length ? 'bg-amber-50/60' : ''}>
                      <td className="whitespace-nowrap px-4 py-2.5 font-medium text-slate-800">{fmtDay(d.date)}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-x-4 gap-y-1">
                          {d.events.map((ev) => (
                            <span key={ev._id} className="inline-flex items-center gap-1.5 text-slate-700">
                              <span className="text-xs text-slate-500">{ev.type === 'in' ? 'In' : 'Out'}</span>
                              <span className="tabular-nums">{fmtTime(ev.at)}</span>
                              <PhotoThumb name={ev.photo} label={ev.type === 'in' ? 'Check-in' : 'Check-out'} />
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-medium tabular-nums">{fmtDuration(d.minutes)}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1">
                          {d.inProgress && <Badge tone="teal">On the clock</Badge>}
                          {d.flags.map((f) => (
                            <Badge key={f} tone="amber"><AlertTriangle className="h-3 w-3" />{f}</Badge>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
          <p className="text-xs text-slate-500">Weekly totals run Monday to Sunday and can include days outside the selected month. Unpaired punches are flagged and not counted.</p>
        </>
      )}
    </div>
  );
}
