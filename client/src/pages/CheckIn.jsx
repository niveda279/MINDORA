import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { Button, Card, Flash, PageTitle } from '../components/ui.jsx';
import { MOODS } from '../lib/format.js';

export default function CheckIn() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ mood: null, category: '', note: '', messageToSelf: '', plan: '' });
  const [showPrivate, setShowPrivate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.meta().then((m) => setCategories(m.categories));
  }, []);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    if (!form.mood) return setError('Pick how you feel, or skip for today.');
    setSaving(true);
    try {
      const { checkin, warning } = await api.addCheckin({ studentId: user.id, ...form });
      if (warning.triggered && !warning.activeCaseId) {
        navigate('/student/nudge', { state: { warning, category: checkin.category } });
      } else {
        navigate('/student', { state: { flash: 'Check-in saved. Thanks for taking a moment for yourself.' } });
      }
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="How are you feeling today?" subtitle="About 30 seconds. Everything except your mood is optional." />
      <form onSubmit={submit} className="space-y-5">
        <Card>
          <fieldset>
            <legend className="sr-only">Mood</legend>
            <div className="grid grid-cols-5 gap-2">
              {MOODS.map((m) => {
                const active = form.mood === m.name;
                return (
                  <button
                    type="button"
                    key={m.name}
                    aria-pressed={active}
                    onClick={() => set('mood')(m.name)}
                    className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-3 text-xs transition sm:text-sm ${
                      active ? 'border-brand-600 bg-brand-50 font-medium text-brand-900 ring-2 ring-brand-200' : 'border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    <span className="text-2xl sm:text-3xl" aria-hidden>{m.emoji}</span>
                    {m.name}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </Card>

        <Card className="space-y-4">
          <div>
            <p className="text-sm font-medium text-slate-700">What's it mostly about? <span className="font-normal text-slate-400">(optional)</span></p>
            <div className="mt-2 flex flex-wrap gap-2">
              {categories.map((c) => (
                <button
                  type="button"
                  key={c}
                  aria-pressed={form.category === c}
                  onClick={() => set('category')(form.category === c ? '' : c)}
                  className={`rounded-full border px-3 py-1.5 text-sm ${form.category === c ? 'border-brand-600 bg-brand-50 text-brand-900' : 'border-stone-200 text-slate-600 hover:bg-stone-50'}`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Anything you want to note? <span className="font-normal text-slate-400">(optional)</span></span>
            <textarea
              rows={2}
              value={form.note}
              onChange={(e) => set('note')(e.target.value)}
              placeholder="A few words is enough"
              className="mt-2 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </label>
        </Card>

        <Card>
          <button type="button" onClick={() => setShowPrivate((s) => !s)} className="flex w-full items-center justify-between text-left">
            <span>
              <span className="text-sm font-medium text-slate-700">💌 Message to my future self & my small plan</span>
              <span className="block text-xs text-slate-500">Private. Shown back to you when things feel heavier.</span>
            </span>
            <span className="text-slate-400">{showPrivate ? '−' : '+'}</span>
          </button>
          {showPrivate && (
            <div className="mt-4 space-y-3">
              <textarea
                rows={2}
                value={form.messageToSelf}
                onChange={(e) => set('messageToSelf')(e.target.value)}
                placeholder="If future me is having a hard week, I want them to know…"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
              <textarea
                rows={2}
                value={form.plan}
                onChange={(e) => set('plan')(e.target.value)}
                placeholder="One or two small things that help me…"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>
          )}
        </Card>

        <Flash tone="error" onClose={() => setError(null)}>{error}</Flash>

        <div className="flex items-center justify-between">
          <Button type="button" variant="ghost" onClick={() => navigate('/student', { state: { flash: 'Skipped for today. That is completely fine.' } })}>
            Skip today
          </Button>
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save check-in'}</Button>
        </div>
      </form>
    </div>
  );
}
