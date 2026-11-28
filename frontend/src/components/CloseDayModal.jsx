import { useEffect, useState } from 'react';
import api, { errMsg } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { Button, Modal, inputCls } from './ui.jsx';
import CameraCapture from './CameraCapture.jsx';
import { CarryTag, DueLabel, StatusBadge } from './TaskBadges.jsx';

/** Shows every open task, lets staff leave a carry-forward note, then checks out. */
export default function CloseDayModal({ open, tasks, onClose, onDone }) {
  const toast = useToast();
  const [notes, setNotes] = useState({});
  const [photo, setPhoto] = useState(null);
  const [withPhoto, setWithPhoto] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setNotes({});
      setPhoto(null);
      setWithPhoto(false);
    }
  }, [open]);

  const setNote = (id, key, value) => setNotes((n) => ({ ...n, [id]: { ...n[id], [key]: value } }));

  const submit = async () => {
    const payload = tasks
      .filter((t) => notes[t._id]?.reason?.trim() || notes[t._id]?.nextStep?.trim())
      .map((t) => ({ taskId: t._id, reason: notes[t._id].reason?.trim() || '', nextStep: notes[t._id].nextStep?.trim() || '' }));
    const form = new FormData();
    form.append('notes', JSON.stringify(payload));
    if (photo) form.append('photo', photo);

    setSaving(true);
    try {
      const { data } = await api.post('/attendance/check-out', form);
      toast.success(data.carriedForward ? `Checked out. ${data.carriedForward} open task${data.carriedForward > 1 ? 's' : ''} carried forward.` : 'Checked out. Everything is done for today.');
      onDone();
      onClose();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Close your day" wide>
      {tasks.length === 0 ? (
        <p className="text-sm text-slate-600">You have no open tasks. Nice work.</p>
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-600">
            These tasks are still open. They stay on your list and show up first tomorrow. Add a short note so you (and your manager) know where you left off. Notes are optional.
          </p>
          <ul className="space-y-4">
            {tasks.map((t) => (
              <li key={t._id} className="rounded-md border border-slate-200 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-slate-900">{t.title}</p>
                  <StatusBadge status={t.status} />
                </div>
                <div className="mt-1 flex flex-wrap gap-x-4"><DueLabel task={t} /><CarryTag task={t} /></div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <input className={inputCls} placeholder="Why is it unfinished?" maxLength={300} value={notes[t._id]?.reason || ''} onChange={(e) => setNote(t._id, 'reason', e.target.value)} aria-label={`Reason for ${t.title}`} />
                  <input className={inputCls} placeholder="Next step" maxLength={300} value={notes[t._id]?.nextStep || ''} onChange={(e) => setNote(t._id, 'nextStep', e.target.value)} aria-label={`Next step for ${t.title}`} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-4">
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={withPhoto} onChange={(e) => { setWithPhoto(e.target.checked); if (!e.target.checked) setPhoto(null); }} />
          Add a check-out photo (optional)
        </label>
        {withPhoto && <div className="mt-2"><CameraCapture onChange={setPhoto} /></div>}
      </div>

      <p className="mt-4 text-xs text-slate-500">Your check-out time is saved even if work remains.</p>
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>Keep working</Button>
        <Button onClick={submit} loading={saving} disabled={withPhoto && !photo}>Check out</Button>
      </div>
    </Modal>
  );
}
