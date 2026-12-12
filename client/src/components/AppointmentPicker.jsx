import { useEffect, useState } from 'react';
import { api, errorMessage } from '../lib/api.js';
import { fmtDay } from '../lib/format.js';
import { Spinner, ErrorNote, cx } from './ui.jsx';

export function AppointmentPicker({ counsellorId, value, onChange }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [day, setDay] = useState(null);

  useEffect(() => {
    if (!counsellorId) return;
    setData(null);
    api
      .get(`/student/appointments/slots?counsellorId=${counsellorId}`)
      .then((r) => {
        setData(r.data);
        setDay(r.data.days[0]?.day || null);
      })
      .catch((e) => setError(errorMessage(e)));
  }, [counsellorId]);

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Spinner label="Finding free times" />;
  if (!data.days.length) return <p className="text-sm text-slate-500">No free times in the next two weeks. You can still send the request and the counsellor will offer a time.</p>;
  const slots = data.days.find((d) => d.day === day)?.slots || [];
  return (
    <div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {data.days.map((d) => (
          <button
            key={d.day}
            type="button"
            onClick={() => setDay(d.day)}
            className={cx('shrink-0 rounded-xl border px-3 py-2 text-center text-xs transition', day === d.day ? 'border-royal bg-royal text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-royal/40')}
          >
            <span className="block font-semibold">{fmtDay(d.day, { weekday: 'short' }).split(' ')[0]}</span>
            <span className="block">{fmtDay(d.day)}</span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {slots.map((s) => (
          <button
            key={s.start}
            type="button"
            onClick={() => onChange(value === s.start ? null : s.start)}
            aria-pressed={value === s.start}
            className={cx('rounded-lg border py-2 text-sm font-medium transition', value === s.start ? 'border-teal bg-teal text-navy-950' : 'border-slate-200 hover:border-teal')}
          >
            {s.time}
          </button>
        ))}
      </div>
      <p className="text-xs text-slate-400">{data.slotMinutes}-minute sessions. Times shown in the campus time zone.</p>
    </div>
  );
}
