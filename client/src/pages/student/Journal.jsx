import { useState } from 'react';
import { BookLock, Mic, Trash2, Lock } from 'lucide-react';
import { useApi } from '../../lib/useApi.js';
import { api, errorMessage } from '../../lib/api.js';
import { MOODS } from '../../lib/constants.js';
import { fmtDay } from '../../lib/format.js';
import { Card, PageHeader, Spinner, EmptyState, ErrorNote, Badge } from '../../components/ui.jsx';

export default function Journal() {
  const { data, loading, reload } = useApi('/student/journal');
  const [error, setError] = useState('');
  if (loading) return <Spinner />;
  const remove = async (id) => {
    try {
      await api.delete(`/student/journal/${id}`);
      reload();
    } catch (err) {
      setError(errorMessage(err));
    }
  };
  return (
    <>
      <PageHeader eyebrow="Private" title="My reflections" subtitle="Notes you add to your check-ins. Only you can read these. They are never shared with staff, included in referrals, or sent to AI." />
      <ErrorNote>{error}</ErrorNote>
      {data.entries.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {data.entries.map((e) => {
            const m = MOODS.find((x) => x.value === e.mood);
            return (
              <Card key={e.id} className="group p-5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium text-navy-900">
                    <span className="text-xl">{m?.emoji}</span> {fmtDay(e.day, { weekday: 'long', day: 'numeric', month: 'long' })}
                  </span>
                  <span className="flex items-center gap-2">
                    {e.mode === 'voice' && <Badge tone="blue" icon={Mic}>Voice</Badge>}
                    <button onClick={() => remove(e.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-coral/10 hover:text-coral-ink" aria-label="Delete this reflection">
                      <Trash2 className="size-4" />
                    </button>
                  </span>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-slate-700">{e.text}</p>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card><EmptyState icon={BookLock} title="No reflections yet">Add a short note or speak one when you check in.</EmptyState></Card>
      )}
      <p className="mt-6 flex items-center gap-1.5 text-xs text-slate-400"><Lock className="size-3.5" /> Deleting a reflection removes the text; your check-in scores stay.</p>
    </>
  );
}
