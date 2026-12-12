import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { UserRound, HeartHandshake, Sparkles, Mail, Clock, CalendarPlus, Inbox } from 'lucide-react';
import { useApi } from '../../lib/useApi.js';
import { api, errorMessage } from '../../lib/api.js';
import { Card, CardHeader, PageHeader, Spinner, Button, SuccessNote, ErrorNote, EmptyState, Field, inputClass } from '../../components/ui.jsx';
import { RecommendationCard, StudentCaseCard } from '../../components/student.jsx';
import { ConsentDialog } from '../../components/ConsentDialog.jsx';
import { AppointmentPicker } from '../../components/AppointmentPicker.jsx';
import { HelpNowButton } from '../../components/HelpNow.jsx';

function BookMore({ openCounselling, onDone }) {
  const [slot, setSlot] = useState(null);
  const [mode, setMode] = useState('in-person');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const counsellorId = openCounselling.counsellorId;
  const book = async () => {
    setBusy(true);
    setError('');
    try {
      await api.post('/student/appointments', { start: slot, mode, counsellorId });
      setSlot(null);
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  if (!counsellorId) return null;
  return (
    <Card>
      <CardHeader icon={CalendarPlus} iconClass="bg-ai/12 text-ai-ink" title={`Book an appointment with ${openCounselling.name}`} subtitle="For your open counselling request" />
      <div className="space-y-3 p-5">
        <AppointmentPicker counsellorId={counsellorId} value={slot} onChange={setSlot} />
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Meeting type">
            <select className={inputClass} value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="in-person">In person</option>
              <option value="video">Video call</option>
              <option value="phone">Phone call</option>
            </select>
          </Field>
          <Button disabled={!slot} loading={busy} onClick={book}>Request this time</Button>
        </div>
        <ErrorNote>{error}</ErrorNote>
      </div>
    </Card>
  );
}

export default function Support() {
  const location = useLocation();
  const navigate = useNavigate();
  const support = useApi('/student/support');
  const recs = useApi('/student/recommendations');
  const cases = useApi('/student/cases');
  const insights = useApi('/student/insights');
  const [dialog, setDialog] = useState(null);
  const [done, setDone] = useState('');

  useEffect(() => {
    if (location.state?.request) {
      setDialog({ type: location.state.request, recommendationId: location.state.recommendationId });
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate]);

  if (support.loading || cases.loading) return <Spinner />;
  const list = cases.data?.cases || [];
  const openMentor = list.find((c) => c.type === 'mentor' && c.status !== 'Resolved');
  const openCounsellor = list.find((c) => c.type === 'counsellor' && c.status !== 'Resolved');
  const hasSignal = Boolean(insights.data?.current);
  const suggestions = (recs.data?.recommendations || []).filter((r) => r.status === 'suggested');
  const answered = (recs.data?.recommendations || []).filter((r) => r.status !== 'suggested').slice(0, 4);
  const counsellorForBooking = openCounsellor?.assignedTo && { id: openCounsellor.assignedTo.id, name: openCounsellor.assignedTo.name };

  const reloadAll = () => {
    cases.reload();
    recs.reload();
  };

  return (
    <>
      <PageHeader
        eyebrow="Human support"
        title="Support options"
        subtitle="Suggestions you can try yourself, and real people you can reach, always with your consent."
        action={<HelpNowButton />}
      />
      <SuccessNote>{done}</SuccessNote>

      <div className="mt-4 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader icon={UserRound} title="Faculty mentor" subtitle="Academic planning, workload and next steps" />
          <div className="p-5">
            {support.data?.mentor ? (
              <>
                <p className="font-semibold">{support.data.mentor.name}</p>
                <p className="text-sm text-slate-500">{support.data.mentor.title}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500"><Mail className="size-3.5" /> {support.data.mentor.email}</p>
              </>
            ) : (
              <p className="text-sm text-slate-500">No mentor assigned yet. We will match you when one is available.</p>
            )}
            <p className="mt-3 text-xs text-slate-500">Mentors only see what you choose to share. They never see your journal or any counselling notes.</p>
            <Button className="mt-4" icon={UserRound} disabled={Boolean(openMentor) || !support.data?.mentor} onClick={() => setDialog({ type: 'mentor' })}>
              {openMentor ? 'Request already open' : 'Request a conversation'}
            </Button>
          </div>
        </Card>

        <Card>
          <CardHeader icon={HeartHandshake} iconClass="bg-ai/12 text-ai-ink" title="Confidential counsellor" subtitle="A private space to talk things through" />
          <div className="p-5">
            <ul className="space-y-1 text-sm">
              {support.data?.counsellors.map((c) => <li key={c.id}><span className="font-medium">{c.name}</span>{c.title && <span className="text-slate-500">, {c.title}</span>}</li>)}
            </ul>
            <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-500"><Clock className="mt-0.5 size-3.5 shrink-0" /> {support.data?.supportHoursText}</p>
            <p className="mt-2 text-xs text-slate-500">Counsellor notes are confidential to the counselling team. Your mentor and administrators cannot read them.</p>
            <Button className="mt-4" variant="ai" icon={HeartHandshake} disabled={Boolean(openCounsellor)} onClick={() => setDialog({ type: 'counsellor' })}>
              {openCounsellor ? 'Request already open' : 'Request support or book'}
            </Button>
          </div>
        </Card>
      </div>

      {openCounsellor && counsellorForBooking && (
        <div className="mt-5">
          <BookMore openCounselling={{ counsellorId: counsellorForBooking.id, name: counsellorForBooking.name }} onDone={() => { setDone('Appointment requested. Your counsellor will confirm it.'); cases.reload(); }} />
        </div>
      )}

      <section className="mt-10">
        <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold"><Sparkles className="size-5 text-ai" /> Suggestions for you</h2>
        <p className="mb-4 text-sm text-slate-500">Based on the changes in your own check-ins. Supportive ideas, not medical advice. Accept or decline any of them.</p>
        {suggestions.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {suggestions.map((r) => <RecommendationCard key={r._id} rec={r} onChange={recs.reload} onRequest={(type, recommendationId) => setDialog({ type, recommendationId })} />)}
          </div>
        ) : (
          <Card><EmptyState icon={Sparkles} title="No new suggestions">Suggestions appear when your check-ins move away from your usual pattern.</EmptyState></Card>
        )}
        {answered.length > 0 && (
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {answered.map((r) => <RecommendationCard key={r._id} rec={r} onChange={recs.reload} onRequest={(type, recommendationId) => setDialog({ type, recommendationId })} />)}
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="mb-4 text-lg font-semibold">Your support requests</h2>
        {list.length ? (
          <div className="space-y-3">{list.map((c, i) => <StudentCaseCard key={c.id} c={c} onChange={reloadAll} defaultOpen={i === 0 && c.status !== 'Resolved'} />)}</div>
        ) : (
          <Card><EmptyState icon={Inbox} title="No requests yet">When you ask for support, every step (contact, meetings, follow-ups) appears here.</EmptyState></Card>
        )}
      </section>

      <ConsentDialog
        open={Boolean(dialog)}
        type={dialog?.type}
        recommendationId={dialog?.recommendationId}
        support={support.data}
        hasSignal={hasSignal}
        onClose={() => setDialog(null)}
        onDone={(d) => {
          setDialog(null);
          setDone(`Request sent to ${d.assignedTo.name}. You can follow it below.`);
          reloadAll();
        }}
      />
    </>
  );
}
