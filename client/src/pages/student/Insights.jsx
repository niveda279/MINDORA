import { Link } from 'react-router-dom';
import { Radar, BookOpenCheck, History, HeartHandshake, CheckCircle2, Hourglass } from 'lucide-react';
import { useApi } from '../../lib/useApi.js';
import { fmtDay, fmtDate } from '../../lib/format.js';
import { Badge, Card, CardHeader, PageHeader, Spinner, ErrorNote, Button } from '../../components/ui.jsx';
import { SignalExplanation } from '../../components/SignalExplanation.jsx';
import { TrendChart, MetricToggles } from '../../components/TrendChart.jsx';
import { useState } from 'react';

const STATUS_COPY = {
  active: ['Active', 'amber'],
  confirmed: ['Reviewed by staff', 'green'],
  dismissed: ['Marked not accurate by staff', 'neutral'],
  cleared: ['Back to usual pattern', 'teal'],
};

export default function Insights() {
  const { data, loading, error } = useApi('/student/insights');
  const [metrics, setMetrics] = useState(['mood', 'stress', 'sleep']);
  if (loading) return <Spinner />;
  if (error) return <ErrorNote>{error}</ErrorNote>;
  const ev = data.evaluation;
  const current = data.current;
  const rules = ev.rules;

  return (
    <>
      <PageHeader eyebrow="Personal early-warning intelligence" title="What your check-ins are telling you" subtitle="Mindora compares your last 7 days with your own usual pattern from the 4 weeks before. Never with other students." />

      <Card className="mb-6">
        <CardHeader
          icon={current ? Radar : ev.status === 'no-signal' ? CheckCircle2 : Hourglass}
          iconClass={current ? 'bg-warn/15 text-warn-ink' : ev.status === 'no-signal' ? 'bg-teal/12 text-teal-ink' : 'bg-ice text-royal'}
          title={current ? 'Early-warning signal' : ev.status === 'no-signal' ? 'Within your usual range' : 'Learning your usual pattern'}
          subtitle={current ? `Raised ${fmtDate(current.createdAt)} · last checked ${fmtDate(current.lastEvaluatedAt)}` : ev.summary}
          action={current ? <Link to="/student/support"><Button size="sm" icon={HeartHandshake}>Support options</Button></Link> : null}
        />
        <div className="p-5">
          {current ? <SignalExplanation signal={current} /> : (
            <div className="space-y-2 text-sm text-slate-600">
              <p>{ev.dataNote}</p>
              {ev.status === 'building-baseline' && <p>Baseline progress: {ev.comparison.baselineCount} of {rules.minBaseline} earlier check-ins.</p>}
              {ev.status === 'insufficient-recent' && <p>Recent check-ins: {ev.comparison.recentCount} of {rules.minRecent} needed in the last 7 days.</p>}
            </div>
          )}
        </div>
      </Card>

      <Card className="mb-6">
        <CardHeader icon={Radar} title="Your recent pattern" subtitle="The shaded area is the last 7 days the engine compares against your usual range." action={<MetricToggles value={metrics} onChange={setMetrics} />} />
        <div className="p-5">
          <TrendChart data={data.series} metrics={metrics} formatX={(d) => fmtDay(d)} highlight={[ev.comparison.recentStart, ev.comparison.recentEnd]} />
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader icon={BookOpenCheck} iconClass="bg-ai/12 text-ai-ink" title="How Mindora decides" subtitle="Transparent rules, not a black box. No machine learning, no diagnosis." />
          <ul className="space-y-2 p-5 text-sm text-slate-700">
            <li>• Your usual pattern needs at least <strong>{rules.minBaseline}</strong> check-ins from the {rules.baselineDays} days before the last week.</li>
            <li>• It compares only when you have <strong>{rules.minRecent}+</strong> check-ins in the last {rules.recentDays} days. Missing days are never counted as distress.</li>
            <li>• An indicator counts when its average moves at least <strong>{rules.minChange} point</strong> in the harder direction, on at least <strong>{rules.minAdverseDays} days</strong> and {Math.round(rules.minAdverseShare * 100)}% of recent check-ins. One bad day is never enough.</li>
            <li>• Very low mood together with very high stress on {rules.distressDays}+ recent days is always noticed.</li>
            <li>• A signal suggests support. People, not software, decide what happens next, and staff can mark a signal as not accurate.</li>
          </ul>
        </Card>
        <Card>
          <CardHeader icon={History} title="Signal history" />
          <div className="p-5">
            {data.history.length ? (
              <ul className="divide-y divide-slate-100">
                {data.history.map((s) => {
                  const [label, tone] = STATUS_COPY[s.status];
                  return (
                    <li key={s._id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <span>{fmtDate(s.createdAt)} · {s.indicators.filter((i) => i.flagged).map((i) => i.label).join(', ') || 'Several hard days'}</span>
                      <Badge tone={tone}>{label}</Badge>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">No signals so far.</p>
            )}
            <p className="mt-3 text-xs text-slate-400">Compared {fmtDay(ev.comparison.baselineStart)}–{fmtDay(ev.comparison.baselineEnd)} with {fmtDay(ev.comparison.recentStart)}–{fmtDay(ev.comparison.recentEnd)}.</p>
          </div>
        </Card>
      </div>
    </>
  );
}
