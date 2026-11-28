import { useState } from 'react';
import { CornerDownRight, Pencil } from 'lucide-react';
import api, { errMsg } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { Badge, Button, Card, EmptyState, cx, inputCls } from './ui.jsx';
import { fmtDate, fmtDateTime, fmtPoints } from '../utils/format.js';

function ResponseForm({ entryId, onSaved }) {
  const toast = useToast();
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSaving(true);
    try {
      await api.post(`/points/${entryId}/responses`, { message });
      setMessage('');
      onSaved();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-3 flex gap-2">
      <input className={inputCls} placeholder="Write a response" value={message} maxLength={500} onChange={(e) => setMessage(e.target.value)} aria-label="Write a response" />
      <Button type="submit" size="sm" variant="secondary" loading={saving}>Reply</Button>
    </form>
  );
}

/** Read-only ledger. Corrections are new entries, so there is deliberately no edit or delete here. */
export default function PointsLedger({ entries, onCorrect, onChanged }) {
  if (!entries.length) return <EmptyState title="No points recorded yet">Entries appear here once your manager reviews a day.</EmptyState>;

  return (
    <ul className="space-y-3">
      {entries.map((e) => (
        <li key={e._id}>
          <Card className="p-4">
            <div className="flex items-start gap-4">
              <p className={cx('w-14 shrink-0 text-2xl font-semibold tabular-nums', e.points > 0 ? 'text-emerald-700' : 'text-red-700')}>{fmtPoints(e.points)}</p>
              <div className="min-w-0 flex-1">
                <p className="text-slate-900">{e.reason}</p>
                <p className="mt-1 text-xs text-slate-500">
                  Recorded by {e.createdBy?.name || 'manager'} on {fmtDateTime(e.createdAt)} for {fmtDate(e.date)}
                  {e.task ? ` about "${e.task.title}"` : ''}
                </p>
                {e.correctionOf && (
                  <p className="mt-2 inline-flex items-start gap-1.5 rounded bg-slate-100 px-2 py-1 text-xs text-slate-700">
                    <Pencil className="mt-0.5 h-3 w-3 shrink-0" />
                    Corrects the entry of {fmtPoints(e.correctionOf.points)} on {fmtDate(e.correctionOf.date)}: {e.correctionOf.reason}
                  </p>
                )}
              </div>
              {onCorrect && (
                <Button size="sm" variant="ghost" onClick={() => onCorrect(e)}>Add correction</Button>
              )}
            </div>

            {e.responses.length > 0 && (
              <ul className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                {e.responses.map((r) => (
                  <li key={r._id} className="flex gap-2 text-sm">
                    <CornerDownRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <div>
                      <p className="text-slate-800">
                        <span className="font-medium">{r.user?.name}</span>{' '}
                        <Badge tone={r.user?.role === 'manager' ? 'teal' : 'slate'}>{r.user?.role}</Badge>
                      </p>
                      <p className="text-slate-700">{r.message}</p>
                      <p className="text-xs text-slate-500">{fmtDateTime(r.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <ResponseForm entryId={e._id} onSaved={onChanged} />
          </Card>
        </li>
      ))}
    </ul>
  );
}
