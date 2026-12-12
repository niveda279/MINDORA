import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../lib/api.js';
import { Card, Loading, PageTitle } from '../components/ui.jsx';

const HIDDEN = 'Hidden (<5)';

function Stat({ label, value, unit, hint }) {
  const hidden = value == null;
  return (
    <Card>
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`mt-1 text-3xl font-semibold tracking-tight ${hidden ? 'text-slate-400' : 'text-slate-900'}`}>
        {hidden ? HIDDEN : value}
        {!hidden && unit && <span className="ml-1 text-base font-normal text-slate-500">{unit}</span>}
      </p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </Card>
  );
}

export default function Admin() {
  const [a, setA] = useState(null);
  useEffect(() => {
    api.analytics().then(setA);
  }, []);
  if (!a) return <Loading />;

  const shownCats = a.byCategory.filter((g) => !g.hidden);
  const hiddenCats = a.byCategory.filter((g) => g.hidden);

  return (
    <div className="space-y-6">
      <PageTitle title="Campus wellbeing overview" subtitle="Aggregate totals only. Individual check-ins and names are never visible here." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Stat label="Total support requests" value={a.totalRequests} />
        <Stat label="Average time to first response" value={a.avgResponseHours} unit="hours" hint="Target: within 48 hours, compared with a 3-week wait today" />
        <Stat label="Follow-up completion" value={a.followUpRate} unit="%" hint='Students who answered "Did it help?" after staff acted' />
        <Stat label="Pending" value={a.pending} />
        <Stat label="Resolved" value={a.resolved} />
        <Stat label="Escalated after 48h" value={a.escalated} hint="Requests that needed a supervisor" />
      </div>

      <Card>
        <h2 className="font-medium text-slate-900">Requests by category</h2>
        <div className="mt-4 h-64" role="img" aria-label="Bar chart of support requests by category">
          <ResponsiveContainer>
            <BarChart data={shownCats} margin={{ top: 8, right: 8, bottom: 0, left: -16 }} barCategoryGap="30%">
              <CartesianGrid vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#475569' }} tickLine={false} axisLine={{ stroke: '#e2e8f0' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} tickLine={false} axisLine={false} />
              <Tooltip
                cursor={{ fill: '#f1f5f9' }}
                formatter={(v) => [v, 'Requests']}
                contentStyle={{ borderRadius: 12, borderColor: '#e7e5e4', fontSize: 12 }}
              />
              <Bar dataKey="count" fill="#0f766e" radius={[4, 4, 0, 0]} maxBarSize={56} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <table className="mt-4 w-full text-sm">
          <caption className="sr-only">Requests by category</caption>
          <tbody className="divide-y divide-stone-100">
            {a.byCategory.map((g) => (
              <tr key={g.category}>
                <td className="py-2 text-slate-700">{g.category}</td>
                <td className={`py-2 text-right tabular-nums ${g.hidden ? 'text-slate-400' : 'text-slate-900'}`}>{g.hidden ? HIDDEN : g.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {hiddenCats.length > 0 && (
          <p className="mt-3 text-xs text-slate-500">
            🔒 {hiddenCats.map((g) => g.category).join(', ')}: fewer than {a.minGroupSize} requests, so hidden to protect privacy.
          </p>
        )}
      </Card>

      <p className="text-center text-xs text-slate-500">
        Groups smaller than {a.minGroupSize} are always hidden. Flags are never used for marks or discipline.
      </p>
    </div>
  );
}
