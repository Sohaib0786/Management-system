import HoursReport from '../../components/HoursReport.jsx';
import { PageHeader } from '../../components/ui.jsx';

export default function Hours() {
  return (
    <>
      <PageHeader title="My hours" subtitle="Calculated from your paired check-in and check-out times." />
      <HoursReport />
    </>
  );
}
