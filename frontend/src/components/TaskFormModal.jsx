import { useEffect, useState } from 'react';
import api, { errMsg, fieldErrors } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { Button, Field, Modal, inputCls } from './ui.jsx';
import { PRIORITIES, RECURRENCES, STATUSES } from './TaskBadges.jsx';

const blank = { title: '', description: '', assignedTo: '', dueDate: '', priority: 'Medium', recurrence: 'none', status: 'Todo', blockedReason: '' };

/** Create or edit a task. Staff are notified in the app of any change and asked to acknowledge it. */
export default function TaskFormModal({ open, task, staff, onClose, onSaved }) {
  const toast = useToast();
  const editing = !!task;
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(task ? { ...blank, ...task, assignedTo: task.assignedTo?._id || task.assignedTo, blockedReason: task.blockedReason || '' } : blank);
  }, [open, task]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const body = {
        title: form.title,
        description: form.description,
        assignedTo: form.assignedTo,
        dueDate: form.dueDate,
        priority: form.priority,
        recurrence: form.recurrence,
      };
      if (editing) {
        if (form.status !== task.status) {
          body.status = form.status;
          if (form.status === 'Blocked') body.blockedReason = form.blockedReason;
        }
        await api.put(`/tasks/${task._id}`, body);
        toast.success('Task updated. The assignee has been notified.');
      } else {
        await api.post('/tasks', body);
        toast.success('Task created and assigned');
      }
      onSaved();
      onClose();
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  const options = staff.filter((s) => s.isActive || s._id === form.assignedTo);

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit task' : 'New task'} wide>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Title" error={errors.title}>
          <input className={inputCls} value={form.title} maxLength={140} onChange={set('title')} required />
        </Field>
        <Field label="Description" error={errors.description}>
          <textarea rows={3} className={inputCls} value={form.description} maxLength={2000} onChange={set('description')} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Assign to" error={errors.assignedTo}>
            <select className={inputCls} value={form.assignedTo} onChange={set('assignedTo')} required>
              <option value="" disabled>Choose someone</option>
              {options.map((s) => <option key={s._id} value={s._id}>{s.name}{s.isActive ? '' : ' (inactive)'}</option>)}
            </select>
          </Field>
          <Field label="Due date" error={errors.dueDate}>
            <input type="date" className={inputCls} value={form.dueDate} onChange={set('dueDate')} required />
          </Field>
          <Field label="Priority" error={errors.priority}>
            <select className={inputCls} value={form.priority} onChange={set('priority')}>
              {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </Field>
          <Field label="Repeat" error={errors.recurrence} hint="A new copy is created when a repeating task is marked Done.">
            <select className={inputCls} value={form.recurrence} onChange={set('recurrence')}>
              {RECURRENCES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </Field>
          {editing && (
            <Field label="Status" error={errors.status}>
              <select className={inputCls} value={form.status} onChange={set('status')}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
          )}
          {editing && form.status === 'Blocked' && form.status !== task.status && (
            <Field label="Why is it blocked?" error={errors.blockedReason}>
              <input className={inputCls} value={form.blockedReason} maxLength={300} onChange={set('blockedReason')} />
            </Field>
          )}
        </div>
        {editing && <p className="text-xs text-slate-500">Original due date stays on record: {task.originalDueDate}.</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>{editing ? 'Save changes' : 'Create task'}</Button>
        </div>
      </form>
    </Modal>
  );
}
