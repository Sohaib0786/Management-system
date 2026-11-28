import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import ProtectedRoute, { homeFor } from './components/ProtectedRoute.jsx';
import AppLayout from './layouts/AppLayout.jsx';
import { Spinner } from './components/ui.jsx';
import Login from './pages/Login.jsx';
import Notifications from './pages/shared/Notifications.jsx';
import ManagerDashboard from './pages/manager/Dashboard.jsx';
import ManagerTasks from './pages/manager/Tasks.jsx';
import ManagerStaff from './pages/manager/Staff.jsx';
import ManagerAttendance from './pages/manager/Attendance.jsx';
import ManagerReview from './pages/manager/Review.jsx';
import StaffToday from './pages/staff/Today.jsx';
import StaffHours from './pages/staff/Hours.jsx';
import StaffPoints from './pages/staff/Points.jsx';

function Home() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return <Navigate to={user ? homeFor(user) : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Home />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/notifications" element={<Notifications />} />

          <Route element={<ProtectedRoute role="manager" />}>
            <Route path="/manager" element={<ManagerDashboard />} />
            <Route path="/manager/tasks" element={<ManagerTasks />} />
            <Route path="/manager/staff" element={<ManagerStaff />} />
            <Route path="/manager/attendance" element={<ManagerAttendance />} />
            <Route path="/manager/review" element={<ManagerReview />} />
          </Route>

          <Route element={<ProtectedRoute role="staff" />}>
            <Route path="/today" element={<StaffToday />} />
            <Route path="/hours" element={<StaffHours />} />
            <Route path="/points" element={<StaffPoints />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Home />} />
    </Routes>
  );
}
