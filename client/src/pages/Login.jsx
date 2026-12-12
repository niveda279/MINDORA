import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth, homeFor } from '../lib/auth.jsx';
import { Logo } from '../components/Layout.jsx';
import { Flash } from '../components/ui.jsx';

const BLURB = {
  student: 'Check in, see your own trend, ask for support.',
  mentor: 'See assigned cases with a handover summary and respond.',
  admin: 'Privacy-protected totals only.',
};

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    api.demoUsers().then(setUsers).catch((e) => setMsg({ tone: 'error', text: e.message }));
  }, []);

  async function go(id) {
    const u = await login(id);
    navigate(homeFor(u));
  }
  async function reset() {
    await api.resetDemo();
    setMsg({ tone: 'success', text: 'Demo data reset to the starting scenario.' });
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-brand-50 to-stone-50 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mb-3 flex justify-center text-2xl">
            <Logo />
          </div>
          <p className="text-lg font-medium text-slate-800">Your voice matters.</p>
          <p className="text-slate-500">Your support shouldn't stop at asking.</p>
        </div>

        <div className="space-y-3">
          {users.map((u) => (
            <button
              key={u.id}
              onClick={() => go(u.id)}
              className="w-full rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-sm transition hover:border-brand-500 hover:shadow"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-900">{u.name}</span>
                <span className="text-xs uppercase tracking-wide text-brand-700">{u.role}</span>
              </div>
              <p className="mt-1 text-sm text-slate-500">{u.program ?? u.title} · {BLURB[u.role]}</p>
            </button>
          ))}
        </div>

        <div className="mt-6 space-y-3">
          <Flash tone={msg?.tone} onClose={() => setMsg(null)}>{msg?.text}</Flash>
          <p className="text-center text-xs text-slate-500">
            Prototype with hard-coded demo logins and fictional data only.{' '}
            <button onClick={reset} className="underline hover:text-slate-800">Reset demo data</button>
          </p>
        </div>
      </div>
    </div>
  );
}
