import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { useApi } from '../../lib/useApi.js';
import { api, errorMessage } from '../../lib/api.js';
import { fmtDay } from '../../lib/format.js';
import { Button, Card, CardHeader, Field, PageHeader, Spinner, ErrorNote, SuccessNote, inputClass, cx } from '../../components/ui.jsx';

const DAYS = [['Mon', 1], ['Tue', 2], ['Wed', 3], ['Thu', 4], ['Fri', 5], ['Sat', 6], ['Sun', 0]];

export default function Availability() {
  const { data, loading, reload } = useApi('/staff/availability');
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({});

  useEffect(() => {
    if (data) setForm(data.availability || { days: [1, 2, 3, 4, 5], start: '10:00', end: '16:00', slotMinutes: 45 });
  }, [data]);

  if (loading || !form) return <Spinner />;
  const save = async () => {
    setBusy(true);
    setMsg({});
    try {
      await api.put('/staff/availability', { ...form, slotMinutes: Number(form.slotMinutes) });
      setMsg({ ok: 'Availability saved. Students now see these times.' });
      reload();
    } catch (err) {
      setMsg({ error: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageHeader eyebrow="Confidential counselling" title="Availability" subtitle={`The times students can request. Time zone: ${data.timezone}.`} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader icon={Clock} title="Weekly hours" />
          <div className="space-y-4 p-5">
            <div className="flex flex-wrap gap-2">
              {DAYS.map(([label, n]) => {
                const on = form.days.includes(n);
                return (
                  <button key={n} type="button" aria-pressed={on} onClick={() => setForm({ ...form, days: on ? form.days.filter((d) => d !== n) : [...form.days, n] })} className={cx('w-12 rounded-xl border py-2 text-sm font-medium', on ? 'border-royal bg-royal text-white' : 'border-slate-200 text-slate-600')}>
                    {label}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Field label="From"><input type="time" className={inputClass} value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></Field>
              <Field label="Until"><input type="time" className={inputClass} value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} /></Field>
              <Field label="Session">
                <select className={inputClass} value={form.slotMinutes} onChange={(e) => setForm({ ...form, slotMinutes: e.target.value })}>
                  {[30, 45, 60].map((m) => <option key={m} value={m}>{m} min</option>)}
                </select>
              </Field>
            </div>
            <ErrorNote>{msg.error}</ErrorNote>
            <SuccessNote>{msg.ok}</SuccessNote>
            <Button onClick={save} loading={busy}>Save availability</Button>
          </div>
        </Card>
        <Card>
          <CardHeader icon={Clock} iconClass="bg-teal/12 text-teal-ink" title="Free slots this week" subtitle="Already-booked times are removed" />
          <div className="space-y-3 p-5">
            {data.preview.days.length ? data.preview.days.map((d) => (
              <div key={d.day}>
                <p className="mb-1 text-sm font-medium">{fmtDay(d.day, { weekday: 'long', day: 'numeric', month: 'short' })}</p>
                <div className="flex flex-wrap gap-1.5">{d.slots.map((s) => <span key={s.start} className="rounded-lg bg-teal/12 px-2 py-1 text-xs font-medium text-teal-ink">{s.time}</span>)}</div>
              </div>
            )) : <p className="text-sm text-slate-500">No free slots in the next 7 days.</p>}
          </div>
        </Card>
      </div>
    </>
  );
}
