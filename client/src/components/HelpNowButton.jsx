import { useNavigate } from 'react-router-dom';

// Always visible on every student screen. Independent of mood, rules and AI.
export default function HelpNowButton() {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate('/student/help-now')}
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-rose-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-rose-600/30 transition hover:bg-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
    >
      <span aria-hidden className="relative flex h-2.5 w-2.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-60" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
      </span>
      I Need Help Now
    </button>
  );
}
