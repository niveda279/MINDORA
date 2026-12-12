import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  ArrowRight, Check, Lock, Mic, CalendarDays, AlertTriangle, CheckCircle2, Hourglass, Phone, Clock, ShieldCheck, Eye, EyeOff, Play, Pause,
  Timer, LifeBuoy, ThumbsUp, Meh, ThumbsDown, Trophy, Minus, Plus, Gauge, Moon, Target, Zap, UserRound, HeartHandshake, ListChecks,
} from 'lucide-react';
import { api, errorMessage } from '../lib/api.js';
import { useAuth, HOME_FOR } from '../lib/auth.jsx';
import { MOODS, SCALES, METRIC_COLORS, NEED_LABELS, DRAFT_KEY } from '../lib/constants.js';
import { EmojiMoodPicker, ScaleInput } from '../components/EmojiScale.jsx';
import { HelpNowButton } from '../components/HelpNow.jsx';
import { TrendChart, MetricToggles } from '../components/TrendChart.jsx';
import { Badge, Button, ErrorNote, Tabs, cx } from '../components/ui.jsx';

const ICONS = { Gauge, Moon, Target, Zap };

function Section({ feature, tone = 'white', reverse, lead, points = [], cta, children }) {
  const Icon = feature.icon;
  return (
    <section id={feature.id} className={cx('scroll-mt-16 py-20 sm:py-28', tone === 'ice' ? 'bg-ice/70' : 'bg-white')}>
      <div className={cx('mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16', reverse && 'lg:grid-cols-[1.1fr_0.9fr]')}>
        <div className={cx(reverse && 'lg:order-2')}>
          <div className="flex items-center gap-3">
            <span className={cx('grid size-12 place-items-center rounded-2xl', feature.chip)}><Icon className="size-6" aria-hidden /></span>
            <span className="font-display text-sm font-bold tracking-wider text-slate-400 uppercase">Section 0{feature.n}</span>
          </div>
          <h2 className="mt-5 text-3xl font-bold text-navy-950 sm:text-4xl">{feature.title}</h2>
          <p className="mt-4 text-lg text-slate-600">{lead}</p>
          <ul className="mt-6 space-y-2.5">
            {points.map((p) => (
              <li key={p} className="flex gap-3 text-slate-700">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-teal/15"><Check className="size-3.5 text-teal-ink" /></span>
                {p}
              </li>
            ))}
          </ul>
          {cta && <div className="mt-8 flex flex-wrap gap-3">{cta}</div>}
        </div>
        <div className={cx(reverse && 'lg:order-1')}>{children}</div>
      </div>
    </section>
  );
}

function Panel({ children, className, dark }) {
  return (
    <div className={cx('rounded-3xl p-6 shadow-lift sm:p-8', dark ? 'bg-navy-950 text-white' : 'border border-slate-200 bg-white', className)}>{children}</div>
  );
}

function CtaLink({ to, children, variant = 'primary' }) {
  return (
    <Link
      to={to}
      className={cx(
        'inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition hover:-translate-y-0.5',
        variant === 'primary' ? 'bg-royal text-white shadow-md shadow-royal/25 hover:bg-royal-dark' : 'border border-slate-300 bg-white text-navy-950 hover:border-royal/50',
      )}
    >
      {children}
    </Link>
  );
}

function ExampleTag() {
  return <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Example</span>;
}

// ------------------------------------------------------------------ 1. Daily check-in

