import { useState } from 'react';
import { UserPlus, KeyRound, Power } from 'lucide-react';
import { useApi } from '../../lib/useApi.js';
import { api, errorMessage } from '../../lib/api.js';
import { fmtDate } from '../../lib/format.js';
import { Badge, Button, Card, CardHeader, ErrorNote, Field, Modal, PageHeader, Spinner, SuccessNote, inputClass } from '../../components/ui.jsx';

const ROLE_TONE = { mentor: 'blue', counsellor: 'purple', admin: 'navy' };
const EMPTY = { name: '', email: '', role: 'mentor', title: '', department: '', password: '' };

export default function Staff() {
  const { data, loading, reload } = useApi('/admin/staff');
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState({});
  const [busy, setBusy] = useState(false);
  const [reset, setReset] = useState(null);
  const [pw, setPw] = useState('');

  if (loading) return <Spinner />;

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({});
    try {
      await api.post('/admin/staff', { ...form, title: form.title || undefined, department: form.department || undefined });
      setMsg({ ok: `${form.name} can now sign in with the temporary password you set.` });
      setForm(EMPTY);
      reload();
    } catch (err) {
      setMsg({ error: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };
  const toggle = async (s) => {
    setMsg({});
    try {
      await api.patch(`/admin/staff/${s.id}`, { active: !s.active });
      reload();
    } catch (err) {
      setMsg({ error: errorMessage(err) });
    }
  };
  const doReset = async () => {
    try {
      await api.post(`/admin/staff/${reset.id}/reset-password`, { password: pw });
      setMsg({ ok: `Password reset for ${reset.name}.` });
      setReset(null);
      setPw('');
    } catch (err) {
      setMsg({ error: errorMessage(err) });
    }
  };

  return (
    <>
      <PageHeader eyebrow="Administration" title="Staff accounts" subtitle="Only administrators can create mentor, counsellor and administrator accounts. There is no public staff sign-up." />
      <div className="mb-4 space-y-2"><ErrorNote>{msg.error}</ErrorNote><SuccessNote>{msg.ok}</SuccessNote></div>
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-soft text-left text-xs text-slate-500">
                <tr><th className="px-5 py-3 font-medium">Name</th><th className="font-medium">Role</th><th className="font-medium">Department</th><th className="font-medium">Last sign-in</th><th className="px-5 font-medium text-right">Actions</th></tr>
              </thead>
              <tbody>
                {data.staff.map((s) => (
                  <tr key={s.id} className="border-t border-slate-100">
                    <td className="px-5 py-3">
                      <p className="font-medium">{s.name} {!s.active && <Badge tone="neutral">Inactive</Badge>}</p>
                      <p className="text-xs text-slate-500">{s.email}{s.title ? ` · ${s.title}` : ''}</p>
                    </td>
                    <td><Badge tone={ROLE_TONE[s.role]}>{s.role}</Badge>{s.role === 'mentor' && <span className="ml-1 text-xs text-slate-500">{s.mentees} mentees</span>}</td>
                    <td className="text-slate-600">{s.department || '—'}</td>
                    <td className="text-slate-600">{s.lastLoginAt ? fmtDate(s.lastLoginAt) : 'Never'}</td>
                    <td className="px-5 text-right whitespace-nowrap">
                      <button onClick={() => setReset(s)} className="rounded-lg p-2 text-slate-500 hover:bg-ice hover:text-royal" title="Reset password" aria-label={`Reset password for ${s.name}`}><KeyRound className="size-4" /></button>
                      <button onClick={() => toggle(s)} className="rounded-lg p-2 text-slate-500 hover:bg-coral/10 hover:text-coral-ink" title={s.active ? 'Deactivate' : 'Reactivate'} aria-label={`${s.active ? 'Deactivate' : 'Reactivate'} ${s.name}`}><Power className="size-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card>
          <CardHeader icon={UserPlus} title="Add a staff member" />
          <form onSubmit={create} className="space-y-3 p-5">
            <Field label="Full name"><input className={inputClass} required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Email"><input type="email" className={inputClass} required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Role">
                <select className={inputClass} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="mentor">Faculty mentor</option>
                  <option value="counsellor">Counsellor</option>
                  <option value="admin">Administrator</option>
                </select>
              </Field>
              <Field label="Department">
                <select className={inputClass} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
                  <option value="">None</option>
                  {data.departments.map((d) => <option key={d}>{d}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Job title (optional)"><input className={inputClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Temporary password" hint="At least 10 characters with a number. Share it securely."><input type="password" className={inputClass} required minLength={10} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" /></Field>
            <Button type="submit" loading={busy} icon={UserPlus} className="w-full">Create account</Button>
          </form>
        </Card>
      </div>
      <Modal open={Boolean(reset)} onClose={() => setReset(null)} title={`Reset password for ${reset?.name || ''}`}>
        <div className="space-y-3">
          <Field label="New temporary password" hint="At least 10 characters with a number"><input type="password" className={inputClass} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></Field>
          <Button onClick={doReset} disabled={pw.length < 10}>Reset password</Button>
        </div>
      </Modal>
    </>
  );
}
