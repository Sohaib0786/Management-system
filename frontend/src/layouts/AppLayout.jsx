import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Award, Bell, CalendarCheck, ClipboardCheck, Clock, LayoutDashboard, ListChecks, LogOut, Menu, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { NotificationProvider, useNotifications } from '../context/NotificationContext.jsx';
import { cx } from '../components/ui.jsx';

const NAV = {
  manager: [
    { to: '/manager', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/manager/tasks', label: 'Tasks', icon: ListChecks },
    { to: '/manager/staff', label: 'Staff', icon: Users },
    { to: '/manager/attendance', label: 'Attendance', icon: Clock },
    { to: '/manager/review', label: 'Review and points', icon: ClipboardCheck },
    { to: '/notifications', label: 'Notifications', icon: Bell, badge: true },
  ],
  staff: [
    { to: '/today', label: 'My day', icon: CalendarCheck },
    { to: '/hours', label: 'My hours', icon: Clock },
    { to: '/points', label: 'My points', icon: Award },
    { to: '/notifications', label: 'Notifications', icon: Bell, badge: true },
  ],
};

function Sidebar({ onNavigate }) {
  const { user, logout } = useAuth();
  const { unread, pendingAck } = useNotifications();

  return (
    <div className="flex h-full flex-col bg-ink-900 text-ink-300">
      <div className="px-5 py-5">
        <p className="text-lg font-semibold tracking-tight text-white">Dayline</p>
        <p className="text-xs text-ink-300">Check in, work, close the day</p>
      </div>
      <nav className="flex-1 space-y-0.5 px-3">
        {NAV[user.role].map(({ to, label, icon: Icon, end, badge }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cx(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                isActive ? 'bg-ink-700 text-white' : 'hover:bg-ink-800 hover:text-white'
              )
            }
          >
            <Icon className="h-4 w-4" />
            <span className="flex-1">{label}</span>
            {badge && (unread > 0 || pendingAck > 0) && (
              <span className={cx('rounded-full px-1.5 text-xs font-semibold', pendingAck > 0 ? 'bg-amber-400 text-ink-950' : 'bg-teal-500 text-ink-950')}>
                {pendingAck > 0 ? pendingAck : unread}
              </span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-ink-700 p-4">
        <p className="truncate text-sm font-medium text-white">{user.name}</p>
        <p className="truncate text-xs capitalize text-ink-300">{user.role}</p>
        <button onClick={logout} className="mt-3 flex items-center gap-2 text-sm text-ink-300 hover:text-white">
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const [open, setOpen] = useState(false);

  return (
    <NotificationProvider>
      <div className="min-h-screen lg:pl-64">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
          <Sidebar />
        </aside>

        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded p-1 text-slate-700 hover:bg-slate-100">
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-semibold text-slate-900">Dayline</span>
        </header>

        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-ink-950/50" onClick={() => setOpen(false)} />
            <aside className="absolute inset-y-0 left-0 w-64">
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-4 text-ink-300">
                <X className="h-5 w-5" />
              </button>
              <Sidebar onNavigate={() => setOpen(false)} />
            </aside>
          </div>
        )}

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>
    </NotificationProvider>
  );
}
