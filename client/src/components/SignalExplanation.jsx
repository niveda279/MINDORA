import { AlertTriangle, CalendarRange, Info, ArrowRight, ShieldCheck } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge } from './ui.jsx';
import { NEED_LABELS } from '../lib/constants.js';
import { fmtDay } from '../lib/format.js';

/** Explains a signal: contributing indicators, comparison period, next step. Never diagnostic. */
export function SignalExplanation({ signal, compact, audience = 'student' }) {
  if (!signal) return null;
  const staff = audience === 'staff';
  const voice = (t) => (staff ? t.replace(/\byour\b/g, 'their').replace(/\bYour\b/g, 'Their') : t);
  const c = signal.comparison || {};
  const indicators = (signal.indicators || []).filter((i) => i.flagged || !compact);
  const data = (signal.indicators || []).map((i) => ({ name: i.label, Usual: i.baselineMean, Recent: i.recentMean, flagged: i.flagged }));
  const elevated = signal.level === 'elevated';
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={elevated ? 'coral' : 'amber'} icon={AlertTriangle}>
          {elevated ? 'Several changes for several days' : 'Worth paying attention to'}
        </Badge>
        {(signal.needs || []).map((n) => (
          <Badge key={n} tone="blue">{NEED_LABELS[n] || n}</Badge>
        ))}
        {signal.review?.decision && (
          <Badge tone={signal.review.decision === 'confirmed' ? 'green' : 'neutral'} icon={ShieldCheck}>
            {signal.review.decision === 'confirmed' ? (staff ? 'Confirmed by staff' : 'Reviewed by your supporter') : 'Marked as not accurate by staff'}
          </Badge>
        )}
      </div>

      <ul className="space-y-2">
        {(signal.reasons || []).map((r) => (
          <li key={r} className="flex gap-2 text-sm text-navy-900">
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-warn" aria-hidden />
            {voice(r)}
          </li>
        ))}
      </ul>

      {!compact && data.length > 0 && (
        <div className="h-56 rounded-xl bg-soft p-3">
          <ResponsiveContainer>
            <BarChart data={data} barGap={4}>
              <CartesianGrid vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={24} />
              <Tooltip cursor={{ fill: '#EAF2FF' }} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Usual" fill="#94A3B8" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Recent" fill="#F59E0B" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {!compact && indicators.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="py-1.5 font-medium">Indicator</th>
                <th className="py-1.5 font-medium">Usual</th>
                <th className="py-1.5 font-medium">Last 7 days</th>
                <th className="py-1.5 font-medium">Days changed</th>
                <th className="py-1.5 font-medium">Counts?</th>
              </tr>
            </thead>
            <tbody>
              {indicators.map((i) => (
                <tr key={i.metric} className="border-t border-slate-100">
                  <td className="py-2 font-medium">{i.label}</td>
                  <td className="py-2 tabular-nums">{i.baselineMean?.toFixed(1)}</td>
                  <td className="py-2 tabular-nums">{i.recentMean?.toFixed(1)}</td>
                  <td className="py-2 tabular-nums">{i.adverseDays} of {i.recentCount}</td>
                  <td className="py-2">{i.flagged ? <Badge tone="amber">Contributing</Badge> : <span className="text-xs text-slate-400">Within usual range</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex gap-2 rounded-xl bg-soft p-3 text-xs text-slate-600">
          <CalendarRange className="size-4 shrink-0 text-royal" aria-hidden />
          <span>
            Compared {staff ? 'the student’s' : 'your'} last 7 days ({fmtDay(c.recentStart)}–{fmtDay(c.recentEnd)}, {c.recentCount} check-ins) with {staff ? 'their' : 'your'} own usual pattern ({fmtDay(c.baselineStart)}–{fmtDay(c.baselineEnd)}, {c.baselineCount} check-ins).
          </span>
        </div>
        {signal.recommendedAction?.text && (
          <div className="flex gap-2 rounded-xl bg-ice p-3 text-xs text-navy-900">
            <ArrowRight className="size-4 shrink-0 text-royal" aria-hidden />
            <span><strong>Suggested next step:</strong> {signal.recommendedAction.text}</span>
          </div>
        )}
      </div>
      {signal.dataNote && (
        <p className="flex gap-2 text-xs text-slate-500">
          <Info className="size-4 shrink-0" aria-hidden /> {signal.dataNote} This is a pattern in {staff ? 'the student’s' : 'your'} own check-ins, not a diagnosis.
        </p>
      )}
    </div>
  );
}
