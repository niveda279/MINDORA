import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Sparkles, RefreshCw, ShieldCheck, MessageSquarePlus, CalendarClock, CheckCircle2, ArrowUpRight, Lock,
  LifeBuoy, Phone, MapPin, Quote, ThumbsUp, ThumbsDown, ListTodo, CalendarPlus, History, UserCheck, UserX, Activity,
} from 'lucide-react';
import { useAuth } from '../../lib/auth.jsx';
import { useApi } from '../../lib/useApi.js';
import { api, errorMessage } from '../../lib/api.js';
import { PRESSURES } from '../../lib/constants.js';
import { fmtDateTime, fmtDay, timeAgo, hoursUntil } from '../../lib/format.js';
import {
  AiBadge, Badge, Button, Card, CardHeader, ErrorNote, Field, PriorityBadge, Spinner, StatusBadge, inputClass, cx, SuccessNote,
} from '../../components/ui.jsx';
import { SignalExplanation } from '../../components/SignalExplanation.jsx';
import { TrendChart } from '../../components/TrendChart.jsx';
import { Timeline } from '../../components/Timeline.jsx';

function useAction(reload) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const run = async (key, fn, success) => {
    setBusy(key);
    setError('');
    setOk('');
    try {
      await fn();
      if (success) setOk(success);
      await reload();
      return true;
    } catch (err) {
      setError(errorMessage(err));
      return false;
    } finally {
      setBusy(null);
    }
  };
  return { busy, error, ok, run };
}

const toLocalInput = (d) => {
  const x = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return x.toISOString().slice(0, 16);
};

