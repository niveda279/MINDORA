import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Video, MapPin, Phone } from 'lucide-react';
import { useApi } from '../../lib/useApi.js';
import { api, errorMessage } from '../../lib/api.js';
import { fmtDateTime } from '../../lib/format.js';
import { Badge, Button, Card, PageHeader, Spinner, EmptyState, ErrorNote } from '../../components/ui.jsx';

const ICON = { 'in-person': MapPin, video: Video, phone: Phone };
const TONE = { requested: 'blue', confirmed: 'green', completed: 'teal', cancelled: 'neutral', 'no-show': 'amber' };

export default function Appointments() {
  const { data, loading, reload } = useApi('/staff/appointments');
  const [error, setError] = useState('');
  if (loading) return <Spinner />;
  const update = async (id, status) => {
    setError('');
    try {
      await api.patch(`/staff/appointments/${id}`, { status });
      reload();
    } catch (err) {
      setError(errorMessage(err));
    }
  };
  const now = Date.now();
  const upcoming = data.appointments.filter((a) => new Date(a.end) >= now && ['requested', 'confirmed'].includes(a.status));
  const past = data.appointments.filter((a) => !upcoming.includes(a)).reverse();

  const Row = ({ a }) => {
    const Icon = ICON[a.mode];
    return (
      <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-ai/12 text-ai-ink"><Icon className="size-5" /></span>
          <div>
            <p className="font-medium">{fmtDateTime(a.start)}</p>
            <p className="text-sm text-slate-500">{a.student?.name} · {a.student?.department} · {a.mode}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={TONE[a.status]}>{a.status}</Badge>
          {a.status === 'requested' && <Button size="sm" onClick={() => update(a.id, 'confirmed')}>Confirm</Button>}
          {['requested', 'confirmed'].includes(a.status) && new Date(a.start) <= now + 3600000 && <Button size="sm" variant="secondary" onClick={() => update(a.id, 'completed')}>Completed</Button>}
          {['requested', 'confirmed'].includes(a.status) && <Button size="sm" variant="ghost" onClick={() => update(a.id, 'cancelled')}>Cancel</Button>}
          {a.caseId && <Link to={`/counsellor/cases/${a.caseId}`} className="text-sm font-medium text-royal hover:underline">Open case</Link>}
        </div>
      </li>
    );
  };

  return (
    <>
      <PageHeader eyebrow="Confidential counselling" title="Appointments" subtitle="Requests from students and sessions you have booked." />
      <ErrorNote>{error}</ErrorNote>
      <h2 className="mb-3 mt-2 font-semibold">Upcoming</h2>
      {upcoming.length ? <Card className="overflow-hidden"><ul className="divide-y divide-slate-100">{upcoming.map((a) => <Row key={a.id} a={a} />)}</ul></Card> : <Card><EmptyState icon={CalendarDays} title="No upcoming appointments" /></Card>}
      <h2 className="mb-3 mt-8 font-semibold">Recent</h2>
      {past.length ? <Card className="overflow-hidden"><ul className="divide-y divide-slate-100">{past.map((a) => <Row key={a.id} a={a} />)}</ul></Card> : <p className="text-sm text-slate-500">Nothing in the last two weeks.</p>}
    </>
  );
}
