import { ShieldCheck, Eye, EyeOff, Lock, Check, X } from 'lucide-react';
import { useApi } from '../../lib/useApi.js';
import { fmtDate } from '../../lib/format.js';
import { Card, CardHeader, PageHeader, Spinner, Badge, EmptyState } from '../../components/ui.jsx';

const MATRIX = [
  ['Your check-in scores', 'you', 'consent', 'consent', 'aggregate'],
  ['Early-warning explanation', 'you', 'consent', 'consent', 'aggregate'],
  ['Private reflections and journal', 'you', 'never', 'never', 'never'],
  ['Messages you choose to send', 'you', 'consent', 'consent', 'never'],
  ['Counsellor’s confidential notes', 'never', 'never', 'counsellor', 'never'],
];
const CELL = {
  you: <Badge tone="teal" icon={Check}>Yes</Badge>,
  consent: <Badge tone="blue" icon={Eye}>Only if you share</Badge>,
  counsellor: <Badge tone="purple" icon={Lock}>Counselling team</Badge>,
  aggregate: <Badge tone="neutral">Group totals only (5+ students)</Badge>,
  never: <Badge tone="neutral" icon={EyeOff}>Never</Badge>,
};

export default function Privacy() {
  const { data, loading } = useApi('/student/consents');
  return (
    <>
      <PageHeader eyebrow="Your data, your choice" title="Privacy and consent" subtitle="Who can see what, and every sharing decision you have made." />
      <Card className="mb-6 overflow-hidden">
        <CardHeader icon={ShieldCheck} iconClass="bg-teal/12 text-teal-ink" title="Who can see what" />
        <div className="overflow-x-auto p-5">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="pb-2 font-medium">Information</th>
                <th className="pb-2 font-medium">You</th>
                <th className="pb-2 font-medium">Faculty mentor</th>
                <th className="pb-2 font-medium">Counsellor</th>
                <th className="pb-2 font-medium">Administrator</th>
              </tr>
            </thead>
            <tbody>
              {MATRIX.map(([label, ...cells]) => (
                <tr key={label} className="border-t border-slate-100">
                  <td className="py-2.5 font-medium">{label}</td>
                  {cells.map((c, i) => <td key={i} className="py-2.5">{CELL[c]}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-slate-500">Mindora never diagnoses. Signals are suggestions for support, never used for grades or discipline. Sensitive staff actions are recorded in an audit log.</p>
        </div>
      </Card>

      <h2 className="mb-3 text-lg font-semibold">Your consent history</h2>
      {loading ? <Spinner /> : data.consents.length ? (
        <div className="space-y-3">
          {data.consents.map((c) => (
            <Card key={c.id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">Shared with {c.recipient} ({c.recipientRole === 'mentor' ? 'faculty mentor' : 'counsellor'})</p>
                {c.revokedAt ? <Badge tone="neutral" icon={X}>Withdrawn {fmtDate(c.revokedAt)}</Badge> : <Badge tone="blue" icon={Check}>Given {fmtDate(c.grantedAt)}</Badge>}
              </div>
              <p className="mt-2 text-sm text-slate-600">{c.statement}</p>
            </Card>
          ))}
          <p className="text-xs text-slate-500">To withdraw a consent, open the request under Support and choose “Withdraw request and sharing”. The shared details are removed from the case.</p>
        </div>
      ) : (
        <Card><EmptyState icon={ShieldCheck} title="You haven’t shared anything">Nothing leaves your account unless you agree.</EmptyState></Card>
      )}
    </>
  );
}
