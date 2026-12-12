import { Link } from 'react-router-dom';
import { SmilePlus, Radar, HeartHandshake, UserRound, CalendarDays, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { useAuth } from '../../lib/auth.jsx';
import { useApi } from '../../lib/useApi.js';
import { MOODS } from '../../lib/constants.js';
import { fmtDay } from '../../lib/format.js';
import { Badge, Card, CardHeader, Spinner, PageHeader, Button } from '../../components/ui.jsx';
import { SignalExplanation } from '../../components/SignalExplanation.jsx';
import { StudentCaseCard } from '../../components/student.jsx';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export function WeekStrip({ calendar = [] }) {
  const last = calendar.slice(-7);
  return (
    <div className="grid grid-cols-7 gap-2">
      {last.map((d) => {
        const m = MOODS.find((x) => x.value === d.mood);
        return (
          <div key={d.day} className="flex flex-col items-center gap-1 rounded-xl bg-soft py-2">
            <span className="text-[11px] text-slate-500">{fmtDay(d.day, { weekday: 'short' }).split(' ')[0]}</span>
            <span className="text-2xl" title={m ? m.label : 'No check-in'} aria-label={m ? m.label : 'No check-in'}>{m ? m.emoji : '·'}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function Overview() {
  const { user } = useAuth();
  const today = useApi('/student/checkins/today');
  const insights = useApi('/student/insights');
  const support = useApi('/student/support');
  const cases = useApi('/student/cases');
  const trends = useApi('/student/trends');

  if (today.loading || insights.loading) return <Spinner />;
  const checkIn = today.data?.checkIn;
  const mood = MOODS.find((m) => m.value === checkIn?.mood);
  const ev = insights.data?.evaluation;
  const current = insights.data?.current;
  const openCases = (cases.data?.cases || []).filter((c) => c.status !== 'Resolved' || (c.contactedAt && !c.feedback));

  return (
    <>
      <PageHeader eyebrow={greeting()} title={`Hi ${user.name.split(' ')[0]}`} subtitle="Here is your wellbeing at a glance. Everything here is private to you." />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="relative overflow-hidden bg-gradient-to-br from-navy-950 to-navy-800 p-6 text-white lg:col-span-1">
          <div className="pointer-events-none absolute -top-10 -right-10 size-40 rounded-full bg-royal/40 blur-2xl" />
          <p className="flex items-center gap-2 text-sm text-white/70"><SmilePlus className="size-4" /> Today’s check-in</p>
          {checkIn ? (
            <>
              <p className="mt-4 text-5xl">{mood?.emoji}</p>
              <p className="mt-2 font-display text-xl font-semibold">Feeling {mood?.label.toLowerCase()}</p>
              <p className="mt-1 text-sm text-white/70">Stress {checkIn.stress}/5 · Sleep {checkIn.sleep}/5 · Energy {checkIn.energy}/5</p>
              <Link to="/student/check-in" className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-white hover:underline">Update today <ArrowRight className="size-4" /></Link>
            </>
          ) : (
            <>
              <p className="mt-4 font-display text-2xl font-semibold">How are you today?</p>
              <p className="mt-1 text-sm text-white/70">Thirty seconds. Five quick taps.</p>
              <Link to="/student/check-in"><Button className="mt-5" icon={SmilePlus}>Check in now</Button></Link>
            </>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            icon={Radar}
            iconClass={current ? 'bg-warn/15 text-warn-ink' : 'bg-teal/12 text-teal-ink'}
            title="Early warning"
            subtitle={ev?.summary}
            action={<Link to="/student/insights" className="text-sm font-medium text-royal hover:underline">Details</Link>}
          />
          <div className="p-5">
            {current ? (
              <>
                <SignalExplanation signal={current} compact />
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link to="/student/support"><Button size="sm" icon={HeartHandshake}>See support options</Button></Link>
                </div>
              </>
            ) : ev?.status === 'building-baseline' || ev?.status === 'insufficient-recent' ? (
              <p className="text-sm text-slate-600">{ev.dataNote} Mindora only compares you with your own usual pattern once there is enough data, so a missing day never counts against you.</p>
            ) : (
              <p className="flex items-center gap-2 text-sm text-teal-ink"><CheckCircle2 className="size-4" /> No early-warning signal. Your recent check-ins look like your usual pattern.</p>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader icon={CalendarDays} title="This week" subtitle="Your mood over the last seven days" action={<Link to="/student/trends" className="text-sm font-medium text-royal hover:underline">All trends</Link>} />
          <div className="p-5">{trends.data ? <WeekStrip calendar={trends.data.calendar} /> : <Spinner />}</div>
        </Card>

        <Card>
          <CardHeader icon={UserRound} title="Your faculty mentor" />
          <div className="p-5">
            {support.data?.mentor ? (
              <>
                <p className="font-semibold">{support.data.mentor.name}</p>
                <p className="text-sm text-slate-500">{support.data.mentor.title}</p>
                <Link to="/student/support" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-royal hover:underline">Ask for a conversation <ArrowRight className="size-4" /></Link>
              </>
            ) : (
              <p className="text-sm text-slate-500">A mentor will be assigned to you soon.</p>
            )}
          </div>
        </Card>
      </div>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Your support</h2>
          <Link to="/student/support" className="text-sm font-medium text-royal hover:underline">Support options</Link>
        </div>
        {openCases.length ? (
          <div className="space-y-3">{openCases.map((c) => <StudentCaseCard key={c.id} c={c} onChange={cases.reload} />)}</div>
        ) : (
          <Card className="flex items-center gap-3 p-5 text-sm text-slate-600">
            <Sparkles className="size-5 text-ai" /> No open requests. When you ask for support, you can follow every step here.
            <Badge tone="teal" className="ml-auto hidden sm:inline-flex">Private by default</Badge>
          </Card>
        )}
      </section>
    </>
  );
}
