const parseKey = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const fmtDate = (key) =>
  key ? parseKey(key).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const fmtDay = (key) =>
  key ? parseKey(key).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }) : '';

export const fmtTime = (iso) =>
  iso ? new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '';

export const fmtDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';

export const fmtDuration = (minutes = 0) => `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;

export const fmtPoints = (n) => (n > 0 ? `+${n}` : String(n));
export const currentMonth = () => new Date().toISOString().slice(0, 7);
