import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '@/app/AppContext';
import { EXPERIMENTS, experimentById } from '@/content/experiments';
import { KEYS } from '@/content/keys';
import { PERIODS, QUADRANTS, periodLabel, type Period, type Quadrant } from '@/content/methodology';
import type { ExperimentId } from '@/content/types';
import { Button, Card, EmptyState, Segmented } from '@/components/ui';
import { store } from '@/data/store';
import { matrixCsv } from '@/lib/csv';
import { buildMatrix, commonMisconceptions, confidenceDistribution, countQuadrants, pct } from '@/lib/diagnostics';
import { downloadText, fileStamp } from '@/lib/exchange';
import { DemoToggle } from './OverviewTab';
import { classesOf, type TeacherData } from './types';
import { tr } from '@/i18n';

const ORDER: Quadrant[][] = [['strong', 'misconception'], ['weak', 'gap']];

export function MatrixTab({ students, attempts, demo, setDemo }: TeacherData) {
  const { settings } = useApp();
  const [exp, setExp] = useState<ExperimentId | 'all'>('all');
  const [part, setPart] = useState<string>('all');
  const [cls, setCls] = useState('all');
  const [period, setPeriod] = useState<Period | 'all'>('all');
  const [basis, setBasis] = useState<'first' | 'latest'>('first');
  const [note, setNote] = useState('');
  const def = exp === 'all' ? undefined : experimentById(exp);
  useEffect(() => { setPart('all'); setNote(settings.matrixNotes[exp] ?? ''); }, [exp]); // eslint-disable-line react-hooks/exhaustive-deps

  const entries = buildMatrix(attempts, students, { experimentId: exp, classGroup: cls, period, includeDemo: demo, basis, part: part === 'all' ? undefined : part });
  const counts = countQuadrants(entries);
  const total = entries.length;
  const misc = commonMisconceptions(entries);
  const dist = confidenceDistribution(entries);
  const byPeriod = PERIODS.map((p) => {
    const e = buildMatrix(attempts, students, { experimentId: exp, classGroup: cls, period: p.value, includeDemo: demo, basis, part: part === 'all' ? undefined : part });
    return { name: p.label, n: e.length, share: pct(countQuadrants(e).misconception, e.length) };
  });
  const firstVsLatest = (['first', 'latest'] as const).map((b) => {
    const e = buildMatrix(attempts, students, { experimentId: exp, classGroup: cls, period, includeDemo: demo, basis: b });
    return { name: b === 'first' ? tr("Алғашқы зерттеу") : tr("Соңғы зерттеу"), share: pct(countQuadrants(e).misconception, e.length), n: e.length };
  });

  return (
    <div className="space-y-5">
      <Card className="space-y-3 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm font-semibold text-navy">{tr("Тәжірибе")}
            <select className="input mt-1 w-72" value={exp} onChange={(e) => setExp(e.target.value as ExperimentId | 'all')}>
              <option value="all">{tr("Барлық тәжірибе")}</option>
              {EXPERIMENTS.map((e) => <option key={e.id} value={e.id}>№{e.number}. {e.title}</option>)}
            </select>
          </label>
          {def && def.parts.length > 1 && (
            <label className="text-sm font-semibold text-navy">{tr("Болжам бөлігі")}
              <select className="input mt-1 w-60" value={part} onChange={(e) => setPart(e.target.value)}>
                <option value="all">{tr("Барлық бөлік дұрыс болса")}</option>
                {def.parts.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </label>
          )}
          <label className="text-sm font-semibold text-navy">{tr("Сынып")}
            <select className="input mt-1 w-40" value={cls} onChange={(e) => setCls(e.target.value)}>
              <option value="all">{tr("Барлығы")}</option>
              {classesOf(students).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-navy">{tr("Бағалау кезеңі")}
            <select className="input mt-1 w-40" value={period} onChange={(e) => setPeriod(e.target.value as Period | 'all')}>
              <option value="all">{tr("Барлығы")}</option>
              {PERIODS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Segmented label={tr("Негіз")} value={basis} onChange={setBasis} options={[{ value: 'first', label: tr("Алғашқы болжам") }, { value: 'latest', label: tr("Соңғы зерттеу") }]} />
          <DemoToggle value={demo} onChange={setDemo} />
          <Button size="sm" variant="secondary" disabled={!total} icon={<Download size={15} />} onClick={() => downloadText(`matrica-${fileStamp()}.csv`, matrixCsv(entries), 'text/csv;charset=utf-8')}>CSV</Button>
        </div>
        <p className="text-xs text-ink-mute">{tr("Ереже: сенімділік 3 — жоғары, 1–2 — төмен. Көп бөлікті болжам барлық бөлігі кілтпен сәйкес келгенде ғана «дұрыс» саналады (немесе бөлікті жеке таңдаңыз). Дұрыстық тек диагностика үшін қолданылады.")}</p>
      </Card>

      {total === 0 ? (
        <EmptyState title={tr("Матрица үшін дерек жоқ")} text={tr("Бекітілген болжамы бар зерттеулер пайда болғанда матрица толтырылады. Сүзгілерді тексеріңіз немесе демонстрациялық деректерді қосыңыз.")} />
      ) : (
        <>
          <div className="overflow-x-auto">
            <div className="grid min-w-[640px] grid-cols-[140px_1fr_1fr] gap-2" data-testid="matrix">
              <div />
              <div className="rounded-lg bg-navy px-3 py-2 text-center text-sm font-bold text-white">{tr("Болжам ДҰРЫС")}</div>
              <div className="rounded-lg bg-navy px-3 py-2 text-center text-sm font-bold text-white">{tr("Болжам ҚАТЕ")}</div>
              {ORDER.map((row, ri) => (
                <div key={ri} className="contents">
                  <div className="flex items-center justify-center rounded-lg bg-navy-50 px-2 text-center text-sm font-bold text-navy">{ri === 0 ? tr("Сенімділік 3") : tr("Сенімділік 1–2")}</div>
                  {row.map((q) => {
                    const info = QUADRANTS[q];
                    const people = entries.filter((e) => e.quadrant === q);
                    return (
                      <div key={q} className="rounded-xl border-2 p-4" style={{ borderColor: info.color, background: info.soft }} data-testid={`quadrant-${q}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-lg font-bold" style={{ color: info.color }}>{info.icon} {info.title}</p>
                            <p className="text-xs text-ink-soft">{info.hint}</p>
                          </div>
                          <p className="num text-right"><span className="text-3xl font-extrabold" style={{ color: info.color }} data-testid={`count-${q}`}>{counts[q]}</span><br /><span className="text-xs font-semibold text-ink-mute">{pct(counts[q], total)}%</span></p>
                        </div>
                        <ul className="mt-2 flex flex-wrap gap-1">
                          {people.map((e) => (
                            <li key={e.attempt.id}>
                              <Link to={`/results/${e.attempt.id}`} className="inline-block rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-navy hover:underline" title={tr("№{0}, {1}-зерттеу", experimentById(e.attempt.experimentId)!.number, e.attempt.attemptNo)}>
                                {e.student.name}{exp === 'all' && ` · №${experimentById(e.attempt.experimentId)!.number}`}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <p className="text-sm text-ink-soft">{tr("Барлығы:")} <strong>{total}</strong> {tr("болжам. «Қате түсінік» аймағы — келесі сабақтың басты бағыты.")}</p>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="p-5">
              <h3 className="mb-2 font-bold">{tr("Сенімділік бойынша бөліну")}</h3>
              <div className="h-56">
                <ResponsiveContainer>
                  <BarChart data={dist.map((d) => ({ name: tr("Сенімділік {0}", d.confidence), [tr("Дұрыс")]: d.correct, [tr("Қате")]: d.wrong }))}>
                    <CartesianGrid stroke="#EDF1F6" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey={tr("Дұрыс")} stackId="a" fill="#15803D" />
                    <Bar dataKey={tr("Қате")} stackId="a" fill="#B91C1C" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card className="p-5">
              <h3 className="mb-2 font-bold">{tr("«Сенімді қате» үлесінің өзгерісі")}</h3>
              <div className="h-56">
                <ResponsiveContainer>
                  <LineChart data={byPeriod}>
                    <CartesianGrid stroke="#EDF1F6" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v: number, _n, p) => [`${v}% (n=${(p.payload as { n: number }).n})`, tr("Сенімді қате")]} />
                    <Line dataKey="share" stroke="#B91C1C" strokeWidth={2.5} dot />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-ink-mute">{tr("Бағалау кезеңі бойынша (кезеңді «Оқушылар» бөлімінде белгілейсіз). Зерттеулер бойынша:")} {firstVsLatest.map((x) => `${x.name} — ${x.share}% (n=${x.n})`).join('; ')}.</p>
            </Card>
          </div>

          <Card className="p-5">
            <h3 className="mb-2 font-bold">{tr("Жиі кездесетін «сенімді қате» жауаптар")}</h3>
            {misc.length === 0 ? <p className="text-sm text-ink-mute">{tr("Бұл сүзгі бойынша «сенімді қате» болжам жоқ.")}</p> : (
              <ul className="space-y-2 text-sm">
                {misc.slice(0, 8).map((m) => (
                  <li key={m.experimentId + m.optionText} className="rounded-lg bg-red-50 px-3 py-2">
                    <strong>№{experimentById(m.experimentId)!.number}</strong> · {m.optionText} — <strong>{m.count}</strong> {tr("оқушы")}
                    <span className="block text-xs text-red-900">{tr("Бағытталған қате түсінік:")} {KEYS[m.experimentId].misconception}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
      <Card className="p-5">
        <label className="label" htmlFor="matrix-note">{tr("Келесі сабақта «Қате түсінік» аймағы үшін")}{exp !== 'all' ? ` (№${def!.number})` : ''}:</label>
        <textarea id="matrix-note" className="input" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        <Button className="mt-2" size="sm" variant="secondary" onClick={() => store.saveSettings({ matrixNotes: { ...settings.matrixNotes, [exp]: note } })}>{tr("Жазбаны сақтау")}</Button>
        {period !== 'all' && <p className="mt-1 text-xs text-ink-mute">{tr("Кезең:")} {periodLabel(period)}</p>}
      </Card>
    </div>
  );
}
