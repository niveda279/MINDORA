import { Link } from 'react-router-dom';

export function LogoMark({ className = 'size-9' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="16" fill="#2563EB" />
      <path d="M14 44V22l9 12 9-12 9 12 9-12v22" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="50" cy="16" r="5" fill="#14B8A6" />
    </svg>
  );
}

export function Logo({ to = '/', light = true }) {
  return (
    <Link to={to} className="flex items-center gap-2.5" aria-label="Mindora home">
      <LogoMark />
      <span className={`font-display text-xl font-bold tracking-tight ${light ? 'text-white' : 'text-navy-950'}`}>MINDORA</span>
    </Link>
  );
}
