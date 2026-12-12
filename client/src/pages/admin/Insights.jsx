import { useState } from 'react';
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceDot,
} from 'recharts';
import { Users, Activity, Inbox, CheckCircle2, Timer, ShieldCheck, Building2, Flame, Briefcase, HeartPulse, AlertTriangle, LifeBuoy } from 'lucide-react';
import { useApi } from '../../lib/useApi.js';
import { fmtDay } from '../../lib/format.js';
import { Card, CardHeader, Hidden, PageHeader, Spinner, Stat, Tabs, ErrorNote, Badge } from '../../components/ui.jsx';

const v = (x, suffix = '') => (x === null || x === undefined ? null : `${x}${suffix}`);
const tooltipStyle = { borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 };

export default function AdminInsights() {
  const [range, setRange] = useState('30');
  const { data, loading, error } = useApi(`/admin/analytics?range=${range}`);
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorNote>{error}</ErrorNote>;
  const d = data;
  const deptChart = d.departments.filter((x) => !x.suppressed);
  const typeLabel = { mentor: 'Faculty mentor', counsellor: 'Counselling', urgent: 'Urgent' };

  return (
    <>
      <PageHeader
        eyebrow="Institutional wellbeing intelligence"
        title="Campus wellbeing overview"
        subtitle={`Aggregated from ${fmtDay(d.range.from)} to ${fmtDay(d.range.to)}. No names, reflections or counselling notes ever appear here.`}
        action={<Tabs value={range} onChange={setRange} tabs={[{ value: '30', label: '30 days' }, { value: '90', label: '90 days' }]} />}
      />

      <Card className="mb-6 flex items-start gap-3 border-teal/30 bg-teal/5 p-4 text-sm">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-teal-ink" />
        <p className="text-navy-900">
          <strong>Privacy protection is applied on the server.</strong> Any group of fewer than {d.minGroupSize} students is hidden. When hiding one group would let it be worked out from a total, another group is hidden too (complementary suppression).
        </p>
      </Card>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Stat label="Students checking in" value={d.overview.participants} icon={Users} />
        <Stat label="Check-ins" value={d.overview.checkIns} icon={Activity} tone="teal" />
        <Stat label="Students with a signal" value={d.overview.studentsWithSignal} icon={AlertTriangle} tone="amber" />
        <Stat label="Support requests" value={d.support.total} icon={Inbox} tone="purple" />
        <Stat label="Resolution rate" value={v(d.resolution.rate, '%')} icon={CheckCircle2} tone="green" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader icon={Building2} title="Department wellbeing patterns" subtitle="Average self-reported scores (1–5)" />
          <div className="p-5">
            <div className="h-60">
              <ResponsiveContainer>
                <BarChart data={deptChart} margin={{ left: -16 }}>
                  <CartesianGrid vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="department" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 5]} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#EAF2FF' }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="mood" name="Mood" fill="#2563EB" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="stress" name="Stress" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="sleep" name="Sleep" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead><tr className="text-left text-xs text-slate-500"><th className="py-1.5 font-medium">Department</th><th className="font-medium">Students</th><th className="font-medium">Mood</th><th className="font-medium">Stress</th><th className="font-medium">Motivation</th><th className="font-medium">With a signal</th></tr></thead>
                <tbody>
                  {d.departments.map((x) => (
                    <tr key={x.department} className="border-t border-slate-100">
                      <td className="py-2 font-medium">{x.department}</td>
                      {x.suppressed ? (
                        <td colSpan={5} className="py-2"><Hidden small /> <span className="ml-1 text-xs text-slate-400">{x.suppressionReason === 'complementary' ? 'hidden so a smaller group cannot be worked out' : 'fewer than 5 students'}</span></td>
                      ) : (
                        <>
                          <td className="tabular-nums">{x.n}</td>
                          <td className="tabular-nums">{x.mood}</td>
                          <td className="tabular-nums">{x.stress}</td>
                          <td className="tabular-nums">{x.motivation}</td>
                          <td className="tabular-nums">{x.signalRate}%</td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader icon={Flame} iconClass="bg-warn/15 text-warn-ink" title="Academic stress periods" subtitle="Weekly average stress and mood across campus, last 12 weeks" />
          <div className="p-5">
            <div className="h-60">
              <ResponsiveContainer>
                <LineChart data={d.stressPeriods} margin={{ left: -16, right: 8 }}>
                  <CartesianGrid vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="week" tickFormatter={(w) => fmtDay(w)} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} minTickGap={12} />
                  <YAxis domain={[1, 5]} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} labelFormatter={(w) => `Week of ${fmtDay(w)}`} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line dataKey="stress" name="Stress" stroke="#F59E0B" strokeWidth={2.5} dot={{ r: 3 }} connectNulls={false} />
                  <Line dataKey="mood" name="Mood" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 3 }} connectNulls={false} />
                  {d.stressPeriods.filter((w) => w.peak).map((w) => <ReferenceDot key={w.week} x={w.week} y={w.stress} r={7} fill="#F97373" stroke="#fff" />)}
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Red markers: peak stress weeks ({d.stressPeriods.filter((w) => w.peak).map((w) => fmtDay(w.week)).join(', ') || 'none'}). Weeks with fewer than 5 students are left blank.
            </p>
          </div>
        </Card>

        <Card>
          <CardHeader icon={Inbox} iconClass="bg-ai/12 text-ai-ink" title="Support request volumes" subtitle="New requests per week, and by route" />
          <div className="p-5">
            <div className="h-48">
              <ResponsiveContainer>
                <BarChart data={d.support.weekly.map((w) => ({ ...w, shown: w.requests ?? 0 }))} margin={{ left: -16 }}>
                  <CartesianGrid vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="week" tickFormatter={(w) => fmtDay(w)} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(val, _n, p) => (p.payload.suppressed ? ['<5 (hidden)', 'Requests'] : [val, 'Requests'])} labelFormatter={(w) => `Week of ${fmtDay(w)}`} />
                  <Bar dataKey="shown" name="Requests" radius={[6, 6, 0, 0]}>
                    {d.support.weekly.map((w) => <Cell key={w.week} fill={w.suppressed ? '#CBD5E1' : '#8B5CF6'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mb-3 text-xs text-slate-400">Grey bars: 1–4 requests, hidden.</p>
            <div className="grid grid-cols-3 gap-3">
              {d.support.byType.map((t) => (
                <div key={t.type} className="rounded-xl bg-soft p-3">
                  <p className="text-xs text-slate-500">{typeLabel[t.type]}</p>
                  <p className="mt-1 font-display text-2xl font-bold">{t.suppressed ? <Hidden small /> : t.n}</p>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader icon={CheckCircle2} iconClass="bg-ok/12 text-ok-ink" title="Resolution and response" />
          <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4">
            <MiniStat label="Requests" value={d.resolution.total} />
            <MiniStat label="Resolved" value={d.resolution.resolved} />
            <MiniStat label="Median time to first contact" value={v(d.resolution.medianHoursToContact, ' h')} />
            <MiniStat label="Median days to resolve" value={v(d.resolution.medianDaysToResolve)} />
          </div>
          <div className="space-y-2 px-5 pb-5">
            {d.resolution.byType.map((t) => (
              <div key={t.type} className="flex items-center gap-3 text-sm">
                <span className="w-28 shrink-0 text-slate-600">{typeLabel[t.type]}</span>
                {t.suppressed ? <Hidden small /> : (
                  <>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-ok transition-all duration-700" style={{ width: `${t.rate || 0}%` }} /></div>
                    <span className="w-24 shrink-0 text-right tabular-nums">{t.rate ?? 0}% of {t.n}</span>
                  </>
                )}
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader icon={Briefcase} title="Mentor and counsellor workload" subtitle="Open cases and due follow-ups. Counts under 5 are shown as “<5”." />
          <div className="overflow-x-auto p-5">
            <table className="w-full min-w-[420px] text-sm">
              <thead><tr className="text-left text-xs text-slate-500"><th className="py-1.5 font-medium">Staff</th><th className="font-medium">Role</th><th className="font-medium">Open cases</th><th className="font-medium">Follow-ups due</th></tr></thead>
              <tbody>
                {d.workload.staff.map((s) => (
                  <tr key={s.name} className="border-t border-slate-100">
                    <td className="py-2 font-medium">{s.name}</td>
                    <td><Badge tone={s.role === 'mentor' ? 'blue' : 'purple'}>{s.role}</Badge></td>
                    <td>{s.openCases ?? <Hidden small />}</td>
                    <td>{s.dueFollowUps ?? <Hidden small />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
              {d.workload.roleTotals.map((r) => <span key={r.role}>All {r.role}s: {r.openCases ?? '<5'} open</span>)}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader icon={HeartPulse} iconClass="bg-ai/12 text-ai-ink" title="Intervention effectiveness" subtitle="“Did this support actually help?” answers, and mood in the week before a request vs days 7–21 after first contact" />
          <div className="grid gap-5 p-5 sm:grid-cols-2">
            <div className="space-y-2">
              {d.effectiveness.feedback.map((f) => (
                <div key={f.answer} className="flex items-center justify-between rounded-xl bg-soft px-3 py-2 text-sm">
                  <span>{{ yes: 'Yes, it helped', somewhat: 'It helped a little', no: 'Not yet' }[f.answer]}</span>
                  <span className="font-semibold">{f.suppressed ? <Hidden small /> : f.n}</span>
                </div>
              ))}
            </div>
            <div className="space-y-3">
              <MiniStat label="Said it helped (fully or a little)" value={v(d.effectiveness.helpedRate, '%')} />
              <MiniStat
                label={`Average mood change after support${d.effectiveness.moodShift.cases ? ` (${d.effectiveness.moodShift.cases} cases)` : ''}`}
                value={d.effectiveness.moodShift.averageChange === null ? null : `${d.effectiveness.moodShift.averageChange > 0 ? '+' : ''}${d.effectiveness.moodShift.averageChange}`}
              />
            </div>
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader icon={Timer} iconClass="bg-warn/15 text-warn-ink" title="Unresolved support cases" subtitle="Across all time, as of now" />
          <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3 lg:grid-cols-7">
            <MiniStat label="Open in total" value={d.unresolved.total} />
            {d.unresolved.byStatus.map((s) => <MiniStat key={s.status} label={s.status} value={s.suppressed ? null : s.n} />)}
            <MiniStat label="Escalated" value={d.unresolved.escalated} />
            <MiniStat label="Overdue follow-ups" value={d.unresolved.overdueFollowUps} />
            <MiniStat label="Median age (days)" value={d.unresolved.medianAgeDays} />
          </div>
          {d.unresolved.unassignedUrgent > 0 && (
            <p className="mx-5 mb-5 flex items-center gap-2 rounded-xl bg-coral/10 px-3 py-2 text-sm font-medium text-coral-ink">
              <LifeBuoy className="size-4" /> {d.unresolved.unassignedUrgent} urgent request{d.unresolved.unassignedUrgent > 1 ? 's are' : ' is'} waiting for a counsellor to claim {d.unresolved.unassignedUrgent > 1 ? 'them' : 'it'}.
            </p>
          )}
        </Card>
      </div>
    </>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="rounded-xl bg-soft p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 font-display text-xl font-bold">{value ?? <Hidden small />}</p>
    </div>
  );
}
