import { useEffect, useState } from 'react';
import api, { errMsg, fieldErrors } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { Button, Field, Modal, inputCls } from './ui.jsx';
import { fmtDate, fmtPoints } from '../utils/format.js';

const QUICK = [-5, -2, -1, 1, 2, 5];

/** Adds a ledger entry. When `correctionOf` is set the entry explains and offsets an earlier one. */
export default function PointFormModal({ open, onClose, staff, date, task, correctionOf, onSaved }) {
  const toast = useToast();
  const [points, setPoints] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setPoints(correctionOf ? String(-correctionOf.points) : '');
      setReason('');
      setErrors({});
    }
  }, [open, correctionOf]);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      await api.post('/points', {
        staffId: staff._id,
        points: Number(points),
        reason,
        date,
        ...(task ? { taskId: task._id } : {}),
        ...(correctionOf ? { correctionOf: correctionOf._id } : {}),
      });
      toast.success('Points recorded');
      onSaved();
      onClose();
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={correctionOf ? 'Add a correction' : `Record points for ${staff?.name || ''}`}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {task && <p className="rounded bg-slate-100 px-3 py-2 text-sm text-slate-700">About the task: {task.title}</p>}
        {correctionOf && (
          <p className="rounded bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Corrects {fmtPoints(correctionOf.points)} from {fmtDate(correctionOf.date)}: {correctionOf.reason}. The original entry stays in the ledger.
          </p>
        )}
        <Field label="Points" error={errors.points} hint="Positive for good work, negative for problems. Whole numbers from -100 to 100.">
          <input type="number" step="1" className={inputCls} value={points} onChange={(e) => setPoints(e.target.value)} required />
        </Field>
        <div className="flex flex-wrap gap-1.5">
          {QUICK.map((q) => (
            <button key={q} type="button" onClick={() => setPoints(String(q))} className="rounded border border-slate-300 px-2 py-1 text-xs tabular-nums hover:bg-slate-50">
              {fmtPoints(q)}
            </button>
          ))}
        </div>
        <Field label={correctionOf ? 'Why this correction is needed' : 'Reason'} error={errors.reason}>
          <textarea rows={3} maxLength={500} className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} required />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>Record points</Button>
        </div>
      </form>
    </Modal>
  );
}
