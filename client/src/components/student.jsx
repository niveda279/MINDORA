import { useState } from 'react';
import { Sparkles, Check, X, UserRound, HeartHandshake, ListChecks, CalendarClock, Undo2, ThumbsUp, Meh, ThumbsDown, ChevronDown, Video, MapPin, Phone } from 'lucide-react';
import { api, errorMessage } from '../lib/api.js';
import { NEED_LABELS } from '../lib/constants.js';
import { fmtDateTime, fmtDate } from '../lib/format.js';
import { Badge, Button, Card, ErrorNote, StatusBadge, inputClass, cx } from './ui.jsx';
import { Timeline } from './Timeline.jsx';

const PATHWAY = {
  'self-help': { label: 'Self-help step', icon: ListChecks, tone: 'teal' },
  mentor: { label: 'Faculty mentor', icon: UserRound, tone: 'blue' },
  counsellor: { label: 'Counsellor', icon: HeartHandshake, tone: 'purple' },
};

export function RecommendationCard({ rec, onChange, onRequest }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const p = PATHWAY[rec.pathway];
  const respond = async (decision) => {
    setBusy(decision);
    setError('');
    try {
      await api.post(`/student/recommendations/${rec._id}/respond`, { decision });
      onChange?.();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };
  return (
    <Card className={cx('flex flex-col p-5 transition hover:shadow-lift', rec.status === 'declined' && 'opacity-60')}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={p.tone} icon={p.icon}>{p.label}</Badge>
        <Badge tone="neutral">{NEED_LABELS[rec.need]}</Badge>
        {rec.source === 'ai' && <Badge tone="purple" icon={Sparkles}>Personalised by AI</Badge>}
      </div>
      <h3 className="mt-3 font-semibold text-navy-950">{rec.title}</h3>
      <p className="mt-1 text-sm text-slate-600">{rec.description}</p>
      <ul className="mt-3 space-y-1.5">
        {rec.steps.map((s) => (
          <li key={s} className="flex gap-2 text-sm text-slate-700">
            <Check className="mt-0.5 size-4 shrink-0 text-teal-ink" aria-hidden /> {s}
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-4">
        <ErrorNote>{error}</ErrorNote>
        {rec.status === 'suggested' ? (
          <div className="flex flex-wrap gap-2">
            {rec.pathway === 'self-help' ? (
              <Button size="sm" icon={Check} loading={busy === 'accepted'} onClick={() => respond('accepted')}>I’ll try this</Button>
            ) : (
              <Button size="sm" icon={p.icon} onClick={() => onRequest?.(rec.pathway, rec._id)}>
                {rec.pathway === 'mentor' ? 'Talk to my mentor' : 'Request a counsellor'}
              </Button>
            )}
            <Button size="sm" variant="ghost" icon={X} loading={busy === 'declined'} onClick={() => respond('declined')}>Not for me</Button>
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            {rec.status === 'accepted' ? 'You accepted this suggestion.' : 'You declined this suggestion.'}{' '}
            <button className="font-medium text-royal hover:underline" onClick={() => respond(rec.status === 'accepted' ? 'declined' : 'accepted')}>Change</button>
          </p>
        )}
      </div>
    </Card>
  );
}

const FEEDBACK = [
  { value: 'yes', label: 'Yes, it helped', icon: ThumbsUp, cls: 'hover:border-ok hover:bg-ok/10' },
  { value: 'somewhat', label: 'A little', icon: Meh, cls: 'hover:border-warn hover:bg-warn/10' },
  { value: 'no', label: 'Not yet', icon: ThumbsDown, cls: 'hover:border-coral hover:bg-coral/10' },
];

export function FeedbackPrompt({ supportCase, onDone }) {
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const send = async (helped) => {
    setBusy(helped);
    setError('');
    try {
      await api.post(`/student/cases/${supportCase.id}/feedback`, { helped, comment: comment.trim() || undefined });
      onDone?.();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="rounded-2xl border border-ai/25 bg-ai/5 p-4">
      <p className="font-display font-semibold text-navy-950">Did this support actually help?</p>
      <p className="mt-0.5 text-sm text-slate-600">Your answer goes to {supportCase.assignedTo?.name || 'your supporter'}. “Not yet” reopens the request so they can follow up.</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {FEEDBACK.map((f) => (
          <button key={f.value} disabled={Boolean(busy)} onClick={() => send(f.value)} className={cx('flex flex-col items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-3 text-sm font-medium transition', f.cls)}>
            <f.icon className="size-5" aria-hidden />
            {busy === f.value ? 'Sending…' : f.label}
          </button>
        ))}
      </div>
      <input className={cx(inputClass, 'mt-3')} placeholder="Anything to add? (optional)" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} />
      <ErrorNote>{error}</ErrorNote>
    </div>
  );
}

const MODE_ICON = { 'in-person': MapPin, video: Video, phone: Phone };
const TYPE_LABEL = { mentor: 'Faculty mentor support', counsellor: 'Confidential counselling', urgent: 'Urgent help request' };

export function StudentCaseCard({ c, onChange, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const nextFollowUp = c.followUps.filter((f) => !f.completedAt).sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt))[0];
  const canGiveFeedback = (c.contactedAt || c.status === 'Resolved') && c.studentResponse !== 'declined';
  // Ask once contact has happened, and again if the case was resolved after the last answer.
  const askFeedback = canGiveFeedback && (!c.feedback || (c.resolvedAt && new Date(c.feedback.at) < new Date(c.resolvedAt)));

  const withdraw = async () => {
    setBusy(true);
    try {
      await api.post(`/student/cases/${c.id}/withdraw`);
      onChange?.();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const cancelAppt = async (id) => {
    try {
      await api.post(`/student/appointments/${id}/cancel`);
      onChange?.();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <Card className="overflow-hidden">
      <button className="flex w-full items-center justify-between gap-4 p-5 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={c.status} />
            {c.type === 'urgent' && <Badge tone="coral">Urgent</Badge>}
            {c.escalated && <Badge tone="amber">Passed to counselling team</Badge>}
            {c.feedback && <Badge tone="purple">Feedback: {{ yes: 'helped', somewhat: 'helped a little', no: 'not yet' }[c.feedback.helped]}</Badge>}
          </div>
          <p className="mt-2 font-semibold text-navy-950">{TYPE_LABEL[c.type]}</p>
          <p className="text-sm text-slate-500">
            {c.assignedTo ? `With ${c.assignedTo.name}` : 'With the counselling team'} · requested {fmtDate(c.createdAt)}
            {nextFollowUp && ` · follow-up ${fmtDateTime(nextFollowUp.dueAt)}`}
          </p>
        </div>
        <ChevronDown className={cx('size-5 shrink-0 text-slate-400 transition', open && 'rotate-180')} aria-hidden />
      </button>
      {askFeedback && (
        <div className="px-5 pb-5">
          <FeedbackPrompt supportCase={c} onDone={onChange} />
        </div>
      )}
      {open && (
        <div className="grid gap-6 border-t border-slate-100 p-5 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <h4 className="mb-3 text-sm font-semibold text-navy-900">What has happened</h4>
            <Timeline items={c.timeline} />
          </div>
          <div className="space-y-4">
            {c.appointments?.length > 0 && (
              <div>
                <h4 className="mb-2 text-sm font-semibold text-navy-900">Appointments</h4>
                <ul className="space-y-2">
                  {c.appointments.map((a) => {
                    const Icon = MODE_ICON[a.mode] || CalendarClock;
                    return (
                      <li key={a.id} className="flex items-center justify-between gap-2 rounded-xl bg-soft p-3 text-sm">
                        <span className="flex items-center gap-2"><Icon className="size-4 text-royal" />{fmtDateTime(a.start)} · {a.counsellor}</span>
                        <span className="flex items-center gap-2">
                          <Badge tone={a.status === 'confirmed' ? 'green' : a.status === 'requested' ? 'blue' : 'neutral'}>{a.status}</Badge>
                          {['requested', 'confirmed'].includes(a.status) && (
                            <button className="text-xs text-coral-ink hover:underline" onClick={() => cancelAppt(a.id)}>Cancel</button>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {c.consent && (
              <div className="rounded-xl border border-slate-200 p-3 text-xs text-slate-600">
                <p className="mb-1 font-semibold text-navy-900">What you agreed to share</p>
                {c.consent.statement}
                {c.consent.revokedAt && <p className="mt-1 font-medium text-coral-ink">Withdrawn {fmtDate(c.consent.revokedAt)}</p>}
              </div>
            )}
            {c.status !== 'Resolved' && c.type !== 'urgent' && (
              <Button size="sm" variant="danger" icon={Undo2} loading={busy} onClick={withdraw}>Withdraw request and sharing</Button>
            )}
            <ErrorNote>{error}</ErrorNote>
          </div>
        </div>
      )}
    </Card>
  );
}
