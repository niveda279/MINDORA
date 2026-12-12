import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { Button, Card, Loading } from '../components/ui.jsx';

export default function Nudge() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [warning, setWarning] = useState(state?.warning ?? null);

  useEffect(() => {
    if (!warning) api.warning(user.id).then(setWarning);
  }, [warning, user.id]);

  if (!warning) return <Loading />;

  const later = (flash) => navigate('/student', { state: { flash } });

  return (
    <div className="mx-auto max-w-xl">
      <Card className="p-7">
        <p className="text-sm font-medium text-brand-700">A gentle check from Mindora</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">Things seem to have felt heavier lately.</h1>
        <p className="mt-2 text-slate-600">That's okay. You don't have to handle it alone. Would some support help right now?</p>

        {warning.messageToSelf && (
          <figure className="mt-6 rounded-2xl bg-brand-50 p-5">
            <figcaption className="text-xs font-medium uppercase tracking-wide text-brand-700">💌 A message from you, to you</figcaption>
            <blockquote className="mt-2 text-lg leading-relaxed text-brand-900">“{warning.messageToSelf}”</blockquote>
            {warning.plan && <p className="mt-3 text-sm text-brand-800"><span className="font-medium">Your plan:</span> {warning.plan}</p>}
          </figure>
        )}

        <div className="mt-6 flex flex-col gap-2">
          <Button onClick={() => navigate('/student/consent?source=nudge', { state: { category: state?.category } })}>
            Yes, I need support
          </Button>
          <Button variant="secondary" onClick={() => later("No problem. We'll check in again tomorrow.")}>Maybe later</Button>
          <Button variant="ghost" onClick={() => later("Good to hear. Your support options are always here.")}>I'm okay for now</Button>
        </div>

        <details className="mt-6 text-sm text-slate-600">
          <summary className="cursor-pointer text-slate-500 hover:text-slate-700">Why am I seeing this?</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {warning.reasons.map((r) => <li key={r.code}>{r.text}</li>)}
          </ul>
          <p className="mt-2 text-xs text-slate-500">
            Simple rules compare you only with your own earlier check-ins, never with other students. No AI is involved, and nobody is told unless you say yes.
          </p>
        </details>
      </Card>
    </div>
  );
}
