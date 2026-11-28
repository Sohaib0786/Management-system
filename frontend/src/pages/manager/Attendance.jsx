import { useEffect, useState } from 'react';
import api from '../../services/api.js';
import useAsync from '../../hooks/useAsync.js';
import HoursReport from '../../components/HoursReport.jsx';
import StaffPicker from '../../components/StaffPicker.jsx';
import { EmptyState, ErrorBanner, PageHeader, Spinner } from '../../components/ui.jsx';

export default function Attendance() {
  const { data: staff, loading, error, refresh } = useAsync(() => api.get('/staff').then((r) => r.data.staff), []);
  const [staffId, setStaffId] = useState('');

  useEffect(() => {
    if (staff?.length && !staffId) setStaffId(staff[0]._id);
  }, [staff, staffId]);

  return (
    <>
      <PageHeader title="Attendance" subtitle="Check-in photos, daily durations, weekly and monthly totals, and missing punches." />
      <ErrorBanner message={error} onRetry={refresh} />
      {loading && !staff && <Spinner />}
      {staff && (staff.length === 0 ? (
        <EmptyState title="No staff yet" />
      ) : (
        <div className="space-y-4">
          <StaffPicker staff={staff} value={staffId} onChange={setStaffId} />
          {staffId && <HoursReport userId={staffId} />}
        </div>
      ))}
    </>
  );
}
