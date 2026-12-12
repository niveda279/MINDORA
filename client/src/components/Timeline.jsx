import { AlertTriangle, CalendarClock, CheckCircle2, MessageCircle, PhoneCall, RotateCcw, Send, Star, ArrowUpRight, LifeBuoy, ShieldCheck, Undo2, Activity } from 'lucide-react';
import { fmtDateTime } from '../lib/format.js';

const ICONS = {
  requested: Send,
  urgent: LifeBuoy,
  contacted: PhoneCall,
  interaction: MessageCircle,
  followup: CalendarClock,
  appointment: CalendarClock,
  status: Activity,
  resolved: CheckCircle2,
  feedback: Star,
  reopened: RotateCcw,
  escalated: ArrowUpRight,
  'signal-review': ShieldCheck,
  withdrawn: Undo2,
  response: CheckCircle2,
};
const TONES = {
  urgent: 'bg-coral/15 text-coral-ink',
  escalated: 'bg-warn/15 text-warn-ink',
  resolved: 'bg-ok/15 text-ok-ink',
  feedback: 'bg-ai/12 text-ai-ink',
};

export function Timeline({ items = [] }) {
  if (!items.length) return <p className="text-sm text-slate-500">Nothing has happened yet.</p>;
  const sorted = [...items].sort((a, b) => new Date(a.at) - new Date(b.at));
  return (
    <ol className="relative space-y-4 before:absolute before:top-2 before:bottom-2 before:left-[15px] before:w-px before:bg-slate-200">
      {sorted.map((t, i) => {
        const Icon = ICONS[t.type] || AlertTriangle;
        return (
          <li key={`${t.at}-${i}`} className="relative flex gap-3">
            <span className={`relative z-10 grid size-8 shrink-0 place-items-center rounded-full ring-4 ring-white ${TONES[t.type] || 'bg-ice text-royal'}`}>
              <Icon className="size-4" aria-hidden />
            </span>
            <div className="pt-1">
              <p className="text-sm text-navy-950">{t.text}</p>
              <p className="text-xs text-slate-500">{fmtDateTime(t.at)}{t.actorName && t.actorRole !== 'system' ? ` · ${t.actorName}` : ''}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
