import { useState } from 'react';
import { BellRing } from 'lucide-react';
import api, { errMsg } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { Button, Card, cx, inputCls } from './ui.jsx';
import { CarryTag, DueLabel, PriorityBadge, RepeatTag, STATUSES, StatusBadge } from './TaskBadges.jsx';

/** One task in the staff member's day: status control, carry-forward history and unacknowledged manager changes. */
export default function StaffTaskCard({ task, onChanged }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [blocking, setBlocking] = useState(false);
  const [reason, setReason] = useState('');
  const lastNote = task.carryNotes?.[task.carryNotes.length - 1];

  const setStatus = async (status, blockedReason) => {
    setBusy(true);
    try {
      await api.patch(`/tasks/${task._id}/status`, { status, ...(blockedReason ? { blockedReason } : {}) });
      setBlocking(false);
      setReason('');
      onChanged();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const acknowledge = async () => {
    setBusy(true);
    try {
      await Promise.all(task.pendingChanges.map((c) => api.post(`/notifications/${c._id}/ack`)));
      toast.success('Update acknowledged');
      onChanged();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const pick = (status) => {
    if (status === task.status && status !== 'Blocked') return;
    if (status === 'Blocked') setBlocking(true);
    else setStatus(status);
  };

  return (
    <Card className={cx('p-4', task.isOverdue && 'border-l-4 border-l-red-500')}>
      {task.pendingAck && (
        <div className="mb-3 rounded-md border border-amber-300 bg-amber-50 p-3" role="alert">
          <p className="flex items-center gap-2 text-sm font-medium text-amber-900"><BellRing className="h-4 w-4" /> Your manager changed this task</p>
          <ul className="mt-1 space-y-0.5 text-sm text-amber-900">
            {task.pendingChanges.map((c) => <li key={c._id}>{c.message}</li>)}
          </ul>
          <Button size="sm" className="mt-2" loading={busy} onClick={acknowledge}>Acknowledge</Button>
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-medium text-slate-900">{task.title}</h3>
        <div className="flex items-center gap-1.5"><PriorityBadge priority={task.priority} /><StatusBadge status={task.status} /></div>
      </div>
      {task.description && <p className="mt-1 line-clamp-3 text-sm text-slate-600">{task.description}</p>}

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        <DueLabel task={task} />
        <CarryTag task={task} />
        <RepeatTag recurrence={task.recurrence} />
      </div>

      {task.status === 'Blocked' && task.blockedReason && <p className="mt-2 text-sm text-red-700">Blocked: {task.blockedReason}</p>}
      {lastNote && task.status !== 'Done' && (
        <p className="mt-2 rounded bg-slate-50 px-3 py-2 text-sm text-slate-700">
          Last carry-forward note{lastNote.reason ? `: ${lastNote.reason}` : ''}
          {lastNote.nextStep ? ` Next step: ${lastNote.nextStep}` : ''}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Change status">
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            disabled={busy}
            aria-pressed={task.status === s}
            onClick={() => pick(s)}
            className={cx(
              'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-60',
              task.status === s ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            )}
          >
            {s}
          </button>
        ))}
      </div>

      {blocking && (
        <form
          className="mt-3 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (reason.trim()) setStatus('Blocked', reason.trim());
          }}
        >
          <input autoFocus className={inputCls} placeholder="What is blocking you?" value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} aria-label="Reason for blocked" />
          <div className="flex gap-2">
            <Button type="submit" size="sm" loading={busy} disabled={!reason.trim()}>Mark blocked</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setBlocking(false)}>Cancel</Button>
          </div>
        </form>
      )}
    </Card>
  );
}
