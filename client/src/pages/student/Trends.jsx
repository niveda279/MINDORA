import { useState } from 'react';
import { LineChart as LineIcon, CalendarDays, Trophy, Sparkles, HeartHandshake, RefreshCw, TrendingUp, TrendingDown } from 'lucide-react';
import { useApi } from '../../lib/useApi.js';
import { api, errorMessage } from '../../lib/api.js';
import { MOODS } from '../../lib/constants.js';
import { fmtDay, fmtDate } from '../../lib/format.js';
import { Badge, Card, CardHeader, PageHeader, Spinner, Tabs, Button, ErrorNote, AiBadge } from '../../components/ui.jsx';
import { TrendChart, MetricToggles } from '../../components/TrendChart.jsx';

function MoodCalendar({ days }) {
  const first = days[0] ? new Date(`${days[0].day}T00:00:00`).getDay() : 0;
  const pad = (first + 6) % 7;
  return (
    <div>
      <div className="mb-1 grid grid-cols-7 gap-1.5 text-center text-[11px] text-slate-400">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: pad }).map((_, i) => <span key={`p${i}`} />)}
        {days.map((d) => {
          const m = MOODS.find((x) => x.value === d.mood);
          return (
            <div
              key={d.day}
              title={`${fmtDay(d.day)}: ${m ? m.label : 'no check-in'}`}
              className="grid aspect-square place-items-center rounded-lg text-lg transition hover:scale-110"
              style={{ backgroundColor: m ? `${m.color}40` : '#F1F5F9' }}
            >
              {m ? <span aria-label={m.label}>{m.emoji}</span> : <span className="text-[10px] text-slate-400">{Number(d.day.slice(8))}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WeeklyReflection() {
  const { data, reload } = useApi('/student/reflection/weekly');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const latest = data?.reflections?.[0];
  const generate = async () => {
    setBusy(true);
    setError('');
    try {
      await api.post('/student/reflection/weekly');
      await reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card className="border-ai/20">
      <CardHeader icon={Sparkles} iconClass="bg-ai/12 text-ai-ink" title="Your weekly reflection" subtitle="Written from your check-in scores only. Your private reflections are never sent to AI." action={<Button size="sm" variant="secondary" icon={RefreshCw} loading={busy} onClick={generate}>{latest ? 'Refresh' : 'Create'}</Button>} />
      <div className="p-5">
        {latest ? (
          <>
            <p className="leading-relaxed text-navy-900">{latest.text}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <AiBadge source={latest.source} /> Week of {fmtDay(latest.weekStart)} · {latest.checkInCount} check-ins
            </div>
          </>
        ) : (
          <p className="text-sm text-slate-500">Create a short, supportive summary of your week.</p>
        )}
        <ErrorNote>{error}</ErrorNote>
      </div>
    </Card>
  );
}

export default function Trends() {
  const { data, loading, error } = useApi('/student/trends');
  const cases = useApi('/student/cases');
  const [view, setView] = useState('daily');
  const [metrics, setMetrics] = useState(['mood', 'stress', 'sleep', 'motivation', 'energy']);
  if (loading) return <Spinner />;
  if (error) return <ErrorNote>{error}</ErrorNote>;

  const series = { daily: data.daily, weekly: data.weekly, monthly: data.monthly }[view];
  const xKey = view === 'daily' ? 'day' : 'period';
  const fmtX = view === 'monthly' ? (p) => new Date(`${p}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'short' }) : (d) => fmtDay(d);
  const past = (cases.data?.cases || []).filter((c) => c.contactedAt || c.status === 'Resolved');

  return (
    <>
      <PageHeader eyebrow="Only you can see this page" title="My wellbeing trends" subtitle={`${data.total} check-ins in the last six months.`} />
      <Card className="mb-6">
        <CardHeader icon={LineIcon} title="Mood, stress, sleep, energy and motivation" action={<Tabs value={view} onChange={setView} tabs={[{ value: 'daily', label: '30 days' }, { value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }]} />} />
        <div className="space-y-4 p-5">
          <MetricToggles value={metrics} onChange={setMetrics} />
          <TrendChart data={series} xKey={xKey} metrics={metrics} formatX={fmtX} height={300} />
          <p className="text-xs text-slate-400">Scale 1–5. For stress, higher means more stressed; for everything else, higher is better.</p>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader icon={CalendarDays} title="Wellbeing calendar" subtitle="Last five weeks" />
          <div className="p-5"><MoodCalendar days={data.calendar} /></div>
        </Card>
        <Card>
          <CardHeader icon={Trophy} iconClass="bg-teal/12 text-teal-ink" title="Milestones" subtitle="Progress worth noticing" />
          <div className="p-5">
            {data.milestones.length ? (
              <ul className="space-y-2">
                {data.milestones.map((m) => (
                  <li key={m.key} className="flex items-center gap-3 rounded-xl bg-soft p-3 text-sm">
                    <span className={`grid size-8 place-items-center rounded-lg ${m.kind === 'improvement' ? 'bg-ok/15 text-ok-ink' : m.kind === 'support' ? 'bg-ai/12 text-ai-ink' : 'bg-ice text-royal'}`}>
                      <Trophy className="size-4" />
                    </span>
                    {m.text}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">Milestones appear as you keep checking in.</p>
            )}
          </div>
        </Card>
        <WeeklyReflection />
        <Card>
          <CardHeader icon={HeartHandshake} iconClass="bg-ai/12 text-ai-ink" title="Did support make a difference?" subtitle="Your average in the week before asking, compared with days 7–21 after first contact" />
          <div className="p-5">
            {data.supportImpact.length ? (
              <ul className="space-y-3">
                {data.supportImpact.map((s) => {
                  const c = past.find((x) => String(x.id) === s.caseId);
                  const delta = s.before && s.after ? Math.round((s.after.mood - s.before.mood) * 10) / 10 : null;
                  return (
                    <li key={s.caseId} className="rounded-xl border border-slate-200 p-3 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium">{c?.assignedTo?.name || 'Support'} · {fmtDate(c?.createdAt)}</span>
                        {s.helped && <Badge tone={s.helped === 'no' ? 'coral' : s.helped === 'yes' ? 'green' : 'amber'}>You said: {{ yes: 'it helped', somewhat: 'a little', no: 'not yet' }[s.helped]}</Badge>}
                      </div>
                      {delta !== null ? (
                        <p className="mt-1 flex items-center gap-1.5 text-slate-600">
                          {delta >= 0 ? <TrendingUp className="size-4 text-ok-ink" /> : <TrendingDown className="size-4 text-coral-ink" />}
                          Mood {s.before.mood} → {s.after.mood}, stress {s.before.stress} → {s.after.stress}
                        </p>
                      ) : (
                        <p className="mt-1 text-slate-500">Not enough check-ins around this time to compare yet.</p>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">After you receive support, Mindora shows how your check-ins changed.</p>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
