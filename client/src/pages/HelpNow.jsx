import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { Card, Flash } from '../components/ui.jsx';

// Creates a P1 case immediately on arrival. No mood score, rules or AI involved.
export default function HelpNow() {
  const { user } = useAuth();
  const [result, setResult] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [error, setError] = useState(null);
  const started = useRef(false);

  useEffect(() => {
    api.meta().then((m) => setContacts(m.contacts)); // contacts show even if the case call fails
    if (started.current) return;
    started.current = true;
    api.helpNow(user.id).then(setResult).catch((e) => setError(e.message));
  }, [user.id]);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="rounded-2xl bg-rose-600 p-6 text-white shadow-lg">
        <h1 className="text-2xl font-semibold">You're not alone. Help is on the way.</h1>
        <p className="mt-2 text-rose-50">
          If you are in immediate danger, call <a href="tel:112" className="font-semibold underline">112</a> or Campus Security now.
        </p>
      </div>

      {result && (
        <Flash>
          A counsellor has been alerted (<strong>P1 Critical</strong>, case {result.case.id}). {result.case.assigneeName} or the on-call team will contact you as soon as possible.
        </Flash>
      )}
      <Flash tone="error">{error && `We couldn't alert staff automatically (${error}). Please call one of the numbers below.`}</Flash>

      <Card>
        <h2 className="font-medium text-slate-900">Who to call</h2>
        <ul className="mt-3 divide-y divide-stone-100">
          {contacts.map((c) => (
            <li key={c.name} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <span className={`font-medium ${c.urgent ? 'text-rose-700' : 'text-slate-800'}`}>{c.name}</span>
              <span className="text-sm text-slate-600">{c.detail}</span>
            </li>
          ))}
        </ul>
      </Card>

      <p className="text-center text-sm text-slate-500">
        <Link to="/student" className="underline hover:text-slate-700">Back to home</Link>
      </p>
    </div>
  );
}
