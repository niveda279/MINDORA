import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { Button, Card, Flash, Loading, PageTitle } from '../components/ui.jsx';

export default function Consent() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [params] = useSearchParams();
  const source = params.get('source') === 'nudge' ? 'nudge' : 'self';

  const [meta, setMeta] = useState(null);
  const [ctx, setCtx] = useState(null);
  const [category, setCategory] = useState(state?.category || 'Academic');
  const [route, setRoute] = useState(null);
  const [share, setShare] = useState({ moodTrend: true, note: true, messageToSelf: false, plan: false });
  const [prefs, setPrefs] = useState([]);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([api.meta(), api.checkins(user.id), api.warning(user.id)]).then(([m, checkins, warning]) => {
      setMeta(m);
      setCtx({ latest: checkins.at(-1), warning });
    });
  }, [user.id]);

  useEffect(() => {
    api.routingPreview(user.id, category).then(setRoute);
    setAgreed(false); // recipient changed, so ask again
  }, [user.id, category]);

  if (!meta || !ctx) return <Loading />;

  const { latest, warning } = ctx;
  const items = [
    {
      key: 'moodTrend',
      label: 'My mood trend',
      preview: warning.baselineLabel ? `Usually “${warning.baselineLabel}”, recently “${warning.recentLabel}”` : latest ? `Latest: “${latest.mood}”` : null,
    },
    { key: 'note', label: "Today's note", preview: latest?.note ? `“${latest.note}”` : null },
    { key: 'plan', label: 'My small plan', preview: warning.plan ? `“${warning.plan}”` : null },
    { key: 'messageToSelf', label: 'My message to myself', preview: warning.messageToSelf ? `“${warning.messageToSelf}”` : null },
  ].filter((i) => i.preview);

  const togglePref = (p) => setPrefs((xs) => (xs.includes(p) ? xs.filter((x) => x !== p) : [...xs, p]));

  async function submit() {
    setBusy(true);
    try {
      const shareFlags = Object.fromEntries(items.map((i) => [i.key, !!share[i.key]]));
      const c = await api.createCase({ studentId: user.id, category, source, consent: true, share: shareFlags, preferences: prefs });
      navigate('/student', {
        state: { flash: `Your request was sent to ${c.assigneeName ?? c.assignedLabel}. You'll hear back within 48 hours. If not, it's automatically escalated.` },
      });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Request support" subtitle="You decide what is shared. Nothing is sent until you confirm." />
      <div className="space-y-5">
        <Card>
          <label className="block text-sm font-medium text-slate-700" htmlFor="category">What would you like support with?</label>
          <select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-2 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
          >
            {meta.categories.map((c) => <option key={c}>{c}</option>)}
          </select>
          {route && (
            <p className="mt-3 rounded-xl bg-stone-50 px-3 py-2 text-sm text-slate-700">
              This goes to <span className="font-medium">{route.assigneeName ?? route.assignedLabel}</span>
              {route.assigneeName && <span className="text-slate-500"> ({route.assignedLabel})</span>}
            </p>
          )}
        </Card>

        <Card>
          <p className="text-sm font-medium text-slate-700">What will be shared</p>
          <ul className="mt-3 space-y-2">
            {items.map((i) => (
              <li key={i.key}>
                <label className="flex cursor-pointer gap-3 rounded-xl border border-stone-200 p-3 hover:bg-stone-50">
                  <input
                    type="checkbox"
                    checked={!!share[i.key]}
                    onChange={(e) => setShare((s) => ({ ...s, [i.key]: e.target.checked }))}
                    className="mt-0.5 h-4 w-4 accent-brand-700"
                  />
                  <span className="text-sm">
                    <span className="font-medium text-slate-800">{i.label}</span>
                    <span className="block text-slate-500">{i.preview}</span>
                  </span>
                </label>
              </li>
            ))}
            <li className="px-3 text-xs text-slate-500">Your name and programme are always included so they can contact you. Your full check-in history is never shared.</li>
          </ul>
        </Card>

        <Card>
          <p className="text-sm font-medium text-slate-700">How would you like to be supported? <span className="font-normal text-slate-400">(optional)</span></p>
          <div className="mt-2 flex flex-wrap gap-2">
            {meta.preferences.map((p) => (
              <button
                type="button"
                key={p}
                aria-pressed={prefs.includes(p)}
                onClick={() => togglePref(p)}
                className={`rounded-full border px-3 py-1.5 text-sm ${prefs.includes(p) ? 'border-brand-600 bg-brand-50 text-brand-900' : 'border-stone-200 text-slate-600 hover:bg-stone-50'}`}
              >
                {p}
              </button>
            ))}
          </div>
        </Card>

        <Card className="border-brand-200">
          <label className="flex cursor-pointer gap-3">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-4 w-4 accent-brand-700" />
            <span className="text-sm text-slate-700">
              I agree to share the selected information with <span className="font-medium">{route?.assigneeName ?? route?.assignedLabel}</span>. Only the assigned staff can see it, and it is never used for marks or discipline.
            </span>
          </label>
        </Card>

        <Flash tone="error" onClose={() => setError(null)}>{error}</Flash>

        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => navigate('/student')}>Cancel</Button>
          <Button onClick={submit} disabled={!agreed || busy}>{busy ? 'Sending…' : 'Share and request support'}</Button>
        </div>
      </div>
    </div>
  );
}
