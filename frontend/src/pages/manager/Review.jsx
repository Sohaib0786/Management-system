import { useEffect, useState } from 'react';
import { AlertTriangle, Plus } from 'lucide-react';
import api from '../../services/api.js';
import useAsync from '../../hooks/useAsync.js';
import { Badge, Button, Card, EmptyState, ErrorBanner, PageHeader, Spinner, Stat, inputCls } from '../../components/ui.jsx';
import StaffPicker from '../../components/StaffPicker.jsx';
import PointsLedger from '../../components/PointsLedger.jsx';
import PointFormModal from '../../components/PointFormModal.jsx';
import { PhotoThumb } from '../../components/AuthImage.jsx';
import { PriorityBadge } from '../../components/TaskBadges.jsx';
import { fmtDate, fmtDuration, fmtPoints, fmtTime } from '../../utils/format.js';

const localToday = () => new Date().toLocaleDateString('en-CA');

export default function Review() {
  const staffList = useAsync(() => api.get('/staff').then((r) => r.data.staff), []);
  const [staffId, setStaffId] = useState('');
  const [date, setDate] = useState(localToday());
  const [pointForm, setPointForm] = useState(null); // { task?, correctionOf? }

  useEffect(() => {
    if (staffList.data?.length && !staffId) setStaffId(staffList.data[0]._id);
  }, [staffList.data, staffId]);

  const review = useAsync(() => (staffId ? api.get('/points/review', { params: { staffId, date } }).then((r) => r.data) : Promise.resolve(null)), [staffId, date]);
  const ledger = useAsync(() => (staffId ? api.get('/points', { params: { staffId } }).then((r) => r.data) : Promise.resolve(null)), [staffId]);

  const saved = () => {
    review.reload();
    ledger.reload();
  };
  const staff = staffList.data?.find((s) => s._id === staffId);
  const r = review.data;

  return (
    <>
      <PageHeader title="Review and points" subtitle="Check a day's completed work, then record positive or negative points with a reason." />
      <ErrorBanner message={staffList.error || review.error || ledger.error} onRetry={saved} />
      {staffList.loading && !staffList.data && <Spinner />}

      {staffList.data && staffList.data.length === 0 && <EmptyState title="No staff yet">Add staff before reviewing their work.</EmptyState>}
      {staffList.data && staffList.data.length > 0 && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end gap-3">
            <StaffPicker staff={staffList.data} value={staffId} onChange={setStaffId} />
            <label className="text-sm font-medium text-slate-700">
              Day
              <input type="date" className={`${inputCls} mt-1 w-44`} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
            </label>
            <Button onClick={() => setPointForm({})}><Plus className="h-4 w-4" /> Record points</Button>
          </div>

          {review.loading && !r && <Spinner />}
          {r && (
            <>
              <Card>
                <h2 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-900">Attendance on {fmtDate(r.date)}</h2>
                {!r.attendance ? (
                  <p className="px-4 py-4 text-sm text-slate-500">No check-in recorded for this day.</p>
                ) : (
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 text-sm">
                    {r.attendance.events.map((ev) => (
                      <span key={ev._id} className="inline-flex items-center gap-2">
                        <span className="text-slate-500">{ev.type === 'in' ? 'In' : 'Out'}</span>
                        <span className="tabular-nums">{fmtTime(ev.at)}</span>
                        <PhotoThumb name={ev.photo} label={ev.type === 'in' ? 'Check-in' : 'Check-out'} />
                      </span>
                    ))}
                    <span className="font-medium tabular-nums">{fmtDuration(r.attendance.minutes)}</span>
                    {r.attendance.flags.map((f) => <Badge key={f} tone="amber"><AlertTriangle className="h-3 w-3" />{f}</Badge>)}
                  </div>
                )}
              </Card>

              <Card>
                <h2 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-900">Completed work ({r.completed.length})</h2>
                {r.completed.length === 0 ? (
                  <p className="px-4 py-4 text-sm text-slate-500">Nothing was marked Done on this day.</p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {r.completed.map((t) => (
                      <li key={t._id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                        <div>
                          <p className="font-medium text-slate-900">{t.title}</p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <PriorityBadge priority={t.priority} /> Due {fmtDate(t.dueDate)} and finished at {fmtTime(t.completedAt)}
                            {t.completedLate && <Badge tone="red">Finished late</Badge>}
                          </p>
                        </div>
                        <Button size="sm" variant="secondary" onClick={() => setPointForm({ task: t })}>Record points</Button>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              {r.attendance?.carried?.length > 0 && (
                <Card>
                  <h2 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-900">Carried forward when closing the day ({r.attendance.carried.length})</h2>
                  <ul className="divide-y divide-slate-100">
                    {r.attendance.carried.map((c) => (
                      <li key={c.task?._id || String(c.task)} className="px-4 py-3 text-sm">
                        <p className="font-medium text-slate-900">{c.task?.title || 'Task removed'}</p>
                        <p className="text-slate-600">{c.reason || 'No reason given'}{c.nextStep ? `. Next step: ${c.nextStep}` : ''}</p>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </>
          )}

          {ledger.data && (
            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-slate-900">Points ledger for {staff?.name}</h2>
              </div>
              <div className="mb-4 grid gap-3 sm:grid-cols-3">
                <Stat label="Total" value={fmtPoints(ledger.data.totals.total)} tone={ledger.data.totals.total < 0 ? 'red' : 'teal'} />
                <Stat label="Positive" value={fmtPoints(ledger.data.totals.positive)} tone="green" />
                <Stat label="Negative" value={ledger.data.totals.negative} tone={ledger.data.totals.negative ? 'red' : 'slate'} />
              </div>
              <p className="mb-3 text-xs text-slate-500">The ledger is append-only. To fix a mistake, add a correction; the original stays visible.</p>
              <PointsLedger entries={ledger.data.entries} onCorrect={(entry) => setPointForm({ correctionOf: entry })} onChanged={saved} />
            </section>
          )}
        </div>
      )}

      <PointFormModal
        open={!!pointForm}
        staff={staff}
        date={date}
        task={pointForm?.task}
        correctionOf={pointForm?.correctionOf}
        onClose={() => setPointForm(null)}
        onSaved={saved}
      />
    </>
  );
}
