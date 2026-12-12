import { useState } from 'react';
import { ScrollText } from 'lucide-react';
import { useApi } from '../../lib/useApi.js';
import { fmtDateTime } from '../../lib/format.js';
import { Badge, Card, PageHeader, Spinner, Tabs } from '../../components/ui.jsx';

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'case', label: 'Cases' },
  { value: 'consent', label: 'Consent' },
  { value: 'note', label: 'Notes' },
  { value: 'auth', label: 'Sign-in' },
  { value: 'staff', label: 'Staff' },
];

export default function Audit() {
  const [filter, setFilter] = useState('');
  const { data, loading } = useApi(`/admin/audit?limit=200${filter ? `&action=${filter}` : ''}`);
  return (
    <>
      <PageHeader eyebrow="Administration" title="Audit log" subtitle="Who did what, and when. Records actions only, never the content of notes, reflections or messages. Students are not named." action={<Tabs value={filter} onChange={setFilter} tabs={FILTERS} />} />
      {loading ? <Spinner /> : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-soft text-left text-xs text-slate-500">
                <tr><th className="px-5 py-3 font-medium">When</th><th className="font-medium">Who</th><th className="font-medium">Action</th><th className="font-medium">Target</th><th className="px-5 font-medium">Details</th></tr>
              </thead>
              <tbody>
                {data.entries.map((e) => (
                  <tr key={e.id} className="border-t border-slate-100">
                    <td className="px-5 py-2.5 whitespace-nowrap text-slate-600">{fmtDateTime(e.at)}</td>
                    <td>{e.actor} {e.actorRole && <Badge tone="neutral">{e.actorRole}</Badge>}</td>
                    <td><code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{e.action}</code></td>
                    <td className="text-slate-600">{e.targetType || '—'}</td>
                    <td className="px-5 text-xs text-slate-500">{e.meta ? Object.entries(e.meta).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' · ') : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!data.entries.length && <p className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500"><ScrollText className="size-4" /> No entries.</p>}
          </div>
        </Card>
      )}
    </>
  );
}
