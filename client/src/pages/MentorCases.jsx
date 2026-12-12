import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { Button, Card, Flash, Loading, PageTitle } from '../components/ui.jsx';
import { PriorityBadge, StatusBadge, Tag } from '../components/Badges.jsx';
import { timeAgo } from '../lib/format.js';

export default function MentorCases() {
  const { user } = useAuth();
  const [cases, setCases] = useState(null);
  const [tab, setTab] = useState('active');
  const [flash, setFlash] = useState(null);
  const [simulating, setSimulating] = useState(false);

  const load = useCallback(() => api.casesForStaff(user.id).then(setCases), [user.id]);
  useEffect(() => {
    load();
  }, [load]);

  async function simulate() {
    setSimulating(true);
    const { escalated } = await api.simulateEscalation();
    setFlash(
      escalated.length
        ? { tone: 'warning', text: `${escalated.length} case(s) had no response within 48 hours and were escalated to ${escalated[0].escalatedToName}: ${escalated.map((c) => c.studentName).join(', ')}.` }
        : { tone: 'success', text: 'No overdue cases. Every ordinary request has had a response.' },
    );
    await load();
    setSimulating(false);
  }

  if (!cases) return <Loading />;
  const active = cases.filter((c) => c.status !== 'resolved');
  const shown = tab === 'active' ? active : cases.filter((c) => c.status === 'resolved');

  return (
    <div>
      <PageTitle title="My cases" subtitle={`${user.title} · cases routed to you, with the student's consent`}>
        <div className="text-right">
          <Button variant="secondary" onClick={simulate} disabled={simulating}>
            ⏩ Simulate 48 hours
          </Button>
          <p className="mt-1 text-xs text-slate-500">Demo: runs the escalation job as if 48h had passed</p>
        </div>
      </PageTitle>

      <div className="mb-4 space-y-3">
        <Flash tone={flash?.tone} onClose={() => setFlash(null)}>{flash?.text}</Flash>
      </div>

      <div className="mb-3 flex gap-1">
        {[
          ['active', `Active (${active.length})`],
          ['resolved', `Resolved (${cases.length - active.length})`],
        ].map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`rounded-lg px-3 py-1.5 text-sm ${tab === k ? 'bg-white font-medium shadow-sm ring-1 ring-stone-200' : 'text-slate-600 hover:bg-stone-100'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Priority</th>
              <th className="px-5 py-3 font-medium">Student</th>
              <th className="px-5 py-3 font-medium">Category</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {shown.map((c) => (
              <tr key={c.id} className={`hover:bg-stone-50 ${c.status === 'escalated' ? 'bg-rose-50/50' : ''}`}>
                <td className="px-5 py-3"><PriorityBadge priority={c.priority} /></td>
                <td className="px-5 py-3">
                  <Link to={`/mentor/cases/${c.id}`} className="font-medium text-slate-900 hover:text-brand-700 hover:underline">
                    {c.studentName}
                  </Link>
                  {!c.respondedAt && c.status !== 'resolved' && <span className="ml-2 text-xs text-amber-700">● awaiting your response</span>}
                </td>
                <td className="px-5 py-3 text-slate-600">{c.category}</td>
                <td className="px-5 py-3">
                  <div className="flex flex-wrap gap-1">
                    <StatusBadge status={c.status} />
                    {c.escalated && c.status !== 'escalated' && <Tag className="bg-rose-50 text-rose-700 ring-rose-200">was escalated</Tag>}
                    {c.followUp && <Tag className="bg-amber-50 text-amber-800 ring-amber-200">follow-up</Tag>}
                  </div>
                </td>
                <td className="px-5 py-3 text-slate-500">{timeAgo(c.createdAt)}</td>
              </tr>
            ))}
            {!shown.length && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-slate-500">Nothing here.</td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
