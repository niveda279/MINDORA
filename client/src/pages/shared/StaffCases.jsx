import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Inbox, LifeBuoy, Sparkles, CalendarClock, AlertTriangle, ArrowUpRight, ChevronRight, Timer } from 'lucide-react';
import { useAuth } from '../../lib/auth.jsx';
import { useApi } from '../../lib/useApi.js';
import { NEED_LABELS } from '../../lib/constants.js';
import { fmtDateTime, timeAgo, hoursUntil } from '../../lib/format.js';
import { Badge, Card, PageHeader, PriorityBadge, Spinner, StatusBadge, Stat, Tabs, EmptyState, ErrorNote, cx } from '../../components/ui.jsx';

const SOURCE = { signal: 'Early-warning signal', self: 'Student request', urgent: 'I need help now', appointment: 'Appointment request' };

function CaseRow({ c, base }) {
  const due = c.escalationDueAt ? hoursUntil(c.escalationDueAt) : null;
  return (
    <Link to={`${base}/cases/${c.id}`} className="block">
      <Card className={cx('group flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-lift sm:p-5', c.priority === 'urgent' && c.status !== 'Resolved' && 'border-coral/60 bg-coral/5')}>
        <span className={cx('hidden size-11 shrink-0 place-items-center rounded-xl sm:grid', c.priority === 'urgent' ? 'bg-coral/20 text-coral-ink' : c.signalLevel ? 'bg-warn/15 text-warn-ink' : 'bg-ice text-royal')}>
          {c.priority === 'urgent' ? <LifeBuoy className="size-5" /> : c.signalLevel ? <AlertTriangle className="size-5" /> : <Inbox className="size-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-navy-950">{c.student?.name}</p>
            <span className="text-xs text-slate-500">{c.student?.department} · Year {c.student?.year}</span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <PriorityBadge priority={c.priority} />
            <StatusBadge status={c.status} />
            <Badge tone="neutral">{SOURCE[c.source]}</Badge>
            {c.needs.slice(0, 2).map((n) => <Badge key={n} tone="blue">{NEED_LABELS[n]}</Badge>)}
            {c.escalated && <Badge tone="amber" icon={ArrowUpRight}>Escalated</Badge>}
            {c.priority === 'urgent' && !c.claimed && <Badge tone="coral">Unclaimed: whole team alerted</Badge>}
            {c.feedback && <Badge tone="purple">Feedback: {c.feedback}</Badge>}
          </div>
        </div>
        <div className="hidden shrink-0 text-right text-xs md:block">
          <p className="text-slate-500">Opened {timeAgo(c.createdAt)}</p>
          {c.priority === 'urgent' && !c.contactedAt && <p className="mt-1 font-semibold text-coral-ink">Respond now</p>}
          {due !== null && (
            <p className={cx('mt-1 flex items-center justify-end gap-1 font-medium', due < 12 ? 'text-coral-ink' : 'text-warn-ink')}>
              <Timer className="size-3.5" /> {due > 0 ? `Escalates in ${Math.round(due)} h` : 'Escalation due'}
            </p>
          )}
          {c.nextFollowUp && (
            <p className={cx('mt-1 flex items-center justify-end gap-1', c.nextFollowUp.overdue ? 'font-semibold text-coral-ink' : 'text-slate-600')}>
              <CalendarClock className="size-3.5" /> {c.nextFollowUp.overdue ? 'Follow-up overdue' : `Follow-up ${fmtDateTime(c.nextFollowUp.dueAt)}`}
            </p>
          )}
        </div>
        <ChevronRight className="size-5 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-royal" />
      </Card>
    </Link>
  );
}

export default function StaffCases() {
  const { user } = useAuth();
  const [view, setView] = useState('open');
  const { data, loading, error, reload } = useApi(`/staff/cases?view=${view}`);
  const base = `/${user.role}`;

  // Urgent requests must surface without a manual refresh.
  useEffect(() => {
    const t = setInterval(reload, 30000);
    return () => clearInterval(t);
  }, [reload]);

  const urgent = data?.cases.filter((c) => c.priority === 'urgent' && c.status !== 'Resolved') || [];
  const rest = data?.cases.filter((c) => !(c.priority === 'urgent' && c.status !== 'Resolved')) || [];

  return (
    <>
      <PageHeader
        eyebrow={user.role === 'mentor' ? 'Faculty mentorship' : 'Confidential counselling'}
        title={user.role === 'mentor' ? 'Support cases' : 'Support queue'}
        subtitle={
          user.role === 'mentor'
            ? 'Students who asked for your support and agreed to share. You only see what each student chose to share.'
            : 'Requests routed to counselling, including urgent requests sent to the whole team.'
        }
      />
      {data && (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="Open cases" value={data.counts.open} icon={Inbox} />
          <Stat label="Urgent" value={data.counts.urgent} icon={LifeBuoy} tone="coral" />
          <Stat label="Not yet contacted" value={data.counts.new} hint={`Ordinary cases escalate after ${data.escalationHours} h`} icon={Timer} tone="amber" />
          <Stat label="Overdue follow-ups" value={data.counts.overdueFollowUps} icon={CalendarClock} tone="purple" />
        </div>
      )}
      <div className="mb-4 flex items-center justify-between">
        <Tabs value={view} onChange={setView} tabs={[{ value: 'open', label: 'Open' }, { value: 'resolved', label: 'Resolved' }, { value: 'all', label: 'All' }]} />
        <span className="hidden items-center gap-1.5 text-xs text-slate-400 sm:flex"><Sparkles className="size-3.5" /> Refreshes every 30 seconds</span>
      </div>
      <ErrorNote>{error}</ErrorNote>
      {loading && !data ? (
        <Spinner />
      ) : data?.cases.length ? (
        <div className="space-y-3">
          {urgent.length > 0 && (
            <div className="space-y-3">
              <p className="flex items-center gap-2 text-sm font-semibold text-coral-ink"><LifeBuoy className="size-4" /> Urgent: contact these students first</p>
              {urgent.map((c) => <CaseRow key={c.id} c={c} base={base} />)}
              {rest.length > 0 && <hr className="my-4 border-slate-200" />}
            </div>
          )}
          {rest.map((c) => <CaseRow key={c.id} c={c} base={base} />)}
        </div>
      ) : (
        <Card><EmptyState icon={Inbox} title={view === 'open' ? 'No open cases' : 'Nothing here yet'}>New requests appear here as soon as a student shares them with you.</EmptyState></Card>
      )}
    </>
  );
}
