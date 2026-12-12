import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LifeBuoy, Phone, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { api, errorMessage } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { Button, Modal, ErrorNote, Field, inputClass, cx } from './ui.jsx';

/**
 * Urgent human support. Works without AI: contacts come from institutional
 * settings, and a signed-in student's request goes straight to every counsellor.
 */
export function HelpNowDialog({ open, onClose }) {
  const { user } = useAuth();
  const [info, setInfo] = useState(null);
  const [form, setForm] = useState({ message: '', phone: '', location: '', canTalkNow: true });
  const [sent, setSent] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open && !info) api.get('/public/support-info').then((r) => setInfo(r.data)).catch(() => setInfo({ urgentContacts: [], emergencyNumber: '112' }));
    if (!open) {
      setSent(null);
      setError('');
    }
  }, [open, info]);

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/student/urgent', {
        message: form.message || undefined,
        phone: form.phone || undefined,
        location: form.location || undefined,
        canTalkNow: form.canTalkNow,
      });
      setSent(data);
    } catch (err) {
      setError(`${errorMessage(err)} Please call one of the numbers below.`);
    } finally {
      setBusy(false);
    }
  };

  const contacts = sent?.urgentContacts || info?.urgentContacts || [];
  const emergency = sent?.emergencyNumber || info?.emergencyNumber || '112';

  return (
    <Modal open={open} onClose={onClose} title="I need help now">
      <div className="space-y-5">
        <div className="flex gap-3 rounded-2xl border border-coral/40 bg-coral/10 p-4">
          <ShieldAlert className="size-6 shrink-0 text-coral-ink" aria-hidden />
          <div className="text-sm text-navy-950">
            <p className="font-semibold">If you or someone else is in immediate danger, call {emergency} now.</p>
            <p className="mt-1 text-slate-700">Mindora is not an emergency service. The people below are real humans who can help.</p>
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-navy-900">Call someone now</h3>
          <ul className="space-y-2">
            <li>
              <a href={`tel:${emergency}`} className="flex items-center justify-between rounded-xl bg-navy-950 px-4 py-3 text-white hover:bg-navy-900">
                <span className="font-medium">Emergency services</span>
                <span className="flex items-center gap-2 font-semibold"><Phone className="size-4" />{emergency}</span>
              </a>
            </li>
            {contacts.map((c) => (
              <li key={c.phone}>
                <a href={`tel:${c.phone.replace(/\s/g, '')}`} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 hover:border-royal/50 hover:bg-ice/50">
                  <span>
                    <span className="block text-sm font-medium text-navy-950">{c.name}</span>
                    <span className="block text-xs text-slate-500">{[c.role, c.hours].filter(Boolean).join(' · ')}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-royal"><Phone className="size-4" />{c.phone}</span>
                </a>
              </li>
            ))}
          </ul>
          {info?.supportHoursText && <p className="mt-2 text-xs text-slate-500">{info.supportHoursText}</p>}
        </div>

        {user?.role === 'student' ? (
          sent ? (
            <div className="flex gap-3 rounded-2xl border border-ok/40 bg-ok/10 p-4 text-sm">
              <CheckCircle2 className="size-5 shrink-0 text-ok-ink" aria-hidden />
              <div>
                <p className="font-semibold text-navy-950">{sent.duplicate ? 'Your request is already with the counselling team.' : 'The counselling team has been alerted.'}</p>
                <p className="mt-1 text-slate-700">Every counsellor can see your request now. During staffed hours someone will contact you as soon as possible. If you cannot wait, please call a number above.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3 rounded-2xl bg-soft p-4">
              <h3 className="text-sm font-semibold text-navy-900">Or ask the counselling team to contact you</h3>
              <p className="text-xs text-slate-500">This sends your name and anything you write below to all counsellors straight away. It does not wait for AI or any automated check.</p>
              <Field label="How can we reach you? (optional)">
                <input className={inputClass} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone number" maxLength={40} />
              </Field>
              <Field label="Where are you? (optional)">
                <input className={inputClass} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. Hostel B, library" maxLength={120} />
              </Field>
              <Field label="Anything you want them to know (optional)">
                <textarea className={inputClass} rows={2} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} maxLength={1000} />
              </Field>
              <label className="flex items-center gap-2 text-sm text-navy-900">
                <input type="checkbox" checked={form.canTalkNow} onChange={(e) => setForm({ ...form, canTalkNow: e.target.checked })} className="size-4 accent-royal" />
                I can talk on the phone now
              </label>
              <ErrorNote>{error}</ErrorNote>
              <Button variant="urgent" className="w-full" onClick={submit} loading={busy} icon={LifeBuoy}>
                Alert the counselling team now
              </Button>
            </div>
          )
        ) : (
          <p className="rounded-xl bg-soft p-3 text-sm text-slate-600">
            Students can also <Link to="/login" className="font-medium text-royal underline" onClick={onClose}>sign in</Link> to send an urgent request straight to every counsellor.
          </p>
        )}
      </div>
    </Modal>
  );
}

export function HelpNowButton({ className, floating, label = 'I need help now' }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={cx(
          'inline-flex items-center gap-2 rounded-full bg-coral font-semibold text-navy-950 transition hover:bg-[#f86060]',
          floating ? 'fixed right-4 bottom-4 z-40 h-14 animate-pulse-soft px-5 shadow-lift sm:right-6 sm:bottom-6' : 'h-10 px-4 text-sm',
          className,
        )}
      >
        <LifeBuoy className="size-5" aria-hidden />
        {label}
      </button>
      <HelpNowDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
