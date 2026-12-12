import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { Button, Card, Flash, Loading } from '../components/ui.jsx';
import { PriorityBadge, StatusBadge, Tag } from '../components/Badges.jsx';
import { FEEDBACK_TEXT, dateTime, moodEmoji, shortDate, timeAgo } from '../lib/format.js';

const ACTIONS = [
  ['contact', '📞 Contact student'],
  ['schedule', '📅 Schedule meeting'],
  ['share-resources', '📚 Share resources'],
  ['resolve', '✓ Mark resolved'],
];

export default function CaseDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [c, setCase] = useState(null);
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.getCase(id).then(setCase).catch((e) => setFlash({ tone: 'error', text: e.message })), [id]);
  useEffect(() => {
    load();
  }, [load]);

  async function act(action, label) {
    setBusy(true);
    try {
      setCase(await api.caseAction(id, action, user.id));
      setFlash({ tone: 'success', text: `${label.replace(/^\S+\s/, '')}: recorded. ${action === 'schedule' || action === 'resolve' ? 'The student will be asked "Did it help?".' : ''}` });
    } catch (e) {
      setFlash({ tone: 'error', text: e.message });
    }
    setBusy(false);
  }

  if (!c) return flash ? <Flash tone="error">{flash.text}</Flash> : <Loading />;
  const s = c.sharedData ?? {};
  const isAi = c.summary?.source === 'ai';

  return (
    <div className="space-y-5">
      <Link to="/mentor" className="text-sm text-slate-500 hover:text-slate-800">← All cases</Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{c.studentName}</h1>
          <p className="text-sm text-slate-500">
            {c.category} · requested {timeAgo(c.createdAt)} · via {c.source === 'nudge' ? 'early-warning check-in' : c.source === 'help-now' ? 'I Need Help Now' : 'self-request'}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <PriorityBadge priority={c.priority} />
          <StatusBadge status={c.status} />
          {c.followUp && <Tag className="bg-amber-50 text-amber-800 ring-amber-200">Follow-up needed</Tag>}
        </div>
      </div>

      {c.escalated && (
        <Flash tone="warning">
          ⚑ No response within 48 hours, so this was escalated to <strong>{c.escalatedToName}</strong> {c.escalatedAt && `(${timeAgo(c.escalatedAt)})`}.
        </Flash>
      )}
      <Flash tone={flash?.tone} onClose={() => setFlash(null)}>{flash?.text}</Flash>

      <div className="grid gap-5 md:grid-cols-3">
        <div className="space-y-5 md:col-span-2">
          <Card className="border-brand-200">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-medium text-slate-900">Handover summary</h2>
              <Tag className={isAi ? 'bg-violet-50 text-violet-800 ring-violet-200' : 'bg-stone-100 text-slate-600 ring-stone-200'}>
                {isAi ? '✨ AI-generated' : 'Auto-generated from form'}
              </Tag>
            </div>
            <div className="mt-3 space-y-1.5 text-slate-800">
              {c.summary.text.split('\n').map((line, i) => <p key={i}>{line}</p>)}
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Built only from what the student chose to share. Not a diagnosis. Please review before acting.
            </p>
          </Card>

          <Card>
            <h2 className="font-medium text-slate-900">What the student shared</h2>
            <dl className="mt-3 space-y-3 text-sm">
              {s.moodTrend && (
                <div>
                  <dt className="text-slate-500">Recent check-ins</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {(s.moodTrend.recentMoods ?? []).map((m, i) => (
                      <Tag key={i}>{moodEmoji(m.mood)} {m.mood} · {shortDate(m.at)}</Tag>
                    ))}
                    {!s.moodTrend.recentMoods && <span>{s.moodTrend.baselineLabel} → {s.moodTrend.recentLabel}</span>}
                  </dd>
                </div>
              )}
              {s.note && (<div><dt className="text-slate-500">Note</dt><dd className="mt-1 text-slate-800">“{s.note}”</dd></div>)}
              {s.plan && (<div><dt className="text-slate-500">Their own plan</dt><dd className="mt-1 text-slate-800">“{s.plan}”</dd></div>)}
              {s.messageToSelf && (<div><dt className="text-slate-500">Message to self (shared by choice)</dt><dd className="mt-1 text-slate-800">“{s.messageToSelf}”</dd></div>)}
              {c.preferences?.length > 0 && (
                <div>
                  <dt className="text-slate-500">Preferred support</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">{c.preferences.map((p) => <Tag key={p} className="bg-brand-50 text-brand-800 ring-brand-200">{p}</Tag>)}</dd>
                </div>
              )}
              {!Object.keys(s).length && !c.preferences?.length && <p className="text-slate-500">Nothing beyond the request itself.</p>}
            </dl>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <h2 className="font-medium text-slate-900">Actions</h2>
            <div className="mt-3 flex flex-col gap-2">
              {ACTIONS.map(([action, label]) => (
                <Button
                  key={action}
                  variant={action === 'resolve' ? 'primary' : 'secondary'}
                  className="justify-start"
                  disabled={busy || (c.status === 'resolved')}
                  onClick={() => act(action, label)}
                >
                  {label}
                </Button>
              ))}
            </div>
            {c.feedbackRequested && <p className="mt-3 text-xs text-slate-500">Waiting for the student to answer “Did it help?”</p>}
            {c.feedback && <p className="mt-3 text-sm text-slate-700">Student said: <strong>“{FEEDBACK_TEXT[c.feedback]}”</strong></p>}
          </Card>

          <Card>
            <h2 className="font-medium text-slate-900">Timeline</h2>
            <ol className="mt-3 space-y-3 border-l border-stone-200 pl-4 text-sm">
              {[...c.history].reverse().map((h, i) => (
                <li key={i} className="relative">
                  <span className={`absolute -left-[21px] top-1.5 h-2 w-2 rounded-full ${h.type === 'escalated' ? 'bg-rose-500' : h.type === 'feedback' ? 'bg-violet-500' : 'bg-brand-600'}`} />
                  <p className="text-slate-800">{h.text}</p>
                  <p className="text-xs text-slate-500">{dateTime(h.at)}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}