export function CheckInSection({ feature }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [v, setV] = useState({ mood: null, stress: null, sleep: null, motivation: null, energy: null });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [week, setWeek] = useState(null);
  const isStudent = user?.role === 'student';
  const complete = Object.values(v).every(Boolean);

  useEffect(() => {
    if (isStudent) api.get('/student/trends').then((r) => setWeek(r.data.calendar.slice(-7))).catch(() => {});
  }, [isStudent, result]);

  const go = async () => {
    if (!isStudent) {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(v));
      navigate(user ? HOME_FOR[user.role] : '/register');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/student/checkins', { ...v, pressures: [] });
      setResult(data.evaluation);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const sampleWeek = [4, 4, 3, null, 3, 2, 3];
  const days = week || sampleWeek.map((mood, i) => ({ day: `s${i}`, mood }));
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <Section
      feature={feature}
      tone="ice"
      lead="A quick, friendly check-in that becomes each student’s personal wellbeing record. It takes about thirty seconds."
      points={['Tap an emoji for mood, then rate stress, sleep, motivation and energy', 'Optional private reflection, typed or spoken', 'A weekly calendar of how the days felt', 'Saved securely. Only the student can read their reflections']}
      cta={<CtaLink to={isStudent ? '/student/check-in' : '/register'}>{isStudent ? 'Open the full check-in' : 'Create a student account'} <ArrowRight className="size-4" /></CtaLink>}
    >
      <Panel>
        {result ? (
          <div className="py-6 text-center">
            <span className={cx('mx-auto grid size-14 place-items-center rounded-2xl', result.status === 'signal' ? 'bg-warn/15 text-warn-ink' : 'bg-teal/12 text-teal-ink')}>
              {result.status === 'signal' ? <AlertTriangle className="size-7" /> : <CheckCircle2 className="size-7" />}
            </span>
            <p className="mt-4 font-display text-xl font-bold">Saved to your record</p>
            <p className="mx-auto mt-2 max-w-sm text-slate-600">{result.summary}</p>
            <div className="mt-5 flex justify-center gap-2">
              <CtaLink to="/student/insights">See the explanation</CtaLink>
              <button onClick={() => setResult(null)} className="text-sm font-medium text-royal hover:underline">Edit</button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-4 flex items-center justify-between">
              <p className="font-display text-lg font-bold">How are you feeling today?</p>
              {!isStudent && <Badge tone="blue">Try it</Badge>}
            </div>
            <EmojiMoodPicker value={v.mood} onChange={(mood) => setV({ ...v, mood })} />
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {Object.entries(SCALES).map(([key, s]) => (
                <ScaleInput key={key} label={s.label} low={s.low} high={s.high} value={v[key]} onChange={(n) => setV({ ...v, [key]: n })} color={METRIC_COLORS[key]} icon={ICONS[s.icon]} />
              ))}
            </div>
            <div className="mt-5 flex items-center gap-2 rounded-xl bg-soft px-3 py-2.5 text-xs text-slate-500">
              <Lock className="size-3.5 text-teal-ink" /> Private reflection and <Mic className="size-3.5" /> voice notes are in the full check-in.
            </div>
            <ErrorNote>{error}</ErrorNote>
            <Button size="lg" className="mt-5 w-full" disabled={!complete || (user && !isStudent)} loading={busy} onClick={go}>
              {isStudent ? 'Save today’s check-in' : user ? 'Check-ins are for student accounts' : 'Continue: create your account to save'}
            </Button>
          </>
        )}
        <div className="mt-6 border-t border-slate-100 pt-5">
          <p className="mb-3 flex items-center gap-2 text-sm font-semibold"><CalendarDays className="size-4 text-royal" /> {week ? 'Your last 7 days' : 'Weekly wellbeing calendar'} {!week && <ExampleTag />}</p>
          <div className="grid grid-cols-7 gap-2">
            {days.map((d, i) => {
              const m = MOODS.find((x) => x.value === d.mood);
              return (
                <div key={d.day} className="flex flex-col items-center gap-1 rounded-xl py-2" style={{ backgroundColor: m ? `${m.color}33` : '#F1F5F9' }}>
                  <span className="text-[11px] text-slate-500">{week ? new Date(`${d.day}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short' }) : dayNames[i]}</span>
                  <span className="text-xl">{m ? m.emoji : '·'}</span>
                </div>
              );
            })}
          </div>
        </div>
      </Panel>
    </Section>
  );
}

// ------------------------------------------------------------------ 2. Early warning engine

const METRIC_KEYS = ['mood', 'stress', 'sleep', 'motivation', 'energy'];

function Range({ value, onChange, label, color }) {
  return (
    <input
      type="range"
      min={1}
      max={5}
      step={1}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      aria-label={label}
      className="w-full"
      style={{ accentColor: color }}
    />
  );
}

export function EngineSection({ feature }) {
  const [usual, setUsual] = useState({ mood: 4, stress: 2, sleep: 4, motivation: 4, energy: 4 });
  const [recent, setRecent] = useState({ mood: 4, stress: 4, sleep: 2, motivation: 3, energy: 4 });
  const [days, setDays] = useState(4);
  const [academic, setAcademic] = useState(true);
  const [res, setRes] = useState(null);
  const [error, setError] = useState('');
  const timer = useRef(null);

  useEffect(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const { data } = await api.post('/public/engine-preview', { usual, recent, recentDays: days, academic });
        setRes(data);
        setError('');
      } catch (err) {
        setError(errorMessage(err));
      }
    }, 250);
    return () => clearTimeout(timer.current);
  }, [usual, recent, days, academic]);

  const chart = (res?.indicators || []).map((i) => ({ name: i.label.replace(' quality', ''), Usual: i.baselineMean, Recent: i.recentMean }));
  const status = res?.status;

  return (
    <Section
      feature={feature}
      reverse
      lead="Mindora learns each student’s own normal and notices when it shifts for several days. A single bad day never raises a signal, and a missed check-in never counts as distress."
      points={['Personal baseline from the previous four weeks', 'Looks for persistent change: several days, not one', 'Shows the contributing factors, comparison period and next step', 'Rule-based and transparent. Staff can correct any signal. Never a diagnosis']}
    >
      <Panel dark>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-display text-lg font-bold">Try the real engine</p>
          <span className="text-xs text-white/50">Sample student · nothing is stored</span>
        </div>
        <div className="mt-5 space-y-3">
          <div className="grid grid-cols-[6.5rem_1fr_1fr] gap-x-4 text-[11px] font-semibold tracking-wide text-white/50 uppercase">
            <span /> <span>Usual (4 weeks)</span> <span>Last few days</span>
          </div>
          {METRIC_KEYS.map((k) => (
            <div key={k} className="grid grid-cols-[6.5rem_1fr_1fr] items-center gap-x-4">
              <span className="flex items-center gap-2 text-sm"><span className="size-2 rounded-full" style={{ background: METRIC_COLORS[k] === '#0B1F3A' ? '#94A3B8' : METRIC_COLORS[k] }} />{k[0].toUpperCase() + k.slice(1)}</span>
              <div className="flex items-center gap-2"><Range value={usual[k]} label={`Usual ${k}`} color="#94A3B8" onChange={(n) => setUsual({ ...usual, [k]: n })} /><span className="w-3 text-xs tabular-nums text-white/70">{usual[k]}</span></div>
              <div className="flex items-center gap-2"><Range value={recent[k]} label={`Recent ${k}`} color="#F59E0B" onChange={(n) => setRecent({ ...recent, [k]: n })} /><span className="w-3 text-xs tabular-nums text-white/70">{recent[k]}</span></div>
            </div>
          ))}
          <div className="grid grid-cols-[6.5rem_1fr] items-center gap-x-4 pt-2">
            <span className="text-sm">Days like this</span>
            <div className="flex items-center gap-2"><Range value={days} label="Recent check-ins" color="#2563EB" onChange={setDays} /><span className="w-16 text-xs text-white/70">{days} of 7</span></div>
          </div>
          <label className="flex items-center gap-2 pt-1 text-sm text-white/80">
            <input type="checkbox" checked={academic} onChange={(e) => setAcademic(e.target.checked)} className="size-4 accent-royal" /> Student tagged coursework as a pressure
          </label>
        </div>

        <div className={cx('mt-6 rounded-2xl p-4 transition-colors', status === 'signal' ? 'bg-warn/15 ring-1 ring-warn/40' : status === 'no-signal' ? 'bg-teal/10 ring-1 ring-teal/30' : 'bg-white/5 ring-1 ring-white/10')}>
          <p className="flex items-center gap-2 font-semibold">
            {status === 'signal' ? <AlertTriangle className="size-5 text-warn" /> : status === 'no-signal' ? <CheckCircle2 className="size-5 text-teal" /> : <Hourglass className="size-5 text-white/60" />}
            {status === 'signal' ? `Signal: ${res.level === 'elevated' ? 'several changes' : 'worth attention'}` : status === 'no-signal' ? 'No signal: within usual range' : 'Not enough data to compare'}
          </p>
          <p className="mt-1 text-sm text-white/75">{res?.summary?.replace(/\byour\b/g, 'their')}</p>
          {res?.reasons?.length > 0 && (
            <ul className="mt-3 space-y-1.5 text-sm text-white/85">
              {res.reasons.slice(0, 3).map((r) => <li key={r} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-warn" />{r.replace(/your usual/g, 'their usual')}</li>)}
            </ul>
          )}
          {res?.needs?.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">{res.needs.map((n) => <span key={n} className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs">{NEED_LABELS[n]}</span>)}</div>
          )}
          {res?.recommendedAction && <p className="mt-3 text-sm text-[#93C5FD]">Next step: {res.recommendedAction.text}</p>}
          {status === 'insufficient-recent' && <p className="mt-2 text-xs text-white/60">{res.dataNote}</p>}
        </div>
        {chart.length > 0 && (
          <div className="mt-4 h-44">
            <ResponsiveContainer>
              <BarChart data={chart} barGap={3} margin={{ left: -28, right: 0, top: 4 }}>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.6)' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 5]} ticks={[1, 3, 5]} tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.4)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, background: '#102A43', border: 'none', color: '#fff', fontSize: 12 }} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Usual" fill="#94A3B8" radius={[5, 5, 0, 0]} />
                <Bar dataKey="Recent" fill="#F59E0B" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
        <ErrorNote>{error}</ErrorNote>
      </Panel>
    </Section>
  );
}

// ------------------------------------------------------------------ 3. Recommendations

const PATHWAY = {
  'self-help': { label: 'Self-help step', icon: ListChecks, tone: 'teal' },
  mentor: { label: 'Connects to faculty mentor', icon: UserRound, tone: 'blue' },
  counsellor: { label: 'Connects to a counsellor', icon: HeartHandshake, tone: 'purple' },
};

export function RecommendationSection({ feature }) {
  const [lib, setLib] = useState(null);
  const [need, setNeed] = useState('academic');
  useEffect(() => {
    api.get('/public/recommendation-library').then((r) => setLib(r.data.library)).catch(() => setLib({}));
  }, []);
  const rec = lib?.[need];
  const p = rec && PATHWAY[rec.pathway];
  const tabs = ['academic', 'motivation', 'sleep', 'distress'].map((n) => ({ value: n, label: { academic: 'Academic pressure', motivation: 'Low motivation', sleep: 'Sleep', distress: 'Persistent distress' }[n] }));
  return (
    <Section
      feature={feature}
      tone="ice"
      lead="When a signal appears, students get suggestions that match what changed, written to be supportive and never diagnostic. They choose what to accept."
      points={['Academic pressure: study planning with their mentor', 'Low motivation: small, achievable goals', 'Sleep difficulties: a healthy routine', 'Persistent distress: confidential counsellor support', 'AI personalises the wording through the backend only, with safe templates if AI is unavailable']}
      cta={<CtaLink to="/login?next=/student/support" variant="secondary">See my suggestions <ArrowRight className="size-4" /></CtaLink>}
    >
      <Panel>
        <div className="overflow-x-auto pb-1"><Tabs tabs={tabs} value={need} onChange={setNeed} /></div>
        {rec ? (
          <div key={need} className="mt-6 animate-rise">
            <div className="flex flex-wrap gap-2">
              <Badge tone={p.tone} icon={p.icon}>{p.label}</Badge>
              <Badge tone="purple">AI may personalise this wording</Badge>
            </div>
            <h3 className="mt-4 text-xl font-bold">{rec.title}</h3>
            <p className="mt-2 text-slate-600">{rec.description}</p>
            <ol className="mt-5 space-y-2">
              {rec.steps.map((s, i) => (
                <li key={s} className="flex gap-3 rounded-xl bg-soft p-3 text-sm">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-royal text-xs font-bold text-white">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-ok/12 px-3 py-1 font-medium text-ok-ink"><Check className="size-4" /> Accept</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-600">Not for me</span>
              <span>Students accept or decline each one in their account.</span>
            </div>
          </div>
        ) : (
          <p className="mt-6 text-sm text-slate-500">Loading suggestions…</p>
        )}
      </Panel>
    </Section>
  );
}

// ------------------------------------------------------------------ 4. Faculty mentorship

const CASE_STEPS = [
  { status: 'New', tone: 'bg-ice text-royal', text: 'The student agreed to share, and the request reaches their assigned mentor with an explanation of the signal and a handover summary.' },
  { status: 'Contacted', tone: 'bg-ai/12 text-ai-ink', text: 'The mentor records first contact by call, message or meeting. That stops the escalation clock.' },
  { status: 'In Progress', tone: 'bg-warn/15 text-warn-ink', text: 'Meetings, agreed actions and follow-up dates are recorded. The student sees each step in their timeline.' },
  { status: 'Resolved', tone: 'bg-ok/12 text-ok-ink', text: 'Only a person closes the case. The student is then asked whether it helped; “not yet” reopens it.' },
];

export function MentorshipSection({ feature }) {
  const [i, setI] = useState(0);
  return (
    <Section
      feature={feature}
      reverse
      lead="Students see who their mentor is and can ask for a conversation in one step. Mentors get a clear, explainable case, never the student’s private journal."
      points={['Consent first: the student chooses exactly what to share', 'Mentor dashboard of assigned cases with explainable alerts', 'Record interactions, schedule follow-ups, update status', 'Escalate to counselling when more help is needed']}
      cta={<><CtaLink to="/login?next=/mentor">Mentor sign in</CtaLink><CtaLink to="/login?next=/student/support" variant="secondary">Student: ask my mentor</CtaLink></>}
    >
      <Panel>
        <p className="font-display text-lg font-bold">Case status, step by step</p>
        <div className="mt-5 grid grid-cols-4 gap-2" role="tablist">
          {CASE_STEPS.map((s, j) => (
            <button key={s.status} role="tab" aria-selected={i === j} onClick={() => setI(j)} className={cx('relative rounded-xl px-2 py-3 text-xs font-semibold transition sm:text-sm', i === j ? `${s.tone} ring-2 ring-current` : j < i ? 'bg-slate-100 text-slate-600' : 'bg-white text-slate-400 ring-1 ring-slate-200 hover:text-slate-600')}>
              {s.status}
            </button>
          ))}
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-royal transition-all duration-500" style={{ width: `${((i + 1) / 4) * 100}%` }} /></div>
        <p key={i} className="mt-4 min-h-[4.5rem] animate-rise text-slate-700">{CASE_STEPS[i].text}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-ice/60 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-navy-900"><Eye className="size-4 text-royal" /> Mentor can see</p>
            <ul className="mt-2 space-y-1 text-sm text-slate-600"><li>• What the student chose to share</li><li>• Why the signal was raised</li><li>• Case history and follow-ups</li></ul>
          </div>
          <div className="rounded-2xl bg-soft p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-navy-900"><EyeOff className="size-4 text-slate-500" /> Mentor never sees</p>
            <ul className="mt-2 space-y-1 text-sm text-slate-600"><li>• Private reflections or journal</li><li>• Confidential counsellor notes</li><li>• Anything not consented</li></ul>
          </div>
        </div>
      </Panel>
    </Section>
  );
}

// ------------------------------------------------------------------ 5. Counsellor support

export function CounsellorSection({ feature }) {
  const [info, setInfo] = useState(null);
  useEffect(() => {
    api.get('/public/support-info').then((r) => setInfo(r.data)).catch(() => {});
  }, []);
  return (
    <Section
      feature={feature}
      tone="ice"
      lead="A private route to the counselling team: book a time, ask for support confidentially, or reach a real person straight away."
      points={['Private appointment booking from counsellors’ real availability', 'Consent-based referrals and confidential requests', 'Counsellor-only notes: hidden from mentors and administrators', '“I need help now” goes straight to people, with no AI in the way']}
      cta={<CtaLink to="/login?next=/student/support">Book confidentially <ArrowRight className="size-4" /></CtaLink>}
    >
      <Panel className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-16 -right-16 size-48 rounded-full bg-coral/15 blur-2xl" />
        <p className="font-display text-lg font-bold">Need someone right now?</p>
        <p className="mt-1 text-sm text-slate-600">If anyone is in immediate danger, call {info?.emergencyNumber || 'your local emergency number'}.</p>
        <HelpNowButton className="mt-4 h-14 w-full justify-center px-6 text-base" label="I NEED HELP NOW" />
        <ul className="mt-5 space-y-2">
          {(info?.urgentContacts || []).map((c) => (
            <li key={c.phone}>
              <a href={`tel:${c.phone.replace(/\s/g, '')}`} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 transition hover:border-royal/40 hover:bg-ice/50">
                <span>
                  <span className="block text-sm font-medium">{c.name}</span>
                  <span className="block text-xs text-slate-500">{[c.role, c.hours].filter(Boolean).join(' · ')}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-royal"><Phone className="size-4" />{c.phone}</span>
              </a>
            </li>
          ))}
        </ul>
        {info?.supportHoursText && <p className="mt-4 flex gap-2 text-xs text-slate-500"><Clock className="mt-0.5 size-3.5 shrink-0" />{info.supportHoursText}</p>}
        <p className="mt-2 flex gap-2 text-xs text-slate-500"><ShieldCheck className="mt-0.5 size-3.5 shrink-0" />Contacts come from the college’s own settings, so they work even if AI is unavailable.</p>
      </Panel>
    </Section>
  );
}

// ------------------------------------------------------------------ 6. Intervention and follow-up

export function InterventionSection({ feature }) {
  const [hours, setHours] = useState(48);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    api.get('/public/support-info').then((r) => setHours(r.data.escalationHours)).catch(() => {});
  }, []);
  const steps = [
    { t: 'Day 0, 20:40', text: 'Signal noticed: stress and sleep changed for 4 of 5 days', icon: AlertTriangle, tone: 'bg-warn/15 text-warn-ink' },
    { t: 'Day 0, 20:42', text: 'Student accepts support and consents to share with their mentor', icon: ShieldCheck, tone: 'bg-teal/12 text-teal-ink' },
    { t: 'Day 1, 10:15', text: 'Mentor makes first contact: escalation clock stops', icon: Phone, tone: 'bg-ice text-royal' },
    { t: 'Day 2, 14:00', text: 'Meeting held; study plan agreed; follow-up set for day 7', icon: CalendarDays, tone: 'bg-ice text-royal' },
    { t: 'Day 7, 11:00', text: 'Follow-up completed; mentor marks the case resolved', icon: CheckCircle2, tone: 'bg-ok/12 text-ok-ink' },
    { t: 'Day 7, 18:30', text: 'Student: “It helped a little.” A further follow-up is added', icon: Meh, tone: 'bg-ai/12 text-ai-ink' },
  ];
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setStep((s) => (s >= steps.length - 1 ? (setPlaying(false), s) : s + 1)), 1100);
    return () => clearInterval(id);
  }, [playing, steps.length]);

  return (
    <Section
      feature={feature}
      reverse
      lead="Mindora tracks what happens after every signal, so no request quietly disappears."
      points={['Records contact, acceptance or decline, and outcomes', 'Follow-up dates with overdue alerts', `Ordinary requests escalate after ${hours} hours without contact (configurable)`, 'Urgent requests go to every counsellor immediately and never wait for that clock']}
    >
      <Panel>
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 font-display text-lg font-bold">Intervention timeline <ExampleTag /></p>
          <Button size="sm" variant="secondary" icon={playing ? Pause : Play} onClick={() => { if (step >= steps.length - 1) setStep(0); setPlaying(!playing); }}>
            {playing ? 'Pause' : step >= steps.length - 1 ? 'Replay' : 'Play'}
          </Button>
        </div>
        <ol className="relative mt-6 space-y-3 before:absolute before:top-3 before:bottom-3 before:left-[17px] before:w-px before:bg-slate-200">
          {steps.map((s, i) => (
            <li key={s.t}>
              <button onClick={() => { setPlaying(false); setStep(i); }} className={cx('relative flex w-full items-start gap-3 rounded-xl p-1.5 text-left transition', i <= step ? 'opacity-100' : 'opacity-35 hover:opacity-60')}>
                <span className={cx('relative z-10 grid size-9 shrink-0 place-items-center rounded-full ring-4 ring-white transition', s.tone, i === step && 'scale-110 shadow-lift')}><s.icon className="size-4" /></span>
                <span className="pt-1">
                  <span className="block text-xs font-semibold text-slate-400">{s.t}</span>
                  <span className="block text-sm text-navy-950">{s.text}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-warn/10 p-4 text-sm"><p className="flex items-center gap-2 font-semibold text-warn-ink"><Timer className="size-4" /> {hours}-hour rule</p><p className="mt-1 text-slate-700">No contact within {hours} h? The case moves to the counselling team automatically.</p></div>
          <div className="rounded-2xl bg-coral/10 p-4 text-sm"><p className="flex items-center gap-2 font-semibold text-coral-ink"><LifeBuoy className="size-4" /> Urgent never waits</p><p className="mt-1 text-slate-700">“I need help now” alerts every counsellor at once.</p></div>
        </div>
      </Panel>
    </Section>
  );
}

// ------------------------------------------------------------------ 7. Trends

function exampleSeries(kind) {
  const n = kind === 'weekly' ? 12 : 6;
  return Array.from({ length: n }, (_, i) => {
    const dip = kind === 'weekly' ? (i === 6 || i === 7 ? 1 : 0) : i === 3 ? 0.7 : 0;
    const label = kind === 'weekly' ? `W${i + 1}` : ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i];
    return {
      period: label,
      mood: +(3.9 - dip * 1.2 + Math.sin(i) * 0.15 + (i > 8 ? 0.2 : 0)).toFixed(1),
      stress: +(2.3 + dip * 1.6 + Math.cos(i) * 0.15).toFixed(1),
      sleep: +(3.7 - dip + Math.sin(i * 1.7) * 0.2).toFixed(1),
      motivation: +(3.8 - dip * 0.9 + Math.cos(i * 1.3) * 0.2).toFixed(1),
      energy: +(3.6 - dip * 0.8 + Math.sin(i * 0.7) * 0.2).toFixed(1),
    };
  });
}

export function TrendsSection({ feature }) {
  const [kind, setKind] = useState('weekly');
  const [metrics, setMetrics] = useState(['mood', 'stress', 'sleep']);
  const [helped, setHelped] = useState(null);
  const data = useMemo(() => exampleSeries(kind), [kind]);
  const outcome = { yes: 'The case stays resolved and counts as effective support.', somewhat: 'A follow-up is added so the supporter checks in again.', no: 'The case reopens and goes back to the supporter.' };
  return (
    <Section
      feature={feature}
      tone="ice"
      lead="Students see their own story over weeks and months, and whether support actually helped. Nobody else can see this view."
      points={['Weekly and monthly mood, stress, sleep, energy and motivation', 'Milestones that recognise progress', 'AI-written weekly reflections from scores only', '“Did this support actually help?” after every intervention']}
      cta={<CtaLink to="/login?next=/student/trends" variant="secondary">See my trends <ArrowRight className="size-4" /></CtaLink>}
    >
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-display text-lg font-bold">Wellbeing trends <ExampleTag /></p>
          <Tabs value={kind} onChange={setKind} tabs={[{ value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }]} />
        </div>
        <div className="mt-4"><MetricToggles value={metrics} onChange={setMetrics} /></div>
        <div className="mt-3"><TrendChart data={data} xKey="period" metrics={metrics} height={220} /></div>
        <div className="mt-4 flex flex-wrap gap-2">
          {['12 days in a row checked in', 'Sleep up from 2.6 to 3.5 this week', 'Took up 2 support suggestions'].map((m) => (
            <span key={m} className="inline-flex items-center gap-1.5 rounded-full bg-ok/10 px-3 py-1 text-xs font-medium text-ok-ink"><Trophy className="size-3.5" />{m}</span>
          ))}
        </div>
        <div className="mt-5 rounded-2xl border border-ai/25 bg-ai/5 p-4">
          <p className="font-semibold">Did this support actually help?</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[['yes', 'Yes', ThumbsUp], ['somewhat', 'A little', Meh], ['no', 'Not yet', ThumbsDown]].map(([k, label, Icon]) => (
              <button key={k} onClick={() => setHelped(k)} aria-pressed={helped === k} className={cx('flex items-center justify-center gap-1.5 rounded-xl border bg-white py-2 text-sm font-medium transition', helped === k ? 'border-ai text-ai-ink ring-2 ring-ai/30' : 'border-slate-200 hover:border-ai/40')}>
                <Icon className="size-4" />{label}
              </button>
            ))}
          </div>
          <p className="mt-3 min-h-5 text-sm text-slate-600">{helped ? `What happens: ${outcome[helped]}` : 'Choose an answer to see what Mindora does next.'}</p>
        </div>
      </Panel>
    </Section>
  );
}

// ------------------------------------------------------------------ 8. Institutional intelligence

const MIN = 5;
/** Same rule as the server: hide 1–4, then hide the next smallest if exactly one was hidden. */
function suppress(groups) {
  const out = groups.map((g) => ({ ...g, hidden: g.n > 0 && g.n < MIN ? 'primary' : null }));
  if (out.filter((g) => g.hidden).length === 1) {
    const next = out.filter((g) => !g.hidden && g.n > 0).sort((a, b) => a.n - b.n)[0];
    if (next) next.hidden = 'complementary';
  }
  return out;
}

export function InstitutionSection({ feature }) {
  const [groups, setGroups] = useState([
    { name: 'Computer Science', n: 14, stress: 3.1 },
    { name: 'Electronics', n: 11, stress: 2.8 },
    { name: 'Mechanical', n: 9, stress: 2.9 },
    { name: 'Business Studies', n: 8, stress: 2.6 },
    { name: 'Design', n: 3, stress: 3.6 },
  ]);
  const shown = suppress(groups);
  const total = groups.reduce((a, g) => a + g.n, 0);
  const set = (i, d) => setGroups(groups.map((g, j) => (j === i ? { ...g, n: Math.max(0, Math.min(40, g.n + d)) } : g)));
  return (
    <Section
      feature={feature}
      reverse
      lead="Colleges see where pressure builds and whether support is working, without ever seeing an individual student."
      points={['Department patterns and academic stress periods', 'Support request volumes, resolution rates and response times', 'Mentor and counsellor workload; unresolved and escalated cases', 'Intervention effectiveness from student feedback', 'Groups under 5 hidden, with complementary suppression']}
      cta={<CtaLink to="/login?next=/admin">Administrator sign in</CtaLink>}
    >
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-display text-lg font-bold">Privacy suppression, live</p>
          <span className="text-xs text-slate-500">Change group sizes to see the rule</span>
        </div>
        <table className="mt-4 w-full text-sm">
          <thead><tr className="text-left text-xs text-slate-500"><th className="pb-2 font-medium">Department</th><th className="pb-2 font-medium">Students</th><th className="pb-2 font-medium">Avg stress shown to admin</th></tr></thead>
          <tbody>
            {shown.map((g, i) => (
              <tr key={g.name} className="border-t border-slate-100">
                <td className="py-2.5 font-medium">{g.name}</td>
                <td className="py-2.5">
                  <span className="inline-flex items-center gap-1">
                    <button onClick={() => set(i, -1)} className="grid size-6 place-items-center rounded-md bg-slate-100 hover:bg-slate-200" aria-label={`Fewer ${g.name} students`}><Minus className="size-3" /></button>
                    <span className="w-7 text-center tabular-nums">{g.n}</span>
                    <button onClick={() => set(i, 1)} className="grid size-6 place-items-center rounded-md bg-slate-100 hover:bg-slate-200" aria-label={`More ${g.name} students`}><Plus className="size-3" /></button>
                  </span>
                </td>
                <td className="py-2.5">
                  {g.hidden ? (
                    <span className={cx('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium', g.hidden === 'primary' ? 'bg-coral/12 text-coral-ink' : 'bg-warn/15 text-warn-ink')}>
                      <EyeOff className="size-3" /> Hidden ({g.hidden === 'primary' ? 'fewer than 5' : 'protects a smaller group'})
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2"><span className="h-2 rounded-full bg-royal" style={{ width: `${g.stress * 16}px` }} />{g.stress}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 rounded-xl bg-soft p-3 text-xs text-slate-600">
          Total published: <strong>{total}</strong> students. Without the second hidden group, anyone could subtract to find the small one. Admins never see names, reflections or counselling notes, and the same rule runs on the server.
        </p>
      </Panel>
    </Section>
  );
}