function Interactions({ c, interactions, act }) {
  const [form, setForm] = useState({ kind: 'call', summary: '', occurredAt: toLocalInput(new Date()) });
  const submit = async (e) => {
    e.preventDefault();
    const ok = await act.run('interaction', () => api.post(`/staff/cases/${c.id}/interactions`, { kind: form.kind, summary: form.summary, occurredAt: new Date(form.occurredAt).toISOString() }), 'Interaction recorded.');
    if (ok) setForm({ ...form, summary: '' });
  };
  return (
    <Card>
      <CardHeader icon={MessageSquarePlus} title="Support interactions" subtitle="Record each contact. The student sees that contact happened, not your notes." />
      <div className="space-y-4 p-5">
        <form onSubmit={submit} className="space-y-3 rounded-xl bg-soft p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Type">
              <select className={inputClass} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                <option value="call">Phone call</option>
                <option value="meeting">Meeting</option>
                <option value="message">Message</option>
                <option value="email">Email</option>
                <option value="attempt">Tried to reach (no answer)</option>
              </select>
            </Field>
            <Field label="When">
              <input type="datetime-local" className={inputClass} value={form.occurredAt} max={toLocalInput(new Date())} onChange={(e) => setForm({ ...form, occurredAt: e.target.value })} />
            </Field>
          </div>
          <Field label="Summary" hint="Factual and brief. No diagnoses.">
            <textarea className={inputClass} rows={2} required minLength={3} maxLength={1000} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          </Field>
          <Button type="submit" size="sm" loading={act.busy === 'interaction'}>Record interaction</Button>
        </form>
        {interactions.length ? (
          <ul className="divide-y divide-slate-100">
            {interactions.map((i) => (
              <li key={i._id} className="py-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={i.kind === 'attempt' ? 'neutral' : 'blue'}>{i.kind}</Badge>
                  <span className="text-xs text-slate-500">{fmtDateTime(i.occurredAt)} · {i.staff?.name}</span>
                </div>
                <p className="mt-1 text-slate-700">{i.summary}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">No interactions recorded yet.</p>
        )}
      </div>
    </Card>
  );
}

function ConfidentialNotes({ caseId }) {
  const { data, loading, reload } = useApi(`/staff/cases/${caseId}/notes`);
  const [body, setBody] = useState('');
  const act = useAction(reload);
  return (
    <Card className="border-ai/30">
      <CardHeader icon={Lock} iconClass="bg-ai/12 text-ai-ink" title="Confidential counsellor notes" subtitle="Visible only to the counselling team. Never shown to mentors, administrators, the student, or AI." />
      <div className="space-y-3 p-5">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (await act.run('note', () => api.post(`/staff/cases/${caseId}/notes`, { body }), 'Note saved.')) setBody('');
          }}
          className="space-y-2"
        >
          <textarea className={inputClass} rows={3} required minLength={2} maxLength={4000} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Session notes, agreed plan, next steps…" />
          <Button type="submit" size="sm" variant="ai" loading={act.busy === 'note'} icon={Lock}>Save confidential note</Button>
          <ErrorNote>{act.error}</ErrorNote>
        </form>
        {loading ? <Spinner /> : data?.notes.length ? (
          <ul className="space-y-2">
            {data.notes.map((n) => (
              <li key={n.id} className="rounded-xl bg-ai/5 p-3 text-sm">
                <p className="whitespace-pre-wrap text-navy-900">{n.body}</p>
                <p className="mt-1 text-xs text-slate-500">{n.author} · {fmtDateTime(n.createdAt)}</p>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-slate-500">No notes yet.</p>}
      </div>
    </Card>
  );
}

function FollowUps({ c, act }) {
  const [form, setForm] = useState({ dueAt: toLocalInput(new Date(Date.now() + 3 * 86400000)), note: '' });
  const [outcomes, setOutcomes] = useState({});
  return (
    <Card>
      <CardHeader icon={CalendarClock} title="Follow-ups" subtitle="Schedule the next check and record what happened" />
      <div className="space-y-4 p-5">
        <ul className="space-y-2">
          {c.followUps.map((f) => {
            const overdue = !f.completedAt && new Date(f.dueAt) < new Date();
            return (
              <li key={f._id} className={cx('rounded-xl border p-3 text-sm', overdue ? 'border-coral/40 bg-coral/5' : 'border-slate-200')}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{fmtDateTime(f.dueAt)}</span>
                  {f.completedAt ? <Badge tone="green">Done</Badge> : overdue ? <Badge tone="coral">Overdue</Badge> : <Badge tone="blue">Scheduled</Badge>}
                </div>
                {f.note && <p className="mt-1 text-slate-600">{f.note}</p>}
                {f.completedAt ? (
                  <p className="mt-1 text-xs text-slate-500">Outcome: {f.outcome}</p>
                ) : (
                  <div className="mt-2 flex gap-2">
                    <input className={cx(inputClass, 'py-1.5')} placeholder="Outcome" value={outcomes[f._id] || ''} onChange={(e) => setOutcomes({ ...outcomes, [f._id]: e.target.value })} />
                    <Button size="sm" variant="secondary" loading={act.busy === f._id} disabled={(outcomes[f._id] || '').trim().length < 2} onClick={() => act.run(f._id, () => api.patch(`/staff/cases/${c.id}/followups/${f._id}`, { outcome: outcomes[f._id] }), 'Follow-up completed.')}>
                      Complete
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
          {!c.followUps.length && <p className="text-sm text-slate-500">No follow-ups scheduled.</p>}
        </ul>
        {c.status !== 'Resolved' && (
          <form
            className="space-y-2 rounded-xl bg-soft p-3"
            onSubmit={(e) => {
              e.preventDefault();
              act.run('followup', () => api.post(`/staff/cases/${c.id}/followups`, { dueAt: new Date(form.dueAt).toISOString(), note: form.note || undefined }), 'Follow-up scheduled.');
            }}
          >
            <input type="datetime-local" className={inputClass} value={form.dueAt} min={toLocalInput(new Date())} onChange={(e) => setForm({ ...form, dueAt: e.target.value })} required />
            <input className={inputClass} placeholder="What to check (optional)" value={form.note} maxLength={500} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            <Button size="sm" type="submit" icon={CalendarPlus} loading={act.busy === 'followup'}>Schedule follow-up</Button>
          </form>
        )}
      </div>
    </Card>
  );
}

function Appointments({ c, appointments, act }) {
  const [form, setForm] = useState({ start: toLocalInput(new Date(Date.now() + 86400000)), mode: 'in-person', durationMinutes: 45 });
  return (
    <Card>
      <CardHeader icon={CalendarPlus} iconClass="bg-ai/12 text-ai-ink" title="Appointments" />
      <div className="space-y-3 p-5">
        {appointments.map((a) => (
          <div key={a._id} className="rounded-xl border border-slate-200 p-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{fmtDateTime(a.start)} · {a.mode}</span>
              <Badge tone={a.status === 'confirmed' ? 'green' : a.status === 'requested' ? 'blue' : a.status === 'completed' ? 'teal' : 'neutral'}>{a.status}</Badge>
            </div>
            {['requested', 'confirmed'].includes(a.status) && (
              <div className="mt-2 flex flex-wrap gap-2">
                {a.status === 'requested' && <Button size="sm" onClick={() => act.run(a._id, () => api.patch(`/staff/appointments/${a._id}`, { status: 'confirmed' }), 'Appointment confirmed.')}>Confirm</Button>}
                <Button size="sm" variant="secondary" onClick={() => act.run(a._id, () => api.patch(`/staff/appointments/${a._id}`, { status: 'completed' }), 'Marked completed.')}>Completed</Button>
                <Button size="sm" variant="ghost" onClick={() => act.run(a._id, () => api.patch(`/staff/appointments/${a._id}`, { status: 'no-show' }), 'Marked as missed.')}>Missed</Button>
                <Button size="sm" variant="danger" onClick={() => act.run(a._id, () => api.patch(`/staff/appointments/${a._id}`, { status: 'cancelled' }), 'Cancelled.')}>Cancel</Button>
              </div>
            )}
          </div>
        ))}
        {c.status !== 'Resolved' && (
          <form
            className="space-y-2 rounded-xl bg-soft p-3"
            onSubmit={(e) => {
              e.preventDefault();
              act.run('appt', () => api.post('/staff/appointments', { caseId: c.id, start: new Date(form.start).toISOString(), mode: form.mode, durationMinutes: Number(form.durationMinutes) }), 'Appointment booked and shown to the student.');
            }}
          >
            <input type="datetime-local" className={inputClass} value={form.start} min={toLocalInput(new Date())} onChange={(e) => setForm({ ...form, start: e.target.value })} required />
            <div className="grid grid-cols-2 gap-2">
              <select className={inputClass} value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
                <option value="in-person">In person</option>
                <option value="video">Video</option>
                <option value="phone">Phone</option>
              </select>
              <select className={inputClass} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}>
                {[30, 45, 60].map((m) => <option key={m} value={m}>{m} min</option>)}
              </select>
            </div>
            <Button size="sm" type="submit" variant="ai" loading={act.busy === 'appt'}>Book appointment</Button>
          </form>
        )}
      </div>
    </Card>
  );
}

export default function CaseWorkspace() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useApi(`/staff/cases/${id}`);
  const act = useAction(reload);
  const [resolveNote, setResolveNote] = useState('');
  const [escalateReason, setEscalateReason] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const base = `/${user.role}`;

  if (loading) return <Spinner />;
  if (error) return (
    <>
      <Link to={base} className="mb-4 inline-flex items-center gap-1 text-sm text-royal"><ArrowLeft className="size-4" /> Back</Link>
      <ErrorNote>{error}</ErrorNote>
    </>
  );
  const c = data.case;
  const shared = c.shared || {};
  const signalForView = shared.signal?.reasons?.length ? { ...shared.signal, recommendedAction: { text: shared.signal.recommendedAction }, review: c.signal?.review } : null;
  const escalateDue = c.escalationDueAt ? hoursUntil(c.escalationDueAt) : null;

  return (
    <>
      <Link to={base} className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-royal hover:underline"><ArrowLeft className="size-4" /> All cases</Link>

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <PriorityBadge priority={c.priority} />
            <StatusBadge status={c.status} />
            <Badge tone="neutral">{c.type === 'urgent' ? 'Urgent request' : c.type === 'mentor' ? 'Mentor support' : 'Counselling'}</Badge>
            {c.escalation?.escalated && <Badge tone="amber" icon={ArrowUpRight}>Escalated</Badge>}
          </div>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{c.student.name}</h1>
          <p className="text-slate-500">{c.student.department} · Year {c.student.year} · <a className="text-royal hover:underline" href={`mailto:${c.student.email}`}>{c.student.email}</a></p>
          <p className="mt-1 text-sm text-slate-500">Opened {timeAgo(c.createdAt)}{c.contactedAt ? ` · first contact ${fmtDateTime(c.contactedAt)}` : ''}</p>
        </div>
        {escalateDue !== null && c.status === 'New' && (
          <div className={cx('rounded-2xl border px-4 py-3 text-sm', escalateDue < 12 ? 'border-coral/40 bg-coral/8 text-coral-ink' : 'border-warn/40 bg-warn/10 text-warn-ink')}>
            <p className="font-semibold">{escalateDue > 0 ? `Escalates in ${Math.round(escalateDue)} hours` : 'Escalation due now'}</p>
            <p className="text-xs">Record a contact to stop the clock.</p>
          </div>
        )}
      </div>

      <div className="sticky top-[60px] z-20 -mx-1 mb-4 space-y-2 px-1 lg:top-2">
        <ErrorNote>{act.error}</ErrorNote>
        <SuccessNote>{act.ok}</SuccessNote>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {c.type === 'urgent' && (
            <Card className="border-coral/50 bg-coral/5 p-5">
              <p className="flex items-center gap-2 font-semibold text-coral-ink"><LifeBuoy className="size-5" /> Student asked for help now</p>
              <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
                <p className="flex items-center gap-2"><Phone className="size-4 text-slate-500" /> {c.urgent?.phone ? <a className="font-semibold text-royal" href={`tel:${c.urgent.phone}`}>{c.urgent.phone}</a> : 'No number given (use email)'}</p>
                <p className="flex items-center gap-2"><MapPin className="size-4 text-slate-500" /> {c.urgent?.location || 'Location not given'}</p>
                <p>{c.urgent?.canTalkNow ? 'Can talk on the phone now' : 'Prefers not to talk on the phone now'}</p>
              </div>
              {shared.message && <p className="mt-3 rounded-xl bg-white p-3 text-sm"><Quote className="mr-1 inline size-4 text-slate-400" />{shared.message}</p>}
              <p className="mt-3 text-xs text-slate-600">Contact the student directly. If there is immediate danger, follow your institution’s emergency procedure. Recording a call or message claims this case for you.</p>
            </Card>
          )}

          {c.escalation?.escalated && (
            <Card className="border-warn/40 bg-warn/5 p-4 text-sm">
              <p className="font-semibold text-warn-ink">{c.escalation.auto ? 'Escalated automatically' : `Escalated by ${c.escalation.from?.name || 'staff'}`} · {fmtDateTime(c.escalation.at)}</p>
              <p className="mt-1 text-slate-700">{c.escalation.reason}</p>
            </Card>
          )}

          <Card className="border-ai/20">
            <CardHeader
              icon={Sparkles}
              iconClass="bg-ai/12 text-ai-ink"
              title="Handover summary"
              subtitle="Built only from what the student agreed to share. Not an assessment."
              action={c.type !== 'urgent' && <Button size="sm" variant="ghost" icon={RefreshCw} loading={act.busy === 'summary'} onClick={() => act.run('summary', () => api.post(`/staff/cases/${c.id}/summary`))}>Regenerate</Button>}
            />
            <div className="p-5">
              <p className="leading-relaxed text-navy-900">{c.aiSummary?.text}</p>
              <div className="mt-3"><AiBadge source={c.aiSummary?.source} /></div>
            </div>
          </Card>

          <Card>
            <CardHeader icon={ShieldCheck} iconClass="bg-teal/12 text-teal-ink" title="What the student shared" subtitle={c.consent ? `Consent given ${fmtDateTime(c.consent.grantedAt)}${c.consent.revokedAt ? ' · withdrawn' : ''}` : 'Urgent request: name and contact details only'} />
            <div className="space-y-5 p-5">
              {c.consent && <p className="rounded-xl bg-soft p-3 text-xs text-slate-600">“{c.consent.statement}”</p>}
              {signalForView ? (
                <div>
                  <h4 className="mb-2 text-sm font-semibold">Early-warning explanation</h4>
                  <SignalExplanation signal={signalForView} compact audience="staff" />
                </div>
              ) : c.type !== 'urgent' && <p className="text-sm text-slate-500">The early-warning explanation was not shared.</p>}
              {shared.trend?.length > 0 && (
                <div>
                  <h4 className="mb-2 text-sm font-semibold">Check-in scores, last 14 days</h4>
                  <TrendChart data={shared.trend} metrics={['mood', 'stress', 'sleep', 'motivation', 'energy']} formatX={(d) => fmtDay(d)} height={220} />
                </div>
              )}
              {shared.pressures?.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold">Weighing on them:</span>
                  {shared.pressures.map((p) => <Badge key={p} tone="blue">{PRESSURES.find((x) => x.value === p)?.label || p}</Badge>)}
                </div>
              )}
              {shared.message && c.type !== 'urgent' && (
                <blockquote className="rounded-xl border-l-4 border-royal bg-ice/60 p-3 text-sm text-navy-900">{shared.message}</blockquote>
              )}
              <p className="flex items-center gap-1.5 text-xs text-slate-400"><Lock className="size-3.5" /> Private reflections are never shared.</p>
            </div>
          </Card>

          {c.signal && (
            <Card>
              <CardHeader icon={ShieldCheck} title="Review the early-warning signal" subtitle="Your judgement corrects the system. A dismissed signal stops it from being raised again unless things get worse." />
              <div className="space-y-3 p-5">
                {c.signal.review?.decision ? (
                  <p className="text-sm">
                    <Badge tone={c.signal.review.decision === 'confirmed' ? 'green' : 'neutral'}>{c.signal.review.decision === 'confirmed' ? 'Confirmed' : 'Marked not accurate'}</Badge>
                    <span className="ml-2 text-slate-500">{fmtDateTime(c.signal.review.at)}{c.signal.review.note ? ` · ${c.signal.review.note}` : ''}</span>
                  </p>
                ) : null}
                <input className={inputClass} placeholder="Note (optional)" value={reviewNote} maxLength={500} onChange={(e) => setReviewNote(e.target.value)} />
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" icon={ThumbsUp} loading={act.busy === 'confirm'} onClick={() => act.run('confirm', () => api.post(`/staff/cases/${c.id}/signal-review`, { decision: 'confirmed', note: reviewNote || undefined }), 'Signal confirmed.')}>Signal is accurate</Button>
                  <Button size="sm" variant="ghost" icon={ThumbsDown} loading={act.busy === 'dismiss'} onClick={() => act.run('dismiss', () => api.post(`/staff/cases/${c.id}/signal-review`, { decision: 'dismissed', note: reviewNote || undefined }), 'Signal marked as not accurate.')}>Not accurate</Button>
                </div>
              </div>
            </Card>
          )}

          <Interactions c={c} interactions={data.interactions} act={act} />
          {data.canWriteNotes && <ConfidentialNotes caseId={c.id} />}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader icon={Activity} title="Case status" />
            <div className="space-y-4 p-5">
              <div className="grid grid-cols-3 gap-2">
                {['Contacted', 'In Progress'].map((s) => (
                  <Button key={s} size="sm" variant={c.status === s ? 'primary' : 'secondary'} loading={act.busy === s} onClick={() => act.run(s, () => api.patch(`/staff/cases/${c.id}/status`, { status: s }), `Status: ${s}.`)}>{s}</Button>
                ))}
                <Button size="sm" variant={c.status === 'Resolved' ? 'primary' : 'secondary'} disabled={c.status === 'Resolved'} onClick={() => document.getElementById('resolve-note')?.focus()}>Resolved</Button>
              </div>
              {c.status !== 'Resolved' ? (
                <div className="space-y-2 rounded-xl bg-soft p-3">
                  <input id="resolve-note" className={inputClass} placeholder="Resolution note (what was agreed)" value={resolveNote} maxLength={500} onChange={(e) => setResolveNote(e.target.value)} />
                  <Button size="sm" icon={CheckCircle2} className="w-full bg-ok text-navy-950 hover:bg-ok/90" loading={act.busy === 'Resolved'} onClick={() => act.run('Resolved', () => api.patch(`/staff/cases/${c.id}/status`, { status: 'Resolved', note: resolveNote || undefined }), 'Resolved. The student will be asked whether it helped.')}>
                    Mark resolved
                  </Button>
                  <p className="text-xs text-slate-500">Only you can resolve a case. The student is then asked whether it helped; “not yet” reopens it.</p>
                </div>
              ) : (
                <p className="text-sm text-slate-600">Resolved {fmtDateTime(c.resolvedAt)}{c.resolutionNote ? `: ${c.resolutionNote}` : ''}</p>
              )}

              <div>
                <p className="mb-2 text-sm font-medium">Did the student accept support?</p>
                <div className="flex gap-2">
                  <Button size="sm" variant={c.studentResponse === 'accepted' ? 'primary' : 'secondary'} icon={UserCheck} onClick={() => act.run('acc', () => api.post(`/staff/cases/${c.id}/response`, { studentResponse: 'accepted' }), 'Recorded: accepted.')}>Accepted</Button>
                  <Button size="sm" variant={c.studentResponse === 'declined' ? 'primary' : 'secondary'} icon={UserX} onClick={() => act.run('dec', () => api.post(`/staff/cases/${c.id}/response`, { studentResponse: 'declined' }), 'Recorded: declined.')}>Declined</Button>
                </div>
              </div>

              {c.feedback?.helped && (
                <div className="rounded-xl border border-ai/30 bg-ai/5 p-3 text-sm">
                  <p className="font-semibold">Student feedback: {{ yes: 'it helped', somewhat: 'it helped a little', no: 'it has not helped yet' }[c.feedback.helped]}</p>
                  {c.feedback.comment && <p className="mt-1 text-slate-600">“{c.feedback.comment}”</p>}
                  <p className="mt-1 text-xs text-slate-500">{fmtDateTime(c.feedback.at)}</p>
                </div>
              )}
            </div>
          </Card>

          <FollowUps c={c} act={act} />
          {user.role === 'counsellor' && <Appointments c={c} appointments={data.appointments} act={act} />}

          {c.status !== 'Resolved' && (
            <Card>
              <CardHeader icon={ArrowUpRight} iconClass="bg-warn/15 text-warn-ink" title={user.role === 'mentor' ? 'Escalate to counselling' : 'Escalate for specialist support'} subtitle={user.role === 'mentor' ? 'Hands the case to the counselling team with your reason.' : 'Records a referral beyond the counselling team.'} />
              <div className="space-y-2 p-5">
                {user.role === 'mentor' && c.consent && !c.consent.allowEscalation && <p className="text-xs text-coral-ink">The student did not agree to their request being passed on. Ask them first.</p>}
                <textarea className={inputClass} rows={2} placeholder="Reason (at least 5 characters)" value={escalateReason} maxLength={500} onChange={(e) => setEscalateReason(e.target.value)} />
                <Button size="sm" variant="secondary" icon={ArrowUpRight} disabled={escalateReason.trim().length < 5} loading={act.busy === 'esc'} onClick={async () => {
                    if (user.role === 'mentor') {
                      // The case moves to the counselling team, so the mentor no longer has it.
                      try {
                        await api.post(`/staff/cases/${c.id}/escalate`, { reason: escalateReason });
                        navigate(base, { replace: true });
                      } catch (err) {
                        act.run('esc', () => Promise.reject(err));
                      }
                    } else {
                      act.run('esc', () => api.post(`/staff/cases/${c.id}/escalate`, { reason: escalateReason }), 'Escalation recorded.');
                    }
                  }}>
                  Escalate
                </Button>
              </div>
            </Card>
          )}

          <Card>
            <CardHeader icon={History} title="Intervention timeline" />
            <div className="p-5"><Timeline items={c.timeline} /></div>
          </Card>
          <p className="flex items-center gap-1.5 text-xs text-slate-400"><ListTodo className="size-3.5" /> Opening this case and every change is recorded in the audit log.</p>
        </div>
      </div>
    </>
  );
}
