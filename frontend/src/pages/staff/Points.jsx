import api from '../../services/api.js';
import useAsync from '../../hooks/useAsync.js';
import PointsLedger from '../../components/PointsLedger.jsx';
import { ErrorBanner, PageHeader, Spinner, Stat } from '../../components/ui.jsx';
import { fmtPoints } from '../../utils/format.js';

export default function Points() {
  const { data, loading, error, reload, refresh } = useAsync(() => api.get('/points').then((r) => r.data), []);

  return (
    <>
      <PageHeader title="My points" subtitle="Every entry from your manager, with the reason. You can reply to any of them." />
      <ErrorBanner message={error} onRetry={refresh} />
      {loading && !data && <Spinner />}
      {data && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Total" value={fmtPoints(data.totals.total)} tone={data.totals.total < 0 ? 'red' : 'teal'} />
            <Stat label="Positive" value={fmtPoints(data.totals.positive)} tone="green" />
            <Stat label="Negative" value={data.totals.negative} tone={data.totals.negative ? 'red' : 'slate'} />
          </div>
          <PointsLedger entries={data.entries} onChanged={reload} />
        </div>
      )}
    </>
  );
}
