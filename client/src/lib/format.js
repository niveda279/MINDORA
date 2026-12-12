export function fmtDate(d, opts = {}) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...opts });
}

export function fmtDateTime(d) {
  if (!d) return '';
  return new Date(d).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function fmtDay(day, opts = {}) {
  if (!day) return '';
  const [y, m, dd] = day.split('-').map(Number);
  return new Date(y, m - 1, dd).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...opts });
}

export function timeAgo(d) {
  const ms = Date.now() - new Date(d).getTime();
  const abs = Math.abs(ms);
  const mins = Math.round(abs / 60000);
  const unit = mins < 60 ? `${mins} min` : mins < 60 * 48 ? `${Math.round(mins / 60)} h` : `${Math.round(mins / 1440)} days`;
  return ms >= 0 ? `${unit} ago` : `in ${unit}`;
}

export function hoursUntil(d) {
  return (new Date(d).getTime() - Date.now()) / 3600000;
}
