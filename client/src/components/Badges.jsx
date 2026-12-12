const PRIORITY = {
  P1: ['P1 Critical', 'bg-rose-100 text-rose-800 ring-rose-200'],
  P2: ['P2 High', 'bg-orange-100 text-orange-800 ring-orange-200'],
  P3: ['P3 Moderate', 'bg-amber-50 text-amber-800 ring-amber-200'],
  P4: ['P4 Low', 'bg-slate-100 text-slate-700 ring-slate-200'],
};
const STATUS = {
  open: ['Open', 'bg-sky-50 text-sky-800 ring-sky-200'],
  assigned: ['Assigned', 'bg-brand-50 text-brand-800 ring-brand-200'],
  reopened: ['Reopened', 'bg-violet-50 text-violet-800 ring-violet-200'],
  escalated: ['⚑ Escalated', 'bg-rose-50 text-rose-800 ring-rose-200'],
  resolved: ['✓ Resolved', 'bg-emerald-50 text-emerald-800 ring-emerald-200'],
};

const base = 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap';

export function PriorityBadge({ priority }) {
  const [label, cls] = PRIORITY[priority] ?? [priority, PRIORITY.P4[1]];
  return <span className={`${base} ${cls}`}>{label}</span>;
}

export function StatusBadge({ status }) {
  const [label, cls] = STATUS[status] ?? [status, STATUS.open[1]];
  return <span className={`${base} ${cls}`}>{label}</span>;
}

export function Tag({ children, className = 'bg-stone-100 text-slate-700 ring-stone-200' }) {
  return <span className={`${base} ${className}`}>{children}</span>;
}
