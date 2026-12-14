import { Lightbulb, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { experimentById } from '@/content/experiments';
import { RUBRIC, RUBRIC_MAX, rubricLevel, type RubricCriterion, CONCLUSION_FIELDS, verdictLabel } from '@/content/methodology';
import { Button, Card, cx, EmptyState, Segmented, useToast } from '@/components/ui';
import { store } from '@/data/store';
import type { Score, TeacherAssessment } from '@/data/types';
import { suggestScores, totalScore } from '@/lib/assessment';
import { ObservationTable, PredictionSummary } from '../workflow/shared';
import { DemoToggle } from './OverviewTab';
import type { TeacherData } from './types';
import { tr } from '@/i18n';

export function AssessTab({ students, attempts, assessments, demo, setDemo }: TeacherData) {
  const toast = useToast();
  const [filter, setFilter] = useState<'todo' | 'all'>('todo');
  const [sel, setSel] = useState<string | null>(null);
  const sMap = new Map(students.map((s) => [s.id, s]));
  const queue = attempts
    .filter((a) => a.stage === 'done' && (demo || !a.isDemo))
    .filter((a) => filter === 'all' || !assessments.some((x) => x.attemptId === a.id))
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
  const a = attempts.find((x) => x.id === sel);
  const existing = assessments.find((x) => x.attemptId === sel);
  const [scores, setScores] = useState<Partial<Record<RubricCriterion, Score>>>({});
  const [comment, setComment] = useState('');
  useEffect(() => {
    setScores(existing?.scores ?? {});
    setComment(existing?.comment ?? '');
  }, [sel]); // eslint-disable-line react-hooks/exhaustive-deps
  const sugg = a ? suggestScores(a) : null;
  const complete = RUBRIC.every((r) => scores[r.id] !== undefined);
  const total = RUBRIC.reduce((s, r) => s + (scores[r.id] ?? 0), 0);

  const save = async () => {
    if (!a || !complete) return;
    const rec: TeacherAssessment = { attemptId: a.id, scores: scores as TeacherAssessment['scores'], comment: comment.trim(), assessedAt: new Date().toISOString(), isDemo: a.isDemo };
    await store.saveAssessment(rec);
    toast(tr("Бағаланды: {0}/10", totalScore(rec)));
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
      <div className="space-y-3">
        <Segmented label={tr("Бағалау тізімі")} value={filter} onChange={setFilter} options={[{ value: 'todo', label: tr("Бағаланбаған") }, { value: 'all', label: tr("Барлық аяқталған") }]} />
        <DemoToggle value={demo} onChange={setDemo} />
        {queue.length === 0 ? (
          <EmptyState title={tr("Бағалайтын жұмыс жоқ")} text={tr("Аяқталған зерттеулер осында пайда болады.")} />
        ) : (
          <ul className="max-h-[70vh] space-y-1.5 overflow-auto pr-1">
            {queue.map((x) => {
              const as = assessments.find((y) => y.attemptId === x.id);
              return (
                <li key={x.id}>
                  <button onClick={() => setSel(x.id)} className={cx('w-full rounded-lg border px-3 py-2 text-left text-sm', sel === x.id ? 'border-teal bg-teal-50' : 'border-line bg-white hover:border-navy-200')}>
                    <span className="font-semibold text-navy">{sMap.get(x.studentId)?.name}</span>
                    <span className="block text-xs text-ink-mute">№{experimentById(x.experimentId)!.number} · {x.attemptNo}{tr("-зерттеу")} {as ? `· ${totalScore(as)}/10` : tr("· бағаланбаған")}{x.isDemo ? tr(" · демо") : ''}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {!a ? (
        <EmptyState title={tr("Жұмысты таңдаңыз")} text={tr("Сол жақтағы тізімнен аяқталған зерттеуді таңдап, рубрика бойынша бағалаңыз.")} />
      ) : (
        <div className="space-y-4">
          <Card className="space-y-3 p-5">
            <h2 className="text-lg font-bold">{sMap.get(a.studentId)?.name} — №{experimentById(a.experimentId)!.number}. {experimentById(a.experimentId)!.title}</h2>
            <PredictionSummary def={experimentById(a.experimentId)!} attempt={a} compact />
            <div className="grid gap-2 text-sm sm:grid-cols-3">
              <p><strong>{tr("Не өзгертеміз:")}</strong> {a.observation.changed}</p>
              <p><strong>{tr("Тұрақты:")}</strong> {a.observation.constant}</p>
              <p><strong>{tr("Өлшейміз:")}</strong> {a.observation.measured}</p>
            </div>
            <ObservationTable def={experimentById(a.experimentId)!} values={a.observation.measurements} readOnly />
            <p className="text-sm"><strong>{tr("Не байқадым:")}</strong> {a.observation.noticed}</p>
            <p className="text-sm"><strong>{verdictLabel(a.comparison.verdict ?? undefined)}.</strong> {a.comparison.difference}</p>
            {CONCLUSION_FIELDS.map((f) => <p key={f.id} className="text-sm"><strong>{f.label}:</strong> {a.justification[f.id]}</p>)}
            <p className="text-sm italic">{tr("Тәжірибеге дейін мен")} {a.justification.reflectionBefore} {tr("деп ойладым. Енді мен")} {a.justification.reflectionNow} {tr("деп түсінемін, себебі")} {a.justification.reflectionBecause}.</p>
          </Card>
          <Card className="p-5">
            <h3 className="text-lg font-bold">{tr("Қорытындыға кері байланыс рубрикасы")}</h3>
            <p className="mb-3 text-sm font-semibold text-red-700">{tr("Болжамның дұрыстығы бағаланбайды!")}</p>
            <div className="space-y-3">
              {RUBRIC.map((r) => (
                <fieldset key={r.id} className="rounded-lg border border-line p-3">
                  <legend className="px-1 text-sm font-bold text-navy">{r.name} <span className="font-normal text-ink-mute">— {r.aspect}</span></legend>
                  <div className="grid gap-1.5 sm:grid-cols-3">
                    {[2, 1, 0].map((v) => (
                      <label key={v} className={cx('flex cursor-pointer gap-2 rounded-md border px-2 py-1.5 text-xs', scores[r.id] === v ? 'border-teal bg-teal-50' : 'border-line')}>
                        <input type="radio" name={`r-${r.id}`} className="mt-0.5 accent-[#0E9F8E]" checked={scores[r.id] === v} onChange={() => setScores((s) => ({ ...s, [r.id]: v as Score }))} />
                        <span><strong>{v} {tr("балл.")}</strong> {r.levels[v]}</span>
                      </label>
                    ))}
                  </div>
                  {sugg && <p className="mt-1.5 flex items-center gap-1 text-xs text-ink-mute"><Lightbulb size={13} /> {tr("Ұсыныс:")} {sugg[r.id].score} {tr("балл —")} {sugg[r.id].why}</p>}
                </fieldset>
              ))}
            </div>
            <label className="label mt-3" htmlFor="t-comment">{tr("Мұғалімнің пікірі")}</label>
            <textarea id="t-comment" className="input" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={2000} />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button onClick={save} disabled={!complete} icon={<Save size={18} />}>{tr("Бағаны сақтау")}</Button>
              <span className="num font-bold text-navy">{total} / {RUBRIC_MAX} — {complete ? `«${rubricLevel(total)}»` : tr("барлық критерийді белгілеңіз")}</span>
            </div>
            <p className="mt-2 text-xs text-ink-mute">{tr("Ұсыныстар тек толықтығын тексереді; ғылыми мазмұнын мұғалім бағалайды. 9–10 — «Зерттеуші», 6–8 — «Бақылаушы», 0–5 — «Жаңа бастаған зерттеуші».")}</p>
          </Card>
        </div>
      )}
    </div>
  );
}
