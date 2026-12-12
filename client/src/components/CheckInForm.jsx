import { useEffect, useRef, useState } from 'react';
import { Gauge, Moon, Target, Zap, Mic, MicOff, Lock } from 'lucide-react';
import { api, errorMessage } from '../lib/api.js';
import { PRESSURES, SCALES, METRIC_COLORS } from '../lib/constants.js';
import { EmojiMoodPicker, ScaleInput } from './EmojiScale.jsx';
import { Button, ErrorNote, inputClass, cx } from './ui.jsx';

const ICONS = { Gauge, Moon, Target, Zap };
const SpeechRecognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

function VoiceButton({ onText }) {
  const [listening, setListening] = useState(false);
  const rec = useRef(null);
  useEffect(() => () => rec.current?.stop(), []);
  if (!SpeechRecognition) {
    return <p className="text-xs text-slate-400">Voice input is not available in this browser.</p>;
  }
  const toggle = () => {
    if (listening) {
      rec.current?.stop();
      return;
    }
    const r = new SpeechRecognition();
    r.lang = 'en-IN';
    r.interimResults = false;
    r.continuous = true;
    r.onresult = (e) => {
      const text = Array.from(e.results).slice(e.resultIndex).map((x) => x[0].transcript).join(' ');
      onText(text);
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    rec.current = r;
    r.start();
    setListening(true);
  };
  return (
    <button
      type="button"
      onClick={toggle}
      className={cx('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition', listening ? 'bg-coral/15 text-coral-ink' : 'bg-ice text-royal hover:bg-royal/15')}
      aria-pressed={listening}
    >
      {listening ? <MicOff className="size-3.5" /> : <Mic className="size-3.5" />}
      {listening ? 'Stop recording' : 'Speak instead'}
    </button>
  );
}

export const EMPTY_CHECKIN = { mood: null, stress: null, sleep: null, motivation: null, energy: null, pressures: [], reflection: '', mode: 'text' };

export function CheckInForm({ initial, onSaved, submitLabel = 'Save today’s check-in' }) {
  const [v, setV] = useState({ ...EMPTY_CHECKIN, ...initial });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const complete = v.mood && v.stress && v.sleep && v.motivation && v.energy;

  const submit = async (e) => {
    e.preventDefault();
    if (!complete) return setError('Please answer the five quick questions.');
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/student/checkins', {
        mood: v.mood,
        stress: v.stress,
        sleep: v.sleep,
        motivation: v.motivation,
        energy: v.energy,
        pressures: v.pressures,
        ...(v.reflection.trim() ? { reflection: { text: v.reflection.trim(), mode: v.mode } } : {}),
      });
      onSaved?.(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-7">
      <section>
        <h2 className="mb-3 text-lg font-semibold">How are you feeling today?</h2>
        <EmojiMoodPicker value={v.mood} onChange={(mood) => setV({ ...v, mood })} />
      </section>

      <section className="grid gap-5 sm:grid-cols-2">
        {Object.entries(SCALES).map(([key, s]) => (
          <ScaleInput key={key} label={s.label} low={s.low} high={s.high} value={v[key]} onChange={(n) => setV({ ...v, [key]: n })} color={METRIC_COLORS[key]} icon={ICONS[s.icon]} />
        ))}
      </section>

      <section>
        <h3 className="text-sm font-medium text-navy-900">Anything weighing on you? <span className="font-normal text-slate-400">(optional)</span></h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {PRESSURES.map((p) => {
            const on = v.pressures.includes(p.value);
            return (
              <button
                type="button"
                key={p.value}
                aria-pressed={on}
                onClick={() => setV({ ...v, pressures: on ? v.pressures.filter((x) => x !== p.value) : [...v.pressures, p.value] })}
                className={cx('rounded-full border px-3 py-1.5 text-sm transition', on ? 'border-royal bg-royal text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-royal/40')}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-medium text-navy-900">
            <Lock className="size-3.5 text-teal-ink" aria-hidden /> Private reflection <span className="font-normal text-slate-400">(optional, only you can read it)</span>
          </h3>
          <VoiceButton onText={(t) => setV((cur) => ({ ...cur, reflection: `${cur.reflection} ${t}`.trim(), mode: 'voice' }))} />
        </div>
        <textarea
          className={cx(inputClass, 'mt-2')}
          rows={3}
          maxLength={2000}
          placeholder="What made today easier or harder?"
          value={v.reflection}
          onChange={(e) => setV({ ...v, reflection: e.target.value })}
        />
        <p className="mt-1 text-xs text-slate-400">
          Never shared with staff and never sent to AI.{SpeechRecognition ? ' Voice uses your browser’s speech service; in Chrome, audio is processed by Google.' : ''}
        </p>
      </section>

      <ErrorNote>{error}</ErrorNote>
      <Button type="submit" size="lg" loading={busy} disabled={!complete} className="w-full sm:w-auto">
        {submitLabel}
      </Button>
    </form>
  );
}
