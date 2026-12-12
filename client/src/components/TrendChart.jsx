import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend, ReferenceArea } from 'recharts';
import { METRIC_COLORS, METRIC_LABELS } from '../lib/constants.js';

export function TrendChart({ data, xKey = 'day', metrics = ['mood', 'stress'], height = 260, formatX = (v) => v, highlight }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey={xKey} tickFormatter={formatX} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} minTickGap={16} />
          <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
          {highlight && <ReferenceArea x1={highlight[0]} x2={highlight[1]} fill="#F59E0B" fillOpacity={0.08} />}
          <Tooltip labelFormatter={formatX} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {metrics.map((m) => (
            <Line
              key={m}
              type="monotone"
              dataKey={m}
              name={METRIC_LABELS[m]}
              stroke={METRIC_COLORS[m]}
              strokeWidth={2.5}
              dot={{ r: 2.5 }}
              activeDot={{ r: 5 }}
              connectNulls
              animationDuration={900}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MetricToggles({ value, onChange }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {Object.keys(METRIC_LABELS).map((m) => {
        const on = value.includes(m);
        return (
          <button
            key={m}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== m) : [...value, m])}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${on ? 'border-transparent bg-navy-950 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'}`}
          >
            <span className="size-2 rounded-full" style={{ backgroundColor: METRIC_COLORS[m] }} />
            {METRIC_LABELS[m]}
          </button>
        );
      })}
    </div>
  );
}
