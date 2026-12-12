import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Radar, CheckCircle2, Hourglass, HeartHandshake, ArrowRight } from 'lucide-react';
import { useApi } from '../../lib/useApi.js';
import { Card, PageHeader, Spinner, Button, Badge } from '../../components/ui.jsx';
import { CheckInForm } from '../../components/CheckInForm.jsx';
import { SignalExplanation } from '../../components/SignalExplanation.jsx';
import { RecommendationCard } from '../../components/student.jsx';
import { fmtDay } from '../../lib/format.js';
import { DRAFT_KEY } from '../../lib/constants.js';


function Result({ result }) {
  const navigate = useNavigate();
  const ev = result.evaluation;
  if (ev.status === 'signal' && result.signal) {
    return (
      <div className="space-y-5">
        <Card className="border-warn/40 p-6">
          <div className="mb-4 flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-warn/15 text-warn-ink"><Radar className="size-5" /></span>
            <div>
              <h2 className="text-lg font-semibold">Mindora noticed a change</h2>
              <p className="text-sm text-slate-500">{ev.summary} Here is exactly why.</p>
            </div>
          </div>
          <SignalExplanation signal={result.signal} compact />
        </Card>
        <div>
          <h3 className="mb-3 font-semibold">Suggestions for you</h3>
          <div className="grid gap-4 md:grid-cols-2">
            {result.recommendations.slice(0, 4).map((r) => <RecommendationCard key={r._id} rec={r} onRequest={(pathway, recommendationId) => navigate('/student/support', { state: { request: pathway, recommendationId } })} />)}
          </div>
        </div>
        <Link to="/student/support"><Button icon={HeartHandshake}>Talk to a real person</Button></Link>
      </div>
    );
  }
  const building = ev.status === 'building-baseline' || ev.status === 'insufficient-recent';
  return (
    <Card className="p-6">
      <div className="flex items-start gap-3">
        <span className={`grid size-10 place-items-center rounded-xl ${building ? 'bg-ice text-royal' : 'bg-teal/12 text-teal-ink'}`}>
          {building ? <Hourglass className="size-5" /> : <CheckCircle2 className="size-5" />}
        </span>
        <div>
          <h2 className="text-lg font-semibold">Saved. Thank you for checking in.</h2>
          <p className="mt-1 text-sm text-slate-600">{ev.summary}</p>
          {building && <p className="mt-2 text-sm text-slate-500">Mindora learns your own usual pattern first, so it never compares you with anyone else.</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/student/insights"><Button variant="secondary" size="sm">See your early-warning view <ArrowRight className="size-4" /></Button></Link>
            <Link to="/student/trends"><Button variant="ghost" size="sm">My trends</Button></Link>
          </div>
        </div>
      </div>
    </Card>
  );
}

export default function CheckIn() {
  const today = useApi('/student/checkins/today');
  const [result, setResult] = useState(null);
  const [draft] = useState(() => {
    try {
      const d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null');
      sessionStorage.removeItem(DRAFT_KEY);
      return d;
    } catch {
      return null;
    }
  });

  if (today.loading) return <Spinner />;
  const existing = today.data?.checkIn;
  const initial = existing
    ? { mood: existing.mood, stress: existing.stress, sleep: existing.sleep, motivation: existing.motivation, energy: existing.energy, pressures: existing.pressures || [] }
    : draft || {};

  return (
    <>
      <PageHeader
        eyebrow={fmtDay(today.data?.today, { weekday: 'long', day: 'numeric', month: 'long' })}
        title="Daily wellbeing check-in"
        subtitle="Answer honestly; there are no wrong answers. Only you can see this unless you choose to share."
        action={existing && !result ? <Badge tone="teal">Already checked in today, you can update it</Badge> : null}
      />
      {result ? (
        <>
          <Result result={result} />
          <button className="mt-6 text-sm font-medium text-royal hover:underline" onClick={() => { setResult(null); today.reload(); }}>Edit today’s check-in</button>
        </>
      ) : (
        <Card className="p-6 sm:p-8">
          <CheckInForm initial={initial} onSaved={setResult} submitLabel={existing ? 'Update today’s check-in' : 'Save today’s check-in'} />
        </Card>
      )}
    </>
  );
}
