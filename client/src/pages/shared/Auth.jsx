import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Lock, HeartHandshake } from 'lucide-react';
import { useAuth, HOME_FOR } from '../../lib/auth.jsx';
import { api, errorMessage } from '../../lib/api.js';
import { Logo } from '../../components/Logo.jsx';
import { HelpNowButton } from '../../components/HelpNow.jsx';
import { Button, ErrorNote, Field, inputClass } from '../../components/ui.jsx';

function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <div className="relative hidden overflow-hidden bg-navy-950 p-10 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -top-32 -right-24 size-96 rounded-full bg-royal/30 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-0 size-72 rounded-full bg-teal/15 blur-3xl" />
        <Logo />
        <div className="relative mt-auto max-w-md">
          <p className="font-display text-4xl leading-tight font-bold">Notice. Connect. Ensure.</p>
          <p className="mt-4 text-white/70">Mindora notices when your check-ins change from your own usual pattern, explains why, and connects you with real people, only with your consent.</p>
          <ul className="mt-8 space-y-3 text-sm text-white/80">
            <li className="flex gap-2"><Lock className="size-4 text-teal" /> Private reflections stay private</li>
            <li className="flex gap-2"><ShieldCheck className="size-4 text-teal" /> You choose what staff can see</li>
            <li className="flex gap-2"><HeartHandshake className="size-4 text-teal" /> Humans follow up, not algorithms</li>
          </ul>
        </div>
      </div>
      <div className="flex flex-col bg-white px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="rounded-xl bg-navy-950 p-2 lg:hidden"><Logo /></div>
          <HelpNowButton />
        </div>
        <div className="mx-auto my-auto w-full max-w-md py-10">
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="mt-2 text-slate-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function Login() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false); // the submit handler decides where to go, not the effect

  useEffect(() => {
    if (user && !submitting.current) navigate(HOME_FOR[user.role], { replace: true });
  }, [user, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      const u = await login(form.email, form.password);
      const next = params.get('next');
      navigate(next && next.startsWith(HOME_FOR[u.role]) ? next : HOME_FOR[u.role], { replace: true });
    } catch (err) {
      submitting.current = false;
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to Mindora. Students, mentors, counsellors and administrators use the same sign-in.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" id="email">
          <input id="email" type="email" autoComplete="email" required className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Password" id="password">
          <input id="password" type="password" autoComplete="current-password" required className={inputClass} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <ErrorNote>{error}</ErrorNote>
        <Button type="submit" size="lg" className="w-full" loading={busy}>Sign in</Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        New student? <Link to="/register" className="font-medium text-royal hover:underline">Create your account</Link>
      </p>
      <p className="mt-2 text-center text-xs text-slate-400">Staff accounts are created by your college administrator.</p>
    </AuthLayout>
  );
}

export function Register() {
  const { register, user } = useAuth();
  const navigate = useNavigate();
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', password: '', department: '', year: 1 });
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);

  useEffect(() => {
    if (user && !submitting.current) navigate(HOME_FOR[user.role], { replace: true });
    api.get('/public/support-info').then((r) => setDepartments(r.data.departments)).catch(() => {});
  }, [user, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      await register({ ...form, year: Number(form.year) });
      navigate('/student/check-in', { replace: true });
    } catch (err) {
      submitting.current = false;
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Create your student account" subtitle="It takes a minute. Your check-ins are private to you unless you choose to share.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Full name" id="name">
          <input id="name" required minLength={2} maxLength={80} className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" />
        </Field>
        <Field label="College email" id="remail">
          <input id="remail" type="email" required className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" />
        </Field>
        <Field label="Password" hint="At least 8 characters, including a letter and a number" id="rpw">
          <input id="rpw" type="password" required minLength={8} className={inputClass} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" />
        </Field>
        <div className="grid grid-cols-[1fr_7rem] gap-3">
          <Field label="Department" id="dept">
            <select id="dept" required className={inputClass} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
              <option value="">Choose…</option>
              {departments.map((d) => <option key={d}>{d}</option>)}
            </select>
          </Field>
          <Field label="Year" id="year">
            <select id="year" className={inputClass} value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })}>
              {[1, 2, 3, 4, 5, 6].map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </Field>
        </div>
        <label className="flex gap-2 text-sm text-slate-600">
          <input type="checkbox" className="mt-0.5 size-4 accent-royal" checked={agree} onChange={(e) => setAgree(e.target.checked)} required />
          <span>I understand Mindora is a wellbeing support tool, not a medical or emergency service, and nothing I enter is shared with staff unless I agree.</span>
        </label>
        <ErrorNote>{error}</ErrorNote>
        <Button type="submit" size="lg" className="w-full" loading={busy} disabled={!agree}>Create account</Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account? <Link to="/login" className="font-medium text-royal hover:underline">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
