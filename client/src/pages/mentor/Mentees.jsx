import { Users, Lock } from 'lucide-react';
import { useApi } from '../../lib/useApi.js';
import { Badge, Card, PageHeader, Spinner, EmptyState } from '../../components/ui.jsx';

export default function Mentees() {
  const { data, loading } = useApi('/staff/mentees');
  if (loading) return <Spinner />;
  return (
    <>
      <PageHeader eyebrow="Faculty mentorship" title="My mentees" subtitle="Students assigned to you. Their check-ins stay private; you only see details a student chooses to share in a support request." />
      {data.mentees.length ? (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-slate-100">
            {data.mentees.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-full bg-ice text-sm font-semibold text-royal">{m.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
                  <div>
                    <p className="font-medium">{m.name}</p>
                    <p className="text-xs text-slate-500">{m.department} · Year {m.year}</p>
                  </div>
                </div>
                {m.openRequest ? <Badge tone="amber">Open support request</Badge> : <span className="flex items-center gap-1 text-xs text-slate-400"><Lock className="size-3" /> Wellbeing data private</span>}
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <Card><EmptyState icon={Users} title="No mentees yet">Students are matched to mentors in their department when they register.</EmptyState></Card>
      )}
    </>
  );
}
