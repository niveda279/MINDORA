import { useEffect, useState } from 'react';
import { Settings as Cog, Phone, Plus, Trash2, Timer, PlayCircle } from 'lucide-react';
import { useApi } from '../../lib/useApi.js';
import { api, errorMessage } from '../../lib/api.js';
import { Button, Card, CardHeader, ErrorNote, Field, PageHeader, Spinner, SuccessNote, inputClass } from '../../components/ui.jsx';

export default function Settings() {
  const { data, loading, reload } = useApi('/admin/settings');
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState({});
  const [busy, setBusy] = useState(false);
  const [sim, setSim] = useState(0);
  const [run, setRun] = useState(null);

  useEffect(() => {
    if (data) {
      const s = data.settings;
      setForm({
        institutionName: s.institutionName,
        escalationHours: s.escalationHours,
        supportHoursText: s.supportHoursText,
        emergencyNumber: s.emergencyNumber,
        urgentContacts: s.urgentContacts.map(({ name, role, phone, hours }) => ({ name, role: role || '', phone, hours: hours || '' })),
      });
    }
  }, [data]);

  if (loading || !form) return <Spinner />;
  const setContact = (i, k, val) => setForm({ ...form, urgentContacts: form.urgentContacts.map((c, j) => (j === i ? { ...c, [k]: val } : c)) });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({});
    try {
      await api.put('/admin/settings', { ...form, escalationHours: Number(form.escalationHours) });
      setMsg({ ok: 'Settings saved. Urgent contacts update everywhere immediately.' });
      reload();
    } catch (err) {
      setMsg({ error: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };
  const runEscalation = async () => {
    setRun({ busy: true });
    try {
      const { data: r } = await api.post('/admin/escalation/run', { simulateHours: Number(sim) });
      setRun({ result: r });
    } catch (err) {
      setRun({ error: errorMessage(err) });
    }
  };

  return (
    <>
      <PageHeader eyebrow="Administration" title="Support settings" subtitle="Institution-wide settings for urgent support and escalation." />
      <form onSubmit={save} className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader icon={Phone} iconClass="bg-coral/15 text-coral-ink" title="Urgent human-support contacts" subtitle="Shown on “I need help now” everywhere, including to visitors who are not signed in. Works without AI." />
          <div className="space-y-3 p-5">
            <Field label="Emergency number"><input className={inputClass} value={form.emergencyNumber} onChange={(e) => setForm({ ...form, emergencyNumber: e.target.value })} required /></Field>
            {form.urgentContacts.map((c, i) => (
              <div key={i} className="grid gap-2 rounded-xl bg-soft p-3 sm:grid-cols-2">
                <input className={inputClass} placeholder="Name" value={c.name} onChange={(e) => setContact(i, 'name', e.target.value)} required />
                <input className={inputClass} placeholder="Phone" value={c.phone} onChange={(e) => setContact(i, 'phone', e.target.value)} required />
                <input className={inputClass} placeholder="Role" value={c.role} onChange={(e) => setContact(i, 'role', e.target.value)} />
                <div className="flex gap-2">
                  <input className={inputClass} placeholder="Hours, e.g. Mon–Fri 9–17" value={c.hours} onChange={(e) => setContact(i, 'hours', e.target.value)} />
                  <button type="button" disabled={form.urgentContacts.length <= 1} onClick={() => setForm({ ...form, urgentContacts: form.urgentContacts.filter((_, j) => j !== i) })} className="rounded-lg px-2 text-slate-400 hover:text-coral-ink disabled:opacity-30" aria-label="Remove contact"><Trash2 className="size-4" /></button>
                </div>
              </div>
            ))}
            <Button type="button" size="sm" variant="secondary" icon={Plus} disabled={form.urgentContacts.length >= 10} onClick={() => setForm({ ...form, urgentContacts: [...form.urgentContacts, { name: '', role: '', phone: '', hours: '' }] })}>Add contact</Button>
          </div>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader icon={Cog} title="Institution" />
            <div className="space-y-3 p-5">
              <Field label="Institution name"><input className={inputClass} value={form.institutionName} onChange={(e) => setForm({ ...form, institutionName: e.target.value })} required /></Field>
              <Field label="Support hours statement" hint="Be accurate. Do not promise 24/7 support unless your institution provides it.">
                <textarea className={inputClass} rows={3} value={form.supportHoursText} onChange={(e) => setForm({ ...form, supportHoursText: e.target.value })} required />
              </Field>
              <Field label="Escalate ordinary cases after (hours)" hint="Cases with no first contact are moved to the counselling team. Urgent requests never wait for this.">
                <input type="number" min={1} max={336} className={inputClass} value={form.escalationHours} onChange={(e) => setForm({ ...form, escalationHours: e.target.value })} required />
              </Field>
            </div>
          </Card>
          <div className="space-y-2"><ErrorNote>{msg.error}</ErrorNote><SuccessNote>{msg.ok}</SuccessNote></div>
          <Button type="submit" size="lg" loading={busy}>Save settings</Button>
        </div>
      </form>

      <Card className="mt-6">
        <CardHeader icon={Timer} iconClass="bg-warn/15 text-warn-ink" title="Escalation check" subtitle="Runs automatically every 15 minutes. You can run it now." />
        <div className="space-y-3 p-5">
          {data.allowTimeSimulation && (
            <Field label="Simulate time passing (hours)" hint="Rehearsal only: runs the same rule as if this many hours had passed. Turned off in production.">
              <input type="number" min={0} max={336} className={`${inputClass} max-w-40`} value={sim} onChange={(e) => setSim(e.target.value)} />
            </Field>
          )}
          <Button variant="secondary" icon={PlayCircle} loading={run?.busy} onClick={runEscalation}>Run escalation check</Button>
          {run?.result && (
            <SuccessNote>
              {run.result.escalated.length
                ? `${run.result.escalated.length} case${run.result.escalated.length > 1 ? 's' : ''} escalated: ${run.result.escalated.map((e) => `moved to ${e.to || 'the counselling team'}`).join('; ')}.`
                : `No cases waiting longer than ${run.result.escalationHours} hours.`}
            </SuccessNote>
          )}
          <ErrorNote>{run?.error}</ErrorNote>
        </div>
      </Card>
    </>
  );
}
