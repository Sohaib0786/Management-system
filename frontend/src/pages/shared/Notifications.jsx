import { useState } from 'react';
import { BellRing, CheckCheck } from 'lucide-react';
import api, { errMsg } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { Badge, Button, Card, EmptyState, PageHeader, cx } from '../../components/ui.jsx';
import { fmtDateTime } from '../../utils/format.js';

export default function Notifications() {
  const { user } = useAuth();
  const toast = useToast();
  const { items, unread, refresh } = useNotifications();
  const [busyId, setBusyId] = useState(null);

  const markAll = async () => {
    await api.post('/notifications/read-all');
    refresh();
  };

  const markRead = async (n) => {
    if (n.readAt) return;
    await api.patch(`/notifications/${n._id}/read`).catch(() => {});
    refresh();
  };

  const acknowledge = async (n) => {
    setBusyId(n._id);
    try {
      await api.post(`/notifications/${n._id}/ack`);
      toast.success('Update acknowledged');
      refresh();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle={user.role === 'staff' ? 'Changes to your tasks need an acknowledgement so your manager knows you saw them.' : 'Status changes and acknowledgements from your team.'}
        actions={unread > 0 && <Button variant="secondary" size="sm" onClick={markAll}><CheckCheck className="h-4 w-4" /> Mark all read</Button>}
      />
      <Card>
        {items.length === 0 ? (
          <EmptyState title="Nothing yet">Updates about tasks and points will appear here.</EmptyState>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((n) => (
              <li key={n._id} onClick={() => markRead(n)} className={cx('flex items-start gap-3 px-4 py-3', !n.readAt && 'bg-teal-50/60')}>
                <BellRing className={cx('mt-0.5 h-4 w-4 shrink-0', n.requiresAck && !n.acknowledgedAt ? 'text-amber-600' : 'text-slate-400')} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-slate-900">{n.message}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{fmtDateTime(n.createdAt)}</p>
                </div>
                {n.requiresAck && (n.acknowledgedAt ? (
                  <Badge tone="green">Acknowledged</Badge>
                ) : user.role === 'staff' ? (
                  <Button size="sm" loading={busyId === n._id} onClick={(e) => { e.stopPropagation(); acknowledge(n); }}>Acknowledge</Button>
                ) : null)}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
