import { useEffect, useState } from 'react';
import { ArrowRightLeft, Pencil, Plus, Power } from 'lucide-react';
import api, { errMsg, fieldErrors } from '../../services/api.js';
import useAsync from '../../hooks/useAsync.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Badge, Button, Card, EmptyState, ErrorBanner, Field, Modal, PageHeader, Spinner, inputCls } from '../../components/ui.jsx';
import { fmtPoints } from '../../utils/format.js';

function StaffFormModal({ open, person, onClose, onSaved }) {
  const toast = useToast();
  const editing = !!person;
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({ name: person?.name || '', email: person?.email || '', password: '' });
      setErrors({});
    }
  }, [open, person]);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const body = { name: form.name, email: form.email, ...(form.password ? { password: form.password } : {}) };
      if (editing) await api.put(`/staff/${person._id}`, body);
      else await api.post('/staff', body);
      toast.success(editing ? 'Staff details saved' : 'Staff account created');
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
    <Modal open={open} onClose={onClose} title={editing ? 'Edit staff member' : 'Add staff member'}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Name" error={errors.name}><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
        <Field label="Email" error={errors.email}><input type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></Field>
        <Field label={editing ? 'New password' : 'Password'} error={errors.password} hint={editing ? 'Leave blank to keep the current password.' : 'At least 8 characters. Share it with them privately.'}>
          <input type="password" autoComplete="new-password" className={inputCls} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required={!editing} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>{editing ? 'Save changes' : 'Create account'}</Button>
        </div>
      </form>
    </Modal>
  );
}

// Used both for "deactivate" (which must hand over open work) and for a plain reassignment.
function HandoverModal({ open, person, staff, mode, onClose, onSaved }) {
  const toast = useToast();
  const [target, setTarget] = useState('');
  const [saving, setSaving] = useState(false);
  const candidates = staff.filter((s) => s.isActive && s._id !== person?._id);
  const deactivating = mode === 'deactivate';
  const openCount = person?.stats.open || 0;

  useEffect(() => { if (open) setTarget(''); }, [open]);

  const submit = async () => {
    setSaving(true);
    try {
      if (deactivating) {
        await api.patch(`/staff/${person._id}/status`, { isActive: false, ...(openCount ? { reassignTo: target } : {}) });
        toast.success(`${person.name} can no longer sign in${openCount ? ' and their open tasks were reassigned' : ''}`);
      } else {
        const { data } = await api.post(`/staff/${person._id}/reassign`, { toStaffId: target });
        toast.success(`${data.reassigned} task${data.reassigned === 1 ? '' : 's'} reassigned`);
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  const needsTarget = !deactivating || openCount > 0;
  return (
    <Modal open={open} onClose={onClose} title={deactivating ? `Deactivate ${person?.name}` : `Reassign ${person?.name}'s open tasks`}>
      <div className="space-y-4">
        <p className="text-sm text-slate-600">
          {deactivating
            ? 'Their login stops working right away. Attendance history and points stay on record.'
            : 'Open tasks move to the person you pick and they are notified.'}
          {' '}{openCount > 0 ? `${openCount} open task${openCount === 1 ? '' : 's'} will be handed over.` : 'They have no open tasks.'}
        </p>
        {needsTarget && openCount > 0 && (
          <Field label="Hand open tasks to">
            <select className={inputCls} value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="" disabled>Choose an active teammate</option>
              {candidates.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.stats.open} open)</option>)}
            </select>
          </Field>
        )}
        {openCount > 0 && candidates.length === 0 && <p className="text-sm text-red-700">There is no other active staff member to take these tasks. Add one first.</p>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant={deactivating ? 'danger' : 'primary'} loading={saving} disabled={(openCount > 0 && !target) || (!deactivating && openCount === 0)} onClick={submit}>
            {deactivating ? 'Deactivate login' : 'Reassign tasks'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export default function Staff() {
  const toast = useToast();
  const { data, loading, error, reload, refresh } = useAsync(() => api.get('/staff').then((r) => r.data.staff), []);
  const [form, setForm] = useState({ open: false, person: null });
  const [handover, setHandover] = useState({ person: null, mode: 'deactivate' });

  const reactivate = async (person) => {
    try {
      await api.patch(`/staff/${person._id}/status`, { isActive: true });
      toast.success(`${person.name} can sign in again`);
      reload();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <>
      <PageHeader title="Staff" subtitle="Create logins, deactivate leavers and hand their open work to a teammate." actions={<Button onClick={() => setForm({ open: true, person: null })}><Plus className="h-4 w-4" /> Add staff</Button>} />
      <ErrorBanner message={error} onRetry={refresh} />
      {loading && !data && <Spinner />}
      {data && (data.length === 0 ? (
        <Card><EmptyState title="No staff yet">Add your first team member so you can assign them tasks.</EmptyState></Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {data.map((s) => (
            <Card key={s._id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">{s.name}</p>
                  <p className="truncate text-sm text-slate-500">{s.email}</p>
                </div>
                {s.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="slate">Deactivated</Badge>}
              </div>
              <dl className="mt-3 grid grid-cols-4 gap-2 text-center text-sm">
                {[['Open', s.stats.open], ['Overdue', s.stats.overdue], ['Blocked', s.stats.blocked], ['Points', fmtPoints(s.points)]].map(([label, value]) => (
                  <div key={label} className="rounded bg-slate-50 py-1.5">
                    <dd className="font-semibold tabular-nums text-slate-900">{value}</dd>
                    <dt className="text-xs text-slate-500">{label}</dt>
                  </div>
                ))}
              </dl>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => setForm({ open: true, person: s })}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                {s.isActive ? (
                  <>
                    <Button size="sm" variant="secondary" disabled={!s.stats.open} onClick={() => setHandover({ person: s, mode: 'reassign' })}><ArrowRightLeft className="h-3.5 w-3.5" /> Reassign tasks</Button>
                    <Button size="sm" variant="secondary" onClick={() => setHandover({ person: s, mode: 'deactivate' })}><Power className="h-3.5 w-3.5 text-red-600" /> Deactivate</Button>
                  </>
                ) : (
                  <Button size="sm" variant="secondary" onClick={() => reactivate(s)}><Power className="h-3.5 w-3.5" /> Reactivate</Button>
                )}
              </div>
              {!s.isActive && s.stats.open > 0 && <p className="mt-2 text-xs text-amber-700">{s.stats.open} open task(s) still assigned to this inactive login.</p>}
            </Card>
          ))}
        </div>
      ))}

      <StaffFormModal open={form.open} person={form.person} onClose={() => setForm({ open: false, person: null })} onSaved={reload} />
      <HandoverModal open={!!handover.person} person={handover.person} mode={handover.mode} staff={data || []} onClose={() => setHandover({ ...handover, person: null })} onSaved={reload} />
    </>
  );
}
