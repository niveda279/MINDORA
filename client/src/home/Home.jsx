import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  SmilePlus, Radar, Sparkles, UserRound, HeartHandshake, Route, LineChart, Building2, ArrowRight, Eye, Link2, ShieldCheck, Menu, X, Lock,
} from 'lucide-react';
import { useAuth, HOME_FOR } from '../lib/auth.jsx';
import { Logo } from '../components/Logo.jsx';
import { HelpNowButton } from '../components/HelpNow.jsx';
import { cx } from '../components/ui.jsx';
import {
  CheckInSection, EngineSection, RecommendationSection, MentorshipSection, CounsellorSection, InterventionSection, TrendsSection, InstitutionSection,
} from './sections.jsx';

export const FEATURES = [
  { id: 'check-in', n: 1, title: 'Daily Wellbeing Check-in', blurb: 'Emoji mood, stress, sleep, motivation and energy in thirty seconds. Add a private note, typed or spoken.', icon: SmilePlus, accent: 'from-royal to-[#60A5FA]', chip: 'bg-ice text-royal' },
  { id: 'early-warning', n: 2, title: 'Personal Early Warning Intelligence', blurb: 'Compares each student only with their own baseline, looks for persistent change, and explains every signal.', icon: Radar, accent: 'from-warn to-[#FCD34D]', chip: 'bg-warn/15 text-warn-ink' },
  { id: 'recommendations', n: 3, title: 'AI-Powered Support Recommendations', blurb: 'Supportive, non-diagnostic suggestions matched to the need, which students can accept or decline.', icon: Sparkles, accent: 'from-ai to-[#C4B5FD]', chip: 'bg-ai/12 text-ai-ink' },
  { id: 'mentorship', n: 4, title: 'Faculty Mentorship', blurb: 'Consent-based referrals to the assigned mentor, with explainable alerts, interaction records and follow-ups.', icon: UserRound, accent: 'from-navy-800 to-royal', chip: 'bg-ice text-navy-800' },
  { id: 'counselling', n: 5, title: 'Confidential Counsellor Support', blurb: 'Private booking, confidential notes and an “I need help now” route straight to real people.', icon: HeartHandshake, accent: 'from-coral to-[#FDA4AF]', chip: 'bg-coral/15 text-coral-ink' },
  { id: 'follow-up', n: 6, title: 'Intervention and Follow-up', blurb: 'Every step after a signal is tracked, and unanswered requests escalate after a set time.', icon: Route, accent: 'from-teal to-[#5EEAD4]', chip: 'bg-teal/12 text-teal-ink' },
  { id: 'trends', n: 7, title: 'Student Wellbeing Trends', blurb: 'Weekly and monthly charts, milestones, AI weekly reflections and “did this support help?”', icon: LineChart, accent: 'from-ok to-[#86EFAC]', chip: 'bg-ok/12 text-ok-ink' },
  { id: 'institution', n: 8, title: 'Institutional Wellbeing Intelligence', blurb: 'Department patterns, stress periods, workload and outcomes, with groups under 5 always hidden.', icon: Building2, accent: 'from-navy-950 to-navy-700', chip: 'bg-slate-100 text-navy-900' },
];

