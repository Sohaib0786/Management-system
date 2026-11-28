import { useEffect, useState } from 'react';
import { ArrowDownUp, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import api, { errMsg } from '../../services/api.js';
import useAsync from '../../hooks/useAsync.js';
import usePolling from '../../hooks/usePolling.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Badge, Button, Card, ConfirmModal, EmptyState, ErrorBanner, PageHeader, Spinner, inputCls } from '../../components/ui.jsx';
import { CarryTag, DueLabel, PRIORITIES, PriorityBadge, RepeatTag, STATUSES, StatusBadge } from '../../components/TaskBadges.jsx';
import TaskFormModal from '../../components/TaskFormModal.jsx';

const INITIAL = { status: '', priority: '', assignedTo: '', overdue: false, sort: 'asc', page: 1 };

export default function Tasks() {
  const toast = useToast();
  const [filters, setFilters] = useState(INITIAL);
  const [searchText, setSearchText] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchText.trim());
      setFilters((f) => ({ ...f, page: 1 }));
    }, 300);
    return () => clearTimeout(id);
  }, [searchText]);

  const staff = useAsync(() => api.get('/staff').then((r) => r.data.staff), []);
  const tasks = useAsync(() => {
    const params = { sort: filters.sort, page: filters.page, limit: 15 };
    ['status', 'priority', 'assignedTo'].forEach((k) => filters[k] && (params[k] = filters[k]));
    if (filters.overdue) params.overdue = 'true';
    if (search) params.search = search;
    return api.get('/tasks', { params }).then((r) => r.data);
  }, [filters, search]);
  usePolling(tasks.reload, 30000);

  const setFilter = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value, page: 1 }));

  const remove = async () => {
    setDeleteBusy(true);
    try {
      await api.delete(`/tasks/${deleting._id}`);
      toast.success('Task deleted');
      setDeleting(null);
      tasks.reload();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setDeleteBusy(false);
    }
  };

  const d = tasks.data;
  const staffList = staff.data || [];

  return (
    <>
      <PageHeader
        title="Tasks"
        subtitle="Assign work, adjust priority or due dates mid-task, and watch what carries forward."
        actions={<Button onClick={() => setCreating(true)} disabled={!staffList.some((s) => s.isActive)}><Plus className="h-4 w-4" /> New task</Button>}
      />

      <Card className="mb-4 p-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input className={`${inputCls} pl-9`} placeholder="Search tasks" value={searchText} onChange={(e) => setSearchText(e.target.value)} aria-label="Search tasks" />
          </div>
          <select className={inputCls} value={filters.assignedTo} onChange={setFilter('assignedTo')} aria-label="Filter by staff member">
            <option value="">All staff</option>
            {staffList.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
          <select className={inputCls} value={filters.status} onChange={setFilter('status')} aria-label="Filter by status">
            <option value="">Any status</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select className={inputCls} value={filters.priority} onChange={setFilter('priority')} aria-label="Filter by priority">
            <option value="">Any priority</option>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={filters.overdue} onChange={setFilter('overdue')} /> Overdue only
          </label>
        </div>
      </Card>

      <ErrorBanner message={tasks.error} onRetry={tasks.refresh} />
      {tasks.loading && !d && <Spinner />}

      {d && (
        <Card className="overflow-x-auto">
          {d.items.length === 0 ? (
            <EmptyState title="No tasks match">Change the filters, or create a task to get started.</EmptyState>
          ) : (
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="text-slate-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Task</th>
                  <th className="px-4 py-2 font-medium">Assigned to</th>
                  <th className="px-4 py-2 font-medium">Priority</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">
                    <button className="inline-flex items-center gap-1 font-medium" onClick={() => setFilters((f) => ({ ...f, sort: f.sort === 'asc' ? 'desc' : 'asc' }))}>
                      Due date <ArrowDownUp className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="px-4 py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {d.items.map((t) => (
                  <tr key={t._id} className="align-top">
                    <td className="max-w-xs px-4 py-3">
                      <p className="font-medium text-slate-900">{t.title}</p>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1"><CarryTag task={t} /><RepeatTag recurrence={t.recurrence} /></div>
                      {t.status === 'Blocked' && t.blockedReason && <p className="mt-1 text-xs text-red-700">Blocked: {t.blockedReason}</p>}
                      {t.pendingAck && <Badge tone="amber" className="mt-1">Awaiting acknowledgement</Badge>}
                    </td>
                    <td className="px-4 py-3">
                      {t.assignedTo?.name}
                      {t.assignedTo && !t.assignedTo.isActive && <span className="block text-xs text-amber-700">Inactive login</span>}
                    </td>
                    <td className="px-4 py-3"><PriorityBadge priority={t.priority} /></td>
                    <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                    <td className="px-4 py-3"><DueLabel task={t} /></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => setEditing(t)} aria-label={`Edit ${t.title}`}><Pencil className="h-4 w-4" /></Button>
                        <Button size="sm" variant="ghost" onClick={() => setDeleting(t)} aria-label={`Delete ${t.title}`}><Trash2 className="h-4 w-4 text-red-600" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2.5 text-sm text-slate-600">
            <span>{d.total} task{d.total === 1 ? '' : 's'}</span>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" disabled={d.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</Button>
              <span className="tabular-nums">Page {d.page} of {d.pages}</span>
              <Button size="sm" variant="secondary" disabled={d.page >= d.pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</Button>
            </div>
          </div>
        </Card>
      )}

      <TaskFormModal open={creating || !!editing} task={editing} staff={staffList} onClose={() => { setCreating(false); setEditing(null); }} onSaved={() => { tasks.reload(); staff.reload(); }} />
      <ConfirmModal open={!!deleting} title="Delete this task?" message={deleting ? `"${deleting.title}" will be removed for everyone. This cannot be undone.` : ''} confirmLabel="Delete task" loading={deleteBusy} onConfirm={remove} onClose={() => setDeleting(null)} />
    </>
  );
}
