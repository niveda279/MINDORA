import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { Button, Card, Flash, Loading } from '../components/ui.jsx';
import { StatusBadge } from '../components/Badges.jsx';
import { FEEDBACK_TEXT, MOODS, STATUS_TEXT, isToday, moodEmoji, shortDate, timeAgo } from '../lib/format.js';

export default function StudentHome() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [flash, setFlash] = useState(location.state?.flash ?? null);

  const load = useCallback(async () => {
    const [checkins, cases, warning] = await Promise.all([
      api.checkins(user.id),
      api.casesForStudent(user.id),
      api.warning(user.id),
    ]);
    setData({ checkins, cases, warning });
  }, [user.id]);

  useEffect(() => {
    load();
    // clear router state so a refresh doesn't replay the flash
    if (location.state?.flash) navigate(location.pathname, { replace: true, state: null });
  }, [load]); // eslint-disable-line react-hooks/exhaustive-deps

  async function answer(c, feedback) {
    await api.caseFeedback(c.id, feedback);
    setFlash(
      feedback === 'helped'
        ? 'Thank you. Glad it helped. Your case is now closed.'
        : feedback === 'a-little'
          ? `Thanks for telling us. ${c.assigneeName} will follow up with you.`
          : 'Thanks for being honest. Your case has been reopened and is back in the queue.',
    );
    load();
  }

  if (!data) return <Loading />;
  const { checkins, cases, warning } = data;
  const today = checkins.findLast((c) => isToday(c.createdAt));
  const askingFeedback = cases.filter((c) => c.feedbackRequested);
  const visibleCases = cases.filter((c) => c.source !== 'help-now' || c.status !== 'resolved');
  const chart = checkins.slice(-10).map((c) => ({ date: shortDate(c.createdAt), score: c.score ?? MOODS.find((m) => m.name === c.mood)?.score, mood: c.mood }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Hi {user.name.split(' ')[0]} 👋</h1>
        <p className="text-sm text-slate-500">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      </div>

      <Flash onClose={() => setFlash(null)}>{flash}</Flash>

      {askingFeedback.map((c) => {
        const last = c.history.findLast((h) => h.type === 'action');
        return (
          <Card key={c.id} className="border-brand-200 bg-brand-50">
            <p className="text-sm text-brand-800">
              {c.assigneeName} · {last?.text?.toLowerCase()} {timeAgo(last?.at ?? c.updatedAt)}
            </p>
            <p className="mt-1 text-lg font-medium text-slate-900">Did it help?</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button onClick={() => answer(c, 'helped')}>{FEEDBACK_TEXT.helped}</Button>
              <Button variant="secondary" onClick={() => answer(c, 'a-little')}>{FEEDBACK_TEXT['a-little']}</Button>
              <Button variant="secondary" onClick={() => answer(c, 'no')}>{FEEDBACK_TEXT.no}</Button>
            </div>
          </Card>
        );
      })}

      <div className="grid gap-6 md:grid-cols-5">
        <Card className="md:col-span-3">
          {today ? (
            <>
              <p className="text-sm text-slate-500">Today's check-in</p>
              <p className="mt-1 text-xl font-medium">
                {moodEmoji(today.mood)} {today.mood}
              </p>
              {today.note && <p className="mt-2 text-sm text-slate-600">“{today.note}”</p>}
              <Link to="/student/check-in" className="mt-4 inline-block text-sm text-brand-700 hover:underline">
                Check in again
              </Link>
            </>
          ) : (
            <>
              <p className="text-lg font-medium text-slate-900">How are you feeling today?</p>
              <p className="mt-1 text-sm text-slate-500">About 30 seconds. You can always skip.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={() => navigate('/student/check-in')}>Check in</Button>
              </div>
            </>
          )}
        </Card>

        <Card className="md:col-span-2">
          <p className="text-sm text-slate-500">Need to talk to someone?</p>
          <p className="mt-1 text-sm text-slate-700">You choose what's shared and with whom.</p>
          <Button variant="secondary" className="mt-4" onClick={() => navigate('/student/consent?source=self')} disabled={!!warning.activeCaseId}>
            Request support
          </Button>
          {warning.activeCaseId && <p className="mt-2 text-xs text-slate-500">You already have an open request below.</p>}
        </Card>
      </div>

      {visibleCases.length > 0 && (
        <Card>
          <h2 className="font-medium text-slate-900">My support requests</h2>
          <ul className="mt-3 divide-y divide-stone-100">
            {visibleCases.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <span className="font-medium">{c.category}</span>
                  <span className="text-slate-500"> · {c.assigneeName ?? c.assignedLabel} · {timeAgo(c.createdAt)}</span>
                  <p className="text-xs text-slate-500">
                    {c.followUp ? 'Follow-up planned' : STATUS_TEXT[c.status]}
                    {c.feedback && ` · You said: “${FEEDBACK_TEXT[c.feedback]}”`}
                  </p>
                </div>
                <StatusBadge status={c.status} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-5">
        <Card className="md:col-span-3">
          <div className="flex items-baseline justify-between">
            <h2 className="font-medium text-slate-900">My check-ins</h2>
            <span className="text-xs text-slate-500">Compared only with you</span>
          </div>
          {chart.length ? (
            <div className="mt-3 h-48" role="img" aria-label={`Mood over your last ${chart.length} check-ins`}>
              <ResponsiveContainer>
                <LineChart data={chart} margin={{ top: 12, right: 12, bottom: 0, left: -8 }}>
                  <CartesianGrid vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={{ stroke: '#e2e8f0' }} />
                  <YAxis
                    reversed
                    domain={[1, 5]}
                    ticks={[1, 2, 3, 4, 5]}
                    interval={0}
                    width={90}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickFormatter={(v) => MOODS[v - 1]?.name}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    formatter={(_v, _n, p) => [`${moodEmoji(p.payload.mood)} ${p.payload.mood}`, 'Mood']}
                    contentStyle={{ borderRadius: 12, borderColor: '#e7e5e4', fontSize: 12 }}
                    cursor={{ stroke: '#cbd5e1' }}
                  />
                  <Line type="linear" isAnimationActive={false} dataKey="score" stroke="#0f766e" strokeWidth={2} dot={{ r: 4, fill: '#0f766e', stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-500">No check-ins yet.</p>
          )}
        </Card>

        <Card className="md:col-span-2">
          <h2 className="font-medium text-slate-900">A note from you, to you</h2>
          {warning.messageToSelf ? (
            <blockquote className="mt-3 border-l-4 border-brand-200 pl-3 text-sm italic text-slate-700">{warning.messageToSelf}</blockquote>
          ) : (
            <p className="mt-3 text-sm text-slate-500">Add one at your next check-in. Only you can see it.</p>
          )}
          {warning.plan && (
            <p className="mt-3 text-sm text-slate-600">
              <span className="font-medium">My plan:</span> {warning.plan}
            </p>
          )}
        </Card>
      </div>

      <p className="text-center text-xs text-slate-500">
        🔒 Only you can see your check-ins. Nothing is shared with staff unless you agree to it.
      </p>
    </div>
  );
}