function Nav() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const links = [
    ['#features', 'Features'],
    ['#early-warning', 'How it works'],
    ['#counselling', 'Counselling'],
    ['#institution', 'For colleges'],
  ];
  return (
    <header className={cx('fixed inset-x-0 top-0 z-40 transition-all', scrolled ? 'bg-navy-950/95 shadow-lg backdrop-blur' : 'bg-transparent')}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Sections">
          {links.map(([href, label]) => (
            <a key={href} href={href} className="rounded-lg px-3 py-2 text-sm font-medium text-white/75 hover:bg-white/10 hover:text-white">{label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <span className="hidden sm:block"><HelpNowButton className="whitespace-nowrap" /></span>
          {user ? (
            <Link to={HOME_FOR[user.role]} className="inline-flex h-10 items-center rounded-full bg-white px-4 text-sm font-semibold text-navy-950 hover:bg-ice">My dashboard</Link>
          ) : (
            <>
              <Link to="/login" className="hidden h-10 items-center rounded-full px-4 text-sm font-semibold text-white hover:bg-white/10 sm:inline-flex">Sign in</Link>
              <Link to="/register" className="inline-flex h-10 items-center rounded-full bg-royal px-4 text-sm font-semibold whitespace-nowrap text-white hover:bg-royal-dark">Get started</Link>
            </>
          )}
          <button className="rounded-lg p-2 text-white lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="space-y-1 border-t border-white/10 bg-navy-950 px-4 py-3 lg:hidden">
          {links.map(([href, label]) => (
            <a key={href} href={href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-white/85 hover:bg-white/10">{label}</a>
          ))}
          {!user && <Link to="/login" className="block rounded-lg px-3 py-2 text-white/85 hover:bg-white/10">Sign in</Link>}
          <HelpNowButton className="mt-2 w-full justify-center" />
        </div>
      )}
    </header>
  );
}

function Hero() {
  const steps = [
    { icon: Eye, label: 'Notice a change' },
    { icon: Radar, label: 'Explain the signal' },
    { icon: Link2, label: 'Connect human support' },
    { icon: Route, label: 'Follow up' },
    { icon: ShieldCheck, label: 'Measure impact' },
  ];
  return (
    <section className="relative overflow-hidden bg-navy-950 pt-28 pb-20 text-white sm:pt-36 sm:pb-28">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_80%_0%,rgba(37,99,235,0.45),transparent_70%),radial-gradient(40%_50%_at_0%_100%,rgba(20,184,166,0.18),transparent_70%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:48px_48px]" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="max-w-3xl animate-rise">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold tracking-wide text-white/85">
            <span className="size-1.5 rounded-full bg-teal" /> Track 02 · Early Warning System
          </span>
          <h1 className="mt-6 text-5xl leading-[1.05] font-extrabold sm:text-7xl">
            Notice. Connect. <span className="bg-gradient-to-r from-[#93C5FD] to-teal bg-clip-text text-transparent">Ensure.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-white/75 sm:text-xl">
            MINDORA identifies signs that a student may need support and enables timely human follow-up. It compares each student only with their own pattern, explains every signal, and makes sure a real person follows through.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#check-in" className="inline-flex h-12 items-center gap-2 rounded-full bg-royal px-6 font-semibold text-white shadow-lg shadow-royal/30 transition hover:-translate-y-0.5 hover:bg-royal-dark">
              Try today’s check-in <ArrowRight className="size-4" />
            </a>
            <HelpNowButton className="h-12 px-6 text-base" />
          </div>
          <p className="mt-4 flex items-center gap-2 text-sm text-white/55"><Lock className="size-3.5" /> Private by default. Never diagnostic. Humans decide.</p>
        </div>
        <HeroVisual />
        </div>

        <ol className="mt-16 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {steps.map((s, i) => (
            <li key={s.label} className="group relative animate-rise rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur transition hover:-translate-y-1 hover:bg-white/[0.08]" style={{ animationDelay: `${150 + i * 90}ms` }}>
              <span className="text-xs font-semibold text-white/40">0{i + 1}</span>
              <s.icon className="mt-2 size-6 text-[#93C5FD] transition group-hover:text-teal" aria-hidden />
              <p className="mt-2 text-sm font-semibold">{s.label}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Illustration of the journey: signal → consent → human contact → outcome. */
function HeroVisual() {
  const bars = [
    ['Stress', 2.1, 3.5, '#F59E0B'],
    ['Sleep', 3.8, 2.5, '#8B5CF6'],
    ['Motivation', 4.0, 2.5, '#14B8A6'],
  ];
  return (
    <div className="relative hidden h-[460px] lg:block" aria-hidden>
      <div className="absolute top-0 right-0 w-[340px] animate-rise rounded-3xl bg-white p-5 text-navy-950 shadow-2xl shadow-black/30" style={{ animationDelay: '200ms' }}>
        <div className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-xl bg-warn/15 text-warn-ink"><Radar className="size-5" /></span>
          <div>
            <p className="text-sm font-bold">Early-warning signal</p>
            <p className="text-xs text-slate-500">Last 7 days vs own usual pattern</p>
          </div>
        </div>
        <div className="mt-4 space-y-3">
          {bars.map(([label, usual, recent, color]) => (
            <div key={label}>
              <div className="flex justify-between text-xs"><span className="font-medium">{label}</span><span className="text-slate-500">{usual} → <b style={{ color }}>{recent}</b></span></div>
              <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${recent * 20}%`, background: color }} /></div>
            </div>
          ))}
        </div>
        <p className="mt-4 rounded-xl bg-soft p-2.5 text-xs text-slate-600">Changed on 3 of 4 recent days, not one bad day.</p>
      </div>

      <div className="absolute top-[230px] left-0 w-[300px] animate-rise rounded-2xl bg-white p-4 text-navy-950 shadow-2xl shadow-black/30" style={{ animationDelay: '420ms' }}>
        <p className="flex items-center gap-2 text-sm font-bold"><ShieldCheck className="size-4 text-teal-ink" /> Shared with consent</p>
        <p className="mt-1 text-xs text-slate-500">Explanation and pressures → Dr. Meera Rao</p>
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-ice px-3 py-2 text-xs font-medium text-royal-dark"><UserRound className="size-4" /> Mentor contacted in 6 h</div>
      </div>

      <div className="absolute right-6 bottom-0 w-[280px] animate-rise rounded-2xl bg-white p-4 text-navy-950 shadow-2xl shadow-black/30" style={{ animationDelay: '640ms' }}>
        <p className="text-sm font-bold">Did this support help?</p>
        <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-[11px] font-semibold">
          <span className="rounded-lg bg-ok/15 py-1.5 text-ok-ink ring-2 ring-ok/40">Yes</span>
          <span className="rounded-lg bg-slate-100 py-1.5 text-slate-500">A little</span>
          <span className="rounded-lg bg-slate-100 py-1.5 text-slate-500">Not yet</span>
        </div>
      </div>
      <span className="absolute bottom-2 left-2 text-[11px] text-white/40">Illustration</span>
    </div>
  );
}

function FeatureGrid() {
  return (
    <section id="features" className="relative bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold tracking-wider text-royal uppercase">One focused journey</p>
          <h2 className="mt-2 text-3xl font-bold sm:text-4xl">Eight connected parts, from first signal to measured impact</h2>
          <p className="mt-3 text-slate-500">Choose a card to try that part below.</p>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <a
              key={f.id}
              href={`#${f.id}`}
              className="group relative flex min-h-[230px] animate-rise flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-card transition duration-300 hover:-translate-y-1.5 hover:border-transparent hover:shadow-lift"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className={cx('absolute inset-x-0 top-0 h-1 bg-gradient-to-r opacity-70 transition group-hover:h-1.5 group-hover:opacity-100', f.accent)} />
              <div className="flex items-center justify-between">
                <span className={cx('grid size-12 place-items-center rounded-2xl transition group-hover:scale-110', f.chip)}><f.icon className="size-6" aria-hidden /></span>
                <span className="font-display text-sm font-bold text-slate-300">0{f.n}</span>
              </div>
              <h3 className="mt-5 text-lg leading-snug font-bold text-navy-950">{f.title}</h3>
              <p className="mt-2 text-sm text-slate-500">{f.blurb}</p>
              <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-royal">
                Explore <ArrowRight className="size-4 transition group-hover:translate-x-1" />
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Fades sections in as they scroll into view. */
function Reveal({ children }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return setShown(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setShown(true), io.disconnect()), { rootMargin: '0px 0px -10% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={cx('transition-all duration-700', shown ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0')}>{children}</div>;
}

function Footer() {
  return (
    <footer className="bg-navy-950 py-14 text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 font-display text-2xl font-bold">Notice. Connect. Ensure.</p>
          <p className="mt-3 max-w-md text-sm text-white/60">MINDORA supports human care. It does not diagnose, it is not an emergency service, and it never replaces professional support. In an emergency, call your local emergency number.</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-white/90">Explore</p>
          <ul className="mt-3 space-y-2 text-sm text-white/60">
            {FEATURES.slice(0, 4).map((f) => <li key={f.id}><a href={`#${f.id}`} className="hover:text-white">{f.title}</a></li>)}
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-white/90">&nbsp;</p>
          <ul className="mt-3 space-y-2 text-sm text-white/60">
            {FEATURES.slice(4).map((f) => <li key={f.id}><a href={`#${f.id}`} className="hover:text-white">{f.title}</a></li>)}
          </ul>
        </div>
      </div>
      <p className="mx-auto mt-10 max-w-7xl px-4 text-xs text-white/40 sm:px-6">Demonstration build. All student data shown in the demo institution is fictional.</p>
    </footer>
  );
}

export default function Home() {
  return (
    <div className="bg-white">
      <Nav />
      <main>
        <Hero />
        <FeatureGrid />
        <Reveal><CheckInSection feature={FEATURES[0]} /></Reveal>
        <Reveal><EngineSection feature={FEATURES[1]} /></Reveal>
        <Reveal><RecommendationSection feature={FEATURES[2]} /></Reveal>
        <Reveal><MentorshipSection feature={FEATURES[3]} /></Reveal>
        <Reveal><CounsellorSection feature={FEATURES[4]} /></Reveal>
        <Reveal><InterventionSection feature={FEATURES[5]} /></Reveal>
        <Reveal><TrendsSection feature={FEATURES[6]} /></Reveal>
        <Reveal><InstitutionSection feature={FEATURES[7]} /></Reveal>
      </main>
      <Footer />
    </div>
  );
}
