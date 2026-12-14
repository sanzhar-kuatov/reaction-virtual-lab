import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { tr } from '@/i18n';

export interface Series {
  name: string;
  color: string;
  points: { x: number; y: number }[];
  dashed?: boolean;
}

/** Observation graph («Нәтиженің графигі»). Axis labels are required by the observation sheet. */
/** Observation graph («Нәтиженің графигі»). Axis labels are required by the observation sheet. */
export function SimChart({ series, xLabel, yLabel, yDomain, xDomain, refY, height = 200 }: { series: Series[]; xLabel: string; yLabel: string; yDomain?: [number | 'auto', number | 'auto']; xDomain?: [number, number]; refY?: { y: number; label: string }; height?: number }) {
  const visible = series.filter((s) => s.points.length > 1);
  return (
    <figure className="rounded-xl border border-line bg-white p-3" aria-label={tr("График: көлденең — {0}, тік — {1}", xLabel, yLabel)}>
      <figcaption className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-mute">
        <span>
          {tr("Ось бойынша: көлденең —")} <strong className="text-ink-soft">{xLabel}</strong>{tr(", тік —")} <strong className="text-ink-soft">{yLabel}</strong>
        </span>
        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">{tr("Модельдік деректер")}</span>
      </figcaption>
      {visible.length === 0 ? (
        <div className="flex items-center justify-center text-sm text-ink-mute" style={{ height }}>
          {tr("График тәжірибе жүргізілгенде пайда болады.")}
        </div>
      ) : (
        <div style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
              <CartesianGrid stroke="#EDF1F6" />
              <XAxis dataKey="x" type="number" domain={xDomain ?? ['dataMin', 'dataMax']} tick={{ fontSize: 11, fill: '#64748B' }} allowDuplicatedCategory={false} />
              <YAxis type="number" domain={yDomain ?? ['auto', 'auto']} tick={{ fontSize: 11, fill: '#64748B' }} width={52} />
              <Tooltip formatter={(v: number) => v.toFixed(2)} labelFormatter={(l) => `${xLabel}: ${l}`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {refY && <ReferenceLine y={refY.y} stroke="#94A3B8" strokeDasharray="4 4" label={{ value: refY.label, fontSize: 11, fill: '#64748B', position: 'insideTopRight' }} />}
              {visible.map((s) => (
                <Line key={s.name} data={s.points} dataKey="y" name={s.name} stroke={s.color} strokeWidth={2.5} dot={false} isAnimationActive={false} strokeDasharray={s.dashed ? '6 4' : undefined} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </figure>
  );
}

/** Sample a function on [0, tEnd] for plotting. */
/** Sample a function on [0, tEnd] for plotting. */
export function sample(fn: (t: number) => number, tEnd: number, steps = 60): { x: number; y: number }[] {
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const t = (tEnd * i) / steps;
    out.push({ x: Math.round(t * 10) / 10, y: fn(t) });
  }
  return out;
}
