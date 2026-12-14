import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { EXPERIMENTS } from '@/content/experiments';
import { Card, EmptyState } from '@/components/ui';
import { experimentStats } from '@/lib/diagnostics';
import type { TeacherData } from './types';
import { tr } from '@/i18n';

export function DemoToggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inline-flex items-center gap-2 text-sm font-semibold text-ink-soft">
      <input type="checkbox" className="h-4 w-4 accent-[#0E9F8E]" checked={value} onChange={(e) => onChange(e.target.checked)} />
      {tr("Демонстрациялық деректерді қосу")}
    </label>
  );
}

export function OverviewTab({ students, attempts, assessments, demo, setDemo }: TeacherData) {
  const st = students.filter((s) => demo || !s.isDemo);
  const ids = new Set(st.map((s) => s.id));
  const at = attempts.filter((a) => ids.has(a.studentId));
  const done = at.filter((a) => a.stage === 'done');
  const assessed = done.filter((a) => assessments.some((x) => x.attemptId === a.id)).length;
  const stats = experimentStats(at);
  return (
    <div className="space-y-6">
      <DemoToggle value={demo} onChange={setDemo} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          [tr("Оқушылар"), st.length],
          [tr("Зерттеулер"), at.length],
          [tr("Аяқталған"), done.length],
          [tr("Бағаланбаған (аяқталған)"), done.length - assessed],
        ].map(([k, v]) => (
          <Card key={k} className="p-4"><p className="text-sm text-ink-mute">{k}</p><p className="num text-3xl font-bold text-navy">{v}</p></Card>
        ))}
      </div>
      {at.length === 0 ? (
        <EmptyState title={tr("Әзірге нәтиже жоқ")} text={tr("Оқушылар тәжірибе жасағанда немесе олардың JSON файлдарын «Деректер» бөлімінде импорттағанда, статистика осында пайда болады.")} />
      ) : (
        <>
          <Card className="p-5">
            <h2 className="mb-3 text-lg font-bold">{tr("Тәжірибелер бойынша статистика")}</h2>
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={stats.map((s) => ({ name: `№${s.experiment.number}`, [tr("Зерттеулер")]: s.attempts, [tr("Аяқталған")]: s.completed }))}>
                  <CartesianGrid stroke="#EDF1F6" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey={tr("Зерттеулер")} fill="#93A8C7" radius={[4, 4, 0, 0]} />
                  <Bar dataKey={tr("Аяқталған")} fill="#0E9F8E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card className="overflow-x-auto p-5">
            <h2 className="mb-3 text-lg font-bold">{tr("Сыныптың прогресі")}</h2>
            <table className="w-full min-w-[760px] text-sm">
              <thead><tr className="text-left text-ink-mute"><th className="py-2">{tr("Оқушы")}</th>{EXPERIMENTS.map((e) => <th key={e.id} className="py-2 text-center">№{e.number}</th>)}<th className="py-2 text-right">{tr("Аяқталды")}</th></tr></thead>
              <tbody>
                {st.map((s) => {
                  const mine = at.filter((a) => a.studentId === s.id);
                  return (
                    <tr key={s.id} className="border-t border-line">
                      <td className="py-1.5 pr-2 font-semibold text-navy">{s.name}{s.isDemo && <span className="ml-1 text-xs font-normal text-amber-700">{tr("демо")}</span>}</td>
                      {EXPERIMENTS.map((e) => {
                        const x = mine.filter((a) => a.experimentId === e.id);
                        const dn = x.some((a) => a.stage === 'done');
                        return <td key={e.id} className="py-1.5 text-center" title={dn ? tr("аяқталды") : x.length ? tr("жалғасуда") : tr("басталмаған")}>{dn ? <span className="text-teal-700">●</span> : x.length ? <span className="text-amber-600">◐</span> : <span className="text-slate-300">○</span>}</td>;
                      })}
                      <td className="num py-1.5 text-right">{new Set(mine.filter((a) => a.stage === 'done').map((a) => a.experimentId)).size}/12</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-ink-mute">{tr("● аяқталды · ◐ жалғасуда · ○ басталмаған")}</p>
          </Card>
          <Card className="overflow-x-auto p-5">
            <h2 className="mb-3 text-lg font-bold">{tr("Тәжірибе деңгейіндегі көрсеткіштер")}</h2>
            <table className="w-full min-w-[640px] text-sm">
              <thead><tr className="text-left text-ink-mute"><th className="py-2">{tr("Тәжірибе")}</th><th>{tr("Оқушы")}</th><th>{tr("Зерттеу")}</th><th>{tr("Аяқталған")}</th><th>{tr("Дұрыс болжам үлесі")}</th><th>{tr("Орташа сенімділік")}</th></tr></thead>
              <tbody>{stats.map((s) => <tr key={s.experiment.id} className="border-t border-line"><td className="py-1.5">№{s.experiment.number}. {s.experiment.title}</td><td className="num">{s.students}</td><td className="num">{s.attempts}</td><td className="num">{s.completed}</td><td className="num">{s.attempts ? `${s.correctShare}%` : '—'}</td><td className="num">{s.avgConfidence ? s.avgConfidence.toFixed(1) : '—'}</td></tr>)}</tbody>
            </table>
            <p className="mt-2 text-xs text-ink-mute">{tr("«Дұрыс болжам үлесі» — тек диагностика үшін; болжамның дұрыстығы бағаланбайды.")}</p>
          </Card>
        </>
      )}
    </div>
  );
}
