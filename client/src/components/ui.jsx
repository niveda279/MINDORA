import { useEffect, useRef } from 'react';
import { Loader2, X, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';

const cx = (...c) => c.filter(Boolean).join(' ');
export { cx };

const VARIANTS = {
  primary: 'bg-royal text-white hover:bg-royal-dark shadow-sm',
  secondary: 'bg-white text-navy-950 border border-slate-200 hover:border-royal/40 hover:bg-ice/60',
  ghost: 'text-navy-800 hover:bg-ice',
  urgent: 'bg-coral text-navy-950 hover:bg-[#f86060] shadow-sm font-semibold',
  danger: 'bg-white text-coral-ink border border-coral/40 hover:bg-coral/10',
  ai: 'bg-ai text-white hover:bg-ai-ink shadow-sm',
  dark: 'bg-white/10 text-white border border-white/20 hover:bg-white/20',
};

export function Button({ variant = 'primary', size = 'md', loading, icon: Icon, className, children, disabled, ...props }) {
  const sizes = { sm: 'h-8 px-3 text-sm gap-1.5', md: 'h-10 px-4 text-sm gap-2', lg: 'h-12 px-6 text-base gap-2' };
  return (
    <button
      className={cx(
        'inline-flex items-center justify-center rounded-xl font-medium transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50',
        sizes[size],
        VARIANTS[variant],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : Icon ? <Icon className="size-4" aria-hidden /> : null}
      {children}
    </button>
  );
}

export function Card({ className, children, as: Tag = 'div', ...props }) {
  return (
    <Tag className={cx('rounded-2xl border border-slate-200/80 bg-white shadow-card', className)} {...props}>
      {children}
    </Tag>
  );
}

export function CardHeader({ icon: Icon, iconClass = 'bg-ice text-royal', title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between gap-4 p-5 pb-0">
      <div className="flex items-start gap-3">
        {Icon && (
          <span className={cx('grid size-10 shrink-0 place-items-center rounded-xl', iconClass)}>
            <Icon className="size-5" aria-hidden />
          </span>
        )}
        <div>
          <h3 className="text-base font-semibold text-navy-950">{title}</h3>
          {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

const TONES = {
  neutral: 'bg-slate-100 text-slate-700',
  blue: 'bg-ice text-royal-dark',
  teal: 'bg-teal/12 text-teal-ink',
  green: 'bg-ok/12 text-ok-ink',
  amber: 'bg-warn/15 text-warn-ink',
  coral: 'bg-coral/15 text-coral-ink',
  purple: 'bg-ai/12 text-ai-ink',
  navy: 'bg-navy-950 text-white',
};

export function Badge({ tone = 'neutral', className, children, icon: Icon }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium', TONES[tone], className)}>
      {Icon && <Icon className="size-3" aria-hidden />}
      {children}
    </span>
  );
}

export const STATUS_TONE = { New: 'blue', Contacted: 'purple', 'In Progress': 'amber', Resolved: 'green' };
export function StatusBadge({ status }) {
  return <Badge tone={STATUS_TONE[status] || 'neutral'}>{status}</Badge>;
}

export function PriorityBadge({ priority }) {
  if (priority === 'urgent') return <Badge tone="coral">Urgent</Badge>;
  if (priority === 'high') return <Badge tone="amber">High</Badge>;
  return <Badge tone="neutral">Standard</Badge>;
}

export function AiBadge({ source }) {
  return source === 'ai' ? (
    <Badge tone="purple" icon={Sparkles}>AI-assisted · review before acting</Badge>
  ) : (
    <Badge tone="neutral">Template (AI not used)</Badge>
  );
}

export function Spinner({ label = 'Loading' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500" role="status">
      <Loader2 className="size-5 animate-spin text-royal" aria-hidden /> {label}…
    </div>
  );
}

export function ErrorNote({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-xl border border-coral/30 bg-coral/8 px-3 py-2 text-sm text-coral-ink">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> <span>{children}</span>
    </div>
  );
}

export function SuccessNote({ children }) {
  if (!children) return null;
  return (
    <div role="status" className="flex items-start gap-2 rounded-xl border border-ok/30 bg-ok/8 px-3 py-2 text-sm text-ok-ink">
      <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden /> <span>{children}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      {Icon && (
        <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-ice text-royal">
          <Icon className="size-6" aria-hidden />
        </span>
      )}
      <p className="font-display font-semibold text-navy-950">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-slate-500">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Field({ label, hint, error, children, id }) {
  return (
    <label className="block" htmlFor={id}>
      <span className="text-sm font-medium text-navy-900">{label}</span>
      {hint && <span className="mt-0.5 block text-xs text-slate-500">{hint}</span>}
      <div className="mt-1.5">{children}</div>
      {error && <span className="mt-1 block text-xs text-coral-ink">{error}</span>}
    </label>
  );
}

export const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy-950 placeholder:text-slate-400 focus:border-royal focus:ring-4 focus:ring-royal/15 focus:outline-none';

export function Modal({ open, onClose, title, children, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    ref.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx('max-h-[92vh] w-full animate-rise overflow-y-auto rounded-t-3xl bg-white shadow-lift outline-none sm:rounded-3xl', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-6 py-4 backdrop-blur">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Close">
            <X className="size-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, action, eyebrow }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="mb-1 text-xs font-semibold tracking-wider text-royal uppercase">{eyebrow}</p>}
        <h1 className="text-2xl font-bold text-navy-950 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Stat({ label, value, hint, tone = 'blue', icon: Icon }) {
  const ring = { blue: 'bg-ice text-royal', teal: 'bg-teal/12 text-teal-ink', amber: 'bg-warn/15 text-warn-ink', coral: 'bg-coral/15 text-coral-ink', purple: 'bg-ai/12 text-ai-ink', green: 'bg-ok/12 text-ok-ink' };
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{label}</p>
        {Icon && (
          <span className={cx('grid size-8 place-items-center rounded-lg', ring[tone])}>
            <Icon className="size-4" aria-hidden />
          </span>
        )}
      </div>
      <p className="mt-2 font-display text-3xl font-bold text-navy-950">{value ?? <Hidden />}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </Card>
  );
}

export function Hidden({ small }) {
  return (
    <span className={cx('inline-flex items-center rounded-md bg-slate-100 px-2 font-sans font-medium text-slate-500', small ? 'text-xs' : 'text-sm')} title="Hidden to protect privacy: fewer than 5 students">
      &lt;5 hidden
    </span>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="inline-flex rounded-xl bg-slate-100 p-1" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cx('rounded-lg px-3 py-1.5 text-sm font-medium transition', value === t.value ? 'bg-white text-navy-950 shadow-sm' : 'text-slate-500 hover:text-navy-950')}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
