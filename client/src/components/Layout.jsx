import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth, homeFor } from '../lib/auth.jsx';
import HelpNowButton from './HelpNowButton.jsx';

const DEMO_ROLES = [
  { id: 'ananya', label: 'Student' },
  { id: 'mentor-rao', label: 'Mentor' },
  { id: 'admin', label: 'Admin' },
];

export function Logo() {
  return (
    <span className="flex items-center gap-2 font-semibold tracking-tight text-brand-900">
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden>
        <circle cx="16" cy="16" r="14" className="fill-brand-700" />
        <path d="M10 17c2 4 10 4 12 0" stroke="white" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <circle cx="12" cy="12.5" r="1.6" fill="white" />
        <circle cx="20" cy="12.5" r="1.6" fill="white" />
      </svg>
      Mindora
    </span>
  );
}

export default function Layout() {
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();

  async function switchTo(id) {
    const u = await login(id);
    navigate(homeFor(u));
  }

  const nav =
    user?.role === 'student'
      ? [
          ['/student', 'Home'],
          ['/student/check-in', 'Check in'],
        ]
      : user?.role === 'mentor'
        ? [['/mentor', 'My cases']]
        : [['/admin', 'Overview']];

  return (
    <div className="min-h-screen pb-28">
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <NavLink to={homeFor(user)}>
            <Logo />
          </NavLink>
          <nav className="flex gap-1">
            {nav.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                end
                className={({ isActive }) =>
                  `rounded-lg px-3 py-1.5 text-sm ${isActive ? 'bg-brand-50 font-medium text-brand-800' : 'text-slate-600 hover:bg-stone-100'}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <div className="hidden items-center gap-1 rounded-lg bg-stone-100 p-1 sm:flex" title="Demo only: switch role">
              <span className="px-1.5 text-xs text-slate-500">Demo:</span>
              {DEMO_ROLES.map((r) => (
                <button
                  key={r.id}
                  onClick={() => switchTo(r.id)}
                  className={`rounded-md px-2 py-1 text-xs ${user?.id === r.id ? 'bg-white font-medium text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <span className="text-slate-600">{user?.name}</span>
            <button onClick={logout} className="text-slate-500 hover:text-slate-800">
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
      {user?.role === 'student' && <HelpNowButton />}
    </div>
  );
}
