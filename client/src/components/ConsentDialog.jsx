import { useEffect, useState } from 'react';
import { ShieldCheck, Lock, Send } from 'lucide-react';
import { api, errorMessage } from '../lib/api.js';
import { SHARE_OPTIONS } from '../lib/constants.js';
import { Button, Modal, ErrorNote, inputClass, cx, Field } from './ui.jsx';
import { AppointmentPicker } from './AppointmentPicker.jsx';

/**
 * Explicit, granular consent before anything reaches staff. The student sees
 * exactly what will be shared, with whom, and what happens if nobody responds.
 */
export function ConsentDialog({ open, onClose, type, support, hasSignal, recommendationId, onDone }) {
  const [share, setShare] = useState({ signalSummary: hasSignal, scoreTrend: false, pressures: true, message: false });
  const [message, setMessage] = useState('');
  const [allowEscalation, setAllowEscalation] = useState(true);
  const [confirmed, setConfirmed] = useState(false);
  const [counsellorId, setCounsellorId] = useState('');
  const [slot, setSlot] = useState(null);
  const [mode, setMode] = useState('in-person');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setShare({ signalSummary: hasSignal, scoreTrend: false, pressures: true, message: false });
      setConfirmed(false);
      setError('');
      setSlot(null);
      setCounsellorId(support?.counsellors?.[0]?.id || '');
    }
  }, [open, hasSignal, support]);

  const recipient = type === 'mentor' ? support?.mentor?.name || 'your faculty mentor' : slot ? support?.counsellors?.find((c) => c.id === counsellorId)?.name : 'the counselling team';
  const hours = support?.escalationHours || 48;
  const options = SHARE_OPTIONS.filter((o) => o.key !== 'signalSummary' || hasSignal);
  const sharedLabels = options.filter((o) => share[o.key]).map((o) => o.label.toLowerCase());

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/student/cases', {
        type,
        recommendationId,
        share: { ...share, message: share.message && Boolean(message.trim()) },
        message: share.message ? message.trim() || undefined : undefined,
        allowEscalation,
        consentConfirmed: true,
        ...(type === 'counsellor' && slot ? { appointment: { counsellorId, start: slot, mode } } : {}),
      });
      onDone?.(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={type === 'mentor' ? 'Talk to your faculty mentor' : 'Confidential counsellor support'} wide>
      <div className="space-y-6">
        <div className="flex gap-3 rounded-2xl bg-ice p-4 text-sm text-navy-900">
          <ShieldCheck className="size-5 shrink-0 text-royal" aria-hidden />
          <p>
            You decide what {recipient} sees. Nothing is shared until you confirm below.
            <span className="mt-1 flex items-center gap-1 text-xs text-slate-600"><Lock className="size-3" /> Your private reflections and journal are never shared.</span>
          </p>
        </div>

        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-semibold text-navy-900">Choose what to share</legend>
          {options.map((o) => (
            <label key={o.key} className={cx('flex cursor-pointer gap-3 rounded-xl border p-3 transition', share[o.key] ? 'border-royal bg-ice/50' : 'border-slate-200 hover:border-slate-300')}>
              <input type="checkbox" className="mt-0.5 size-4 accent-royal" checked={share[o.key]} onChange={(e) => setShare({ ...share, [o.key]: e.target.checked })} />
              <span>
                <span className="block text-sm font-medium text-navy-950">{o.label}</span>
                <span className="block text-xs text-slate-500">{o.hint}</span>
              </span>
            </label>
          ))}
          {share.message && (
            <textarea className={inputClass} rows={3} maxLength={1000} placeholder="What would you like them to know?" value={message} onChange={(e) => setMessage(e.target.value)} />
          )}
        </fieldset>

        {type === 'counsellor' && support?.counsellors?.length > 0 && (
          <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
            <h3 className="text-sm font-semibold text-navy-900">Book a confidential appointment <span className="font-normal text-slate-400">(optional)</span></h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Counsellor">
                <select className={inputClass} value={counsellorId} onChange={(e) => { setCounsellorId(e.target.value); setSlot(null); }}>
                  {support.counsellors.map((c) => <option key={c.id} value={c.id}>{c.name}{c.title ? `, ${c.title}` : ''}</option>)}
                </select>
              </Field>
              <Field label="How would you like to meet?">
                <select className={inputClass} value={mode} onChange={(e) => setMode(e.target.value)}>
                  <option value="in-person">In person</option>
                  <option value="video">Video call</option>
                  <option value="phone">Phone call</option>
                </select>
              </Field>
            </div>
            <AppointmentPicker counsellorId={counsellorId} value={slot} onChange={setSlot} />
          </div>
        )}

        <label className="flex gap-3 text-sm text-navy-900">
          <input type="checkbox" className="mt-0.5 size-4 accent-royal" checked={allowEscalation} onChange={(e) => setAllowEscalation(e.target.checked)} />
          <span>If nobody has contacted me within {hours} hours, my request may be passed to the counselling team.</span>
        </label>

        <div className="rounded-2xl border-2 border-dashed border-royal/30 p-4">
          <p className="text-sm text-navy-900">
            <strong>You are sharing</strong> {sharedLabels.length ? sharedLabels.join(', ') : 'only your name and that you asked for support'} <strong>with {recipient}</strong>.
          </p>
          <label className="mt-3 flex items-center gap-2 text-sm font-medium text-navy-950">
            <input type="checkbox" className="size-4 accent-royal" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
            I agree to share this. I can withdraw my request at any time.
          </label>
        </div>

        <ErrorNote>{error}</ErrorNote>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose}>Not now</Button>
          <Button onClick={submit} loading={busy} disabled={!confirmed} icon={Send}>
            Share and request support
          </Button>
        </div>
      </div>
    </Modal>
  );
}
