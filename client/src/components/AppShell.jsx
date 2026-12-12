import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, SmilePlus, Radar, HeartHandshake, LineChart, BookLock, ShieldCheck, Inbox, Users,
  CalendarDays, Clock, BarChart3, UserCog, Settings, ScrollText, LogOut, Menu, X,
} from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { Logo } from './Logo.jsx';
import { HelpNowButton } from './HelpNow.jsx';
import { cx } from './ui.jsx';

const NAV = {
  student: [
    { to: '/student', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/student/check-in', label: 'Daily check-in', icon: SmilePlus },
    { to: '/student/insights', label: 'Early warning', icon: Radar },
    { to: '/student/support', label: 'Support', icon: HeartHandshake },
    { to: '/student/trends', label: 'My trends', icon: LineChart },
    { to: '/student/journal', label: 'Private journal', icon: BookLock },
    { to: '/student/privacy', label: 'Privacy & consent', icon: ShieldCheck },
  ],
  mentor: [
    { to: '/mentor', label: 'Support cases', icon: Inbox, end: true },
    { to: '/mentor/mentees', label: 'My mentees', icon: Users },
  ],
  counsellor: [
    { to: '/counsellor', label: 'Support queue', icon: Inbox, end: true },
    { to: '/counsellor/appointments', label: 'Appointments', icon: CalendarDays },
    { to: '/counsellor/availability', label: 'Availability', icon: Clock },
  ],
  admin: [
    { to: '/admin', label: 'Institutional insights', icon: BarChart3, end: true },
    { to: '/admin/staff', label: 'Staff accounts', icon: UserCog },
    { to: '/admin/settings', label: 'Support settings', icon: Settings },
    { to: '/admin/audit', label: 'Audit log', icon: ScrollText },
  ],
};

const ROLE_LABEL = { student: 'Student', mentor: 'Faculty mentor', counsellor: 'Counsellor', admin: 'College administrator' };

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const items = NAV[user.role] || [];

  const nav = (
    <nav className="flex flex-1 flex-col gap-1" aria-label="Main">
      {items.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition', isActive ? 'bg-royal text-white shadow-sm' : 'text-white/75 hover:bg-white/8 hover:text-white')
          }
        >
          <Icon className="size-[18px]" aria-hidden />
          {label}
        </NavLink>
      ))}
    </nav>
  );

  const footer = (
    <div className="mt-6 border-t border-white/10 pt-4">
      <div className="flex items-center gap-3 px-1">
        <span className="grid size-9 place-items-center rounded-full bg-white/10 text-sm font-semibold text-white">
          {user.name.split(' ').filter((w) => !w.endsWith('.')).map((w) => w[0]).slice(0, 2).join('')}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-white">{user.name}</p>
          <p className="truncate text-xs text-white/55">{ROLE_LABEL[user.role]}</p>
        </div>
      </div>
      <button
        onClick={async () => {
          await logout();
          navigate('/');
        }}
        className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-white/70 hover:bg-white/8 hover:text-white"
      >
        <LogOut className="size-[18px]" aria-hidden /> Sign out
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-white lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col bg-navy-950 p-4 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="mb-8 px-1 pt-1"><Logo /></div>
        {nav}
        {footer}
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between bg-navy-950 px-4 py-3 lg:hidden">
        <Logo />
        <button onClick={() => setOpen(!open)} className="rounded-lg p-2 text-white hover:bg-white/10" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </header>
      {open && (
        <div className="fixed inset-x-0 top-[60px] bottom-0 z-30 flex flex-col overflow-y-auto bg-navy-950 p-4 lg:hidden">
          {nav}
          {footer}
        </div>
      )}

      <main className="min-w-0 flex-1 bg-white px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-6xl animate-rise">
          <Outlet />
        </div>
      </main>
      {user.role === 'student' && <HelpNowButton floating />}
    </div>
  );
}
