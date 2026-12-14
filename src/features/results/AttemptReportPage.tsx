import { ArrowLeft, Printer } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '@/app/AppContext';
import { experimentById } from '@/content/experiments';
import { moduleById } from '@/content/modules';
import { CONCLUSION_FIELDS, confidenceLabel, PROJECT, RUBRIC, rubricLevel, SELF_CHECK_ITEMS, SELF_CHECK_VALUES, periodLabel, verdictLabel } from '@/content/methodology';
import { Button, EmptyState } from '@/components/ui';
import { store, useLive } from '@/data/store';
import { totalScore } from '@/lib/assessment';
import { ObservationTable, optionText } from '../workflow/shared';

function Section({ title, color, children }: { title: string; color: string; children: ReactNode }) {
  return (
    <section className="break-inside-avoid border-t border-line pt-4">
      <h2 className="mb-2 text-sm font-bold uppercase tracking-wider" style={{ color }}>{title}</h2>
      {children}
    </section>
  );
}
const Line = ({ k, v }: { k: string; v?: ReactNode }) => (
  <p className="text-[14px] leading-relaxed"><span className="font-semibold text-navy">{k}: </span>{v || '—'}</p>
);

export function AttemptReportPage() {
  const { attemptId } = useParams();
  const { activeStudent, teacherMode } = useApp();
  const data = useLive(async () => {
    const a = await store.getAttempt(attemptId!);
    if (!a) return null;
    return { a, s: await store.getStudent(a.studentId), as: await store.getAssessment(a.id) };
  }, [attemptId]);
  if (data === undefined) return <div className="p-10 text-center text-ink-mute">Жүктелуде…</div>;
  if (!data || (!teacherMode && data.a.studentId !== activeStudent?.id))
    return <div className="mx-auto max-w-xl px-4 py-16"><EmptyState title="Есеп табылмады" text="Бұл есеп жойылған немесе басқа оқушыға тиесілі." action={<Link to="/results" className="font-semibold text-teal-700 underline">Менің нәтижелерім</Link>} /></div>;
  const { a, s, as } = data;
  const def = experimentById(a.experimentId)!;
  const j = a.justification;
  return (
    <div className="mx-auto max-w-[860px] px-4 py-8 sm:px-6">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link to={teacherMode && a.studentId !== activeStudent?.id ? '/teacher' : '/results'} className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-navy"><ArrowLeft size={16} /> Артқа</Link>
        <Button onClick={() => window.print()} icon={<Printer size={18} />}>Басып шығару / PDF сақтау</Button>
      </div>
      <article className="card space-y-4 p-6 sm:p-8" data-testid="report">
        <header>
          <p className="eyebrow text-teal-700">«{PROJECT.name}» · Зерттеу есебі</p>
          <h1 className="mt-1 text-2xl font-bold">№{def.number}. {def.title}</h1>
          <p className="text-sm text-ink-soft">{moduleById(def.moduleId).number}-модуль «{moduleById(def.moduleId).title}» · {def.level}-деңгей · {a.attemptNo}-зерттеу</p>
          <div className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
            <Line k="Оқушы" v={`${s?.name ?? '—'}${s?.classGroup ? `, ${s.classGroup}` : ''}`} />
            <Line k="Күні" v={new Date(a.completedAt ?? a.updatedAt).toLocaleDateString('kk-KZ', { dateStyle: 'long' })} />
            <Line k="Кезең" v={a.stage === 'done' ? 'Аяқталған' : 'Аяқталмаған'} />
            <Line k="Бағалау кезеңі" v={periodLabel(a.period ?? undefined)} />
          </div>
          {a.isDemo && <p className="mt-2 rounded bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800">Демонстрациялық деректер</p>}
        </header>
        <Section title="Сұрақ" color="#0B2545"><p className="text-[14px]">{def.question}</p></Section>
        <Section title="1. Болжа" color="#2563EB">
          <Line k="Бастапқы болжамым" v={optionText(def, a.prediction.answers).map((o) => (o.part ? `${o.part}: ${o.text}` : o.text)).join('; ')} />
          <Line k="Өйткені" v={a.prediction.reasoning} />
          {a.prediction.ownWords && <Line k="Өз сөзіммен" v={a.prediction.ownWords} />}
          <Line k="Сенімділігім" v={a.prediction.confidence ? `${a.prediction.confidence} — ${confidenceLabel(a.prediction.confidence)}` : undefined} />
        </Section>
        <Section title="2. Бақыла" color="#B45309">
          <Line k="Не өзгертеміз" v={a.observation.changed} />
          <Line k="Не тұрақты қалады" v={a.observation.constant} />
          <Line k="Нені өлшейміз" v={a.observation.measured} />
          <div className="my-2"><ObservationTable def={def} values={a.observation.measurements} readOnly /></div>
          <Line k="Не байқадым" v={a.observation.noticed} />
          <p className="text-xs text-ink-mute">Өлшемдер виртуалды модельден алынған (модельдік деректер, нақты зертхана өлшемі емес). Жүргізілген тәжірибелер: {a.observation.runs.map((r) => r.label).join(', ') || '—'}.</p>
        </Section>
        <Section title="3. Салыстыр" color="#15803D">
          <Line k="Нәтиже" v={verdictLabel(a.comparison.verdict ?? undefined)} />
          <Line k="Айырмашылығы" v={a.comparison.difference} />
        </Section>
        <Section title="4. Негізде" color="#7C3AED">
          {CONCLUSION_FIELDS.map((f) => <Line key={f.id} k={f.label} v={j[f.id]} />)}
          <p className="mt-2 rounded-lg bg-[#FAF7FF] px-3 py-2 text-[14px]">
            Тәжірибеге дейін мен <strong>{j.reflectionBefore || '…'}</strong> деп ойладым. Енді мен <strong>{j.reflectionNow || '…'}</strong> деп түсінемін, себебі <strong>{j.reflectionBecause || '…'}</strong>.
          </p>
        </Section>
        {Object.keys(a.selfCheck).length > 0 && (
          <Section title="Өзін-өзі бағалау" color="#0A7C70">
            <ul className="text-[14px]">{SELF_CHECK_ITEMS.map((i) => <li key={i.id}>{i.text}: <strong>{SELF_CHECK_VALUES.find((v) => v.value === a.selfCheck[i.id])?.label ?? '—'}</strong></li>)}</ul>
          </Section>
        )}
        <Section title="Мұғалімнің кері байланысы" color="#0B2545">
          {as ? (
            <>
              <table className="w-full text-[14px]"><tbody>{RUBRIC.map((r) => <tr key={r.id} className="border-b border-line"><td className="py-1 font-semibold">{r.name}</td><td className="py-1 text-ink-soft">{r.levels[as.scores[r.id]]}</td><td className="num py-1 text-right font-bold">{as.scores[r.id]}</td></tr>)}</tbody></table>
              <p className="mt-2 text-[14px] font-bold text-navy">Барлығы: {totalScore(as)} / 10 — «{rubricLevel(totalScore(as))}»</p>
              {as.comment && <Line k="Пікір" v={as.comment} />}
            </>
          ) : <p className="text-sm text-ink-mute">Мұғалім әлі бағаламаған.</p>}
          <p className="mt-2 text-xs text-ink-mute">Болжамның дұрыстығы бағаланбайды — бағаланатыны негіздеу, бақылау, салыстыру және қорытындының сапасы.</p>
        </Section>
      </article>
    </div>
  );
}
