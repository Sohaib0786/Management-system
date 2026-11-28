import { useState } from 'react';
import api from '../../services/api.js';
import useAsync from '../../hooks/useAsync.js';
import usePolling from '../../hooks/usePolling.js';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { Card, EmptyState, ErrorBanner, PageHeader, Spinner } from '../../components/ui.jsx';
import AttendanceCard from '../../components/AttendanceCard.jsx';
import StaffTaskCard from '../../components/StaffTaskCard.jsx';
import CloseDayModal from '../../components/CloseDayModal.jsx';
import { fmtDate } from '../../utils/format.js';

function Section({ title, hint, tasks, onChanged }) {
  if (!tasks.length) return null;
  return (
    <section>
      <h2 className="text-sm font-semibold text-slate-900">{title} <span className="font-normal text-slate-500">({tasks.length})</span></h2>
      {hint && <p className="mb-2 text-sm text-slate-500">{hint}</p>}
      <div className="mt-2 space-y-3">{tasks.map((t) => <StaffTaskCard key={t._id} task={t} onChanged={onChanged} />)}</div>
    </section>
  );
}

export default function Today() {
  const { refresh: refreshNotifications } = useNotifications();
  const att = useAsync(() => api.get('/attendance/today').then((r) => r.data), []);
  const plan = useAsync(() => api.get('/tasks/my/plan').then((r) => r.data), []);
  const [closing, setClosing] = useState(false);

  const reloadAll = () => {
    att.reload();
    plan.reload();
    refreshNotifications();
  };
  usePolling(() => {
    att.reload();
    plan.reload();
  }, 20000);

  if ((att.loading && !att.data) || (plan.loading && !plan.data)) return <Spinner />;
  const p = plan.data;
  const openWork = p ? [...p.overdue, ...p.dueToday, ...p.ongoing] : [];
  const nothing = p && !openWork.length && !p.upcoming.length && !p.doneToday.length;

  return (
    <>
      <PageHeader title="My day" subtitle={p ? fmtDate(p.date) : ''} />
      <div className="space-y-6">
        <ErrorBanner message={att.error || plan.error} onRetry={reloadAll} />
        {att.data && <AttendanceCard att={att.data} onChanged={reloadAll} onCloseDay={() => setClosing(true)} />}

        {p && (
          <>
            <Section title="Carried forward and overdue" hint="Unfinished work from earlier days. Start here." tasks={p.overdue} onChanged={reloadAll} />
            <Section title="Due today" tasks={p.dueToday} onChanged={reloadAll} />
            <Section title="In progress or blocked, due later" tasks={p.ongoing} onChanged={reloadAll} />
            <Section title="Coming up" tasks={p.upcoming} onChanged={reloadAll} />
            <Section title="Done today" tasks={p.doneToday} onChanged={reloadAll} />
            {nothing && (
              <Card><EmptyState title="No tasks yet">Your manager has not assigned you anything. New tasks show up here with a notification.</EmptyState></Card>
            )}
          </>
        )}
      </div>
      <CloseDayModal open={closing} tasks={openWork} onClose={() => setClosing(false)} onDone={reloadAll} />
    </>
  );
}
