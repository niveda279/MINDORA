import { MOODS } from '../lib/constants.js';
import { cx } from './ui.jsx';

export function EmojiMoodPicker({ value, onChange, size = 'lg', dark }) {
  return (
    <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="How are you feeling today?">
      {MOODS.map((m) => {
        const active = value === m.value;
        return (
          <button
            key={m.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(m.value)}
            className={cx(
              'group flex flex-col items-center gap-1 rounded-2xl border-2 px-1 py-3 transition-all duration-200',
              active ? 'scale-105 shadow-lift' : 'hover:-translate-y-0.5',
              dark
                ? active ? 'border-white bg-white/15' : 'border-white/10 bg-white/5 hover:bg-white/10'
                : active ? 'border-royal bg-ice' : 'border-slate-200 bg-white hover:border-royal/40',
            )}
            style={active ? { boxShadow: `0 8px 24px ${m.color}55` } : undefined}
          >
            <span className={cx('transition-transform group-hover:scale-110', size === 'lg' ? 'text-4xl' : 'text-3xl', active && 'scale-110')} aria-hidden>
              {m.emoji}
            </span>
            <span className={cx('text-xs font-medium', dark ? 'text-white/80' : 'text-slate-600')}>{m.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function ScaleInput({ label, low, high, value, onChange, color = '#2563EB', icon: Icon, dark }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className={cx('flex items-center gap-2 text-sm font-medium', dark ? 'text-white' : 'text-navy-900')}>
          {Icon && <Icon className="size-4" style={{ color }} aria-hidden />}
          {label}
        </span>
        <span className={cx('text-xs', dark ? 'text-white/60' : 'text-slate-500')}>
          {value ? `${value}/5` : 'Not set'}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${label} ${n} of 5`}
            onClick={() => onChange(n)}
            className={cx(
              'h-9 rounded-lg text-sm font-semibold transition-all',
              value && n <= value ? 'text-white' : dark ? 'bg-white/10 text-white/60 hover:bg-white/20' : 'bg-slate-100 text-slate-500 hover:bg-slate-200',
            )}
            style={value && n <= value ? { backgroundColor: color, opacity: 0.45 + (n / 5) * 0.55 } : undefined}
          >
            {n}
          </button>
        ))}
      </div>
      <div className={cx('mt-1 flex justify-between text-[11px]', dark ? 'text-white/50' : 'text-slate-400')}>
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </div>
  );
}
