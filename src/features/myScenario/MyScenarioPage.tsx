import { FilePlus2, Send, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '@/app/AppContext';
import { Button, Card, Chip, EmptyState, PageHeader, TextArea, TextInput, useConfirm, useToast } from '@/components/ui';
import { makeScenario } from '@/data/factories';
import { store, useLive } from '@/data/store';
import type { CustomScenario } from '@/data/types';
import { tr } from '@/i18n';

type Key = keyof Pick<CustomScenario, 'title' | 'question' | 'options' | 'misconceptionOption' | 'hypothesis' | 'reasoning' | 'changed' | 'constant' | 'measured' | 'observationPlan' | 'expectedResult' | 'conclusion' | 'modelLimit' | 'environment'>;

const FIELDS: { k: Key; label: string; hint?: string; rows?: number; required?: boolean }[] = [
  { k: 'title', label: tr("1. Тақырып"), rows: 1, required: true },
  { k: 'question', label: tr("2. Болжамға сұрақ (зерттеу сұрағы)"), required: true },
  { k: 'options', label: tr("3. Болжам нұсқалары"), hint: tr("Әр нұсқаны жаңа жолдан жаз."), required: true },
  { k: 'misconceptionOption', label: tr("Қай нұсқа — жиі кездесетін қате түсінік?"), rows: 1 },
  { k: 'hypothesis', label: tr("Менің болжамым (гипотеза)") },
  { k: 'reasoning', label: tr("Болжамның себебі: «өйткені ...»") },
  { k: 'changed', label: tr("4. Не өзгертеміз? (тәуелсіз айнымалы)"), rows: 2, required: true },
  { k: 'constant', label: tr("Не тұрақты қалады? (бақыланатын айнымалылар)"), rows: 2, required: true },
  { k: 'measured', label: tr("Нені өлшейміз? (өлшенетін шама)"), rows: 2, required: true },
  { k: 'observationPlan', label: tr("Бақылау жоспары"), hint: tr("Не байқаймыз, қашан өлшейміз, кестеге не жазамыз?") },
  { k: 'expectedResult', label: tr("5. Күтілетін нәтиже және түсіндірмесі (жасырын, мұғалімге)"), required: true },
  { k: 'conclusion', label: tr("Күтілетін ғылыми қорытынды") },
  { k: 'modelLimit', label: tr("6. Модельдің шегі"), required: true },
  { k: 'environment', label: tr("7. Қай виртуалды ортада орындауға болады?"), rows: 1 },
];

function Editor({ sc, readOnlyComment }: { sc: CustomScenario; readOnlyComment?: boolean }) {
  const toast = useToast();
  const [d, setD] = useState(sc);
  useEffect(() => { setD(sc); }, [sc.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (d === sc) return;
    const t = setTimeout(() => store.saveScenario(d), 500);
    return () => clearTimeout(t);
  }, [d]); // eslint-disable-line react-hooks/exhaustive-deps
  const missing = FIELDS.filter((f) => f.required && !d[f.k].trim());
  const locked = d.status === 'submitted';
  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">{d.title || tr("Атаусыз сценарий")}</h2>
        <Chip color={locked ? '#15803D' : '#B45309'}>{locked ? tr("Мұғалімге жіберілді") : tr("Жоба")}</Chip>
      </div>
      <p className="rounded-lg bg-canvas px-3 py-2 text-xs text-ink-soft">{tr("Бұл — зерттеуді жоспарлау парағы. Қолданба нақты химиялық реакцияның рецептін құрастырмайды: қауіпті заттар мен мөлшерлерді жазба, сценарийді мұғалім тексереді.")}</p>
      <div className="grid gap-3">
        {FIELDS.map((f) =>
          f.rows === 1 ? (
            <TextInput key={f.k} label={f.label + (f.required ? ' *' : '')} hint={f.hint} value={d[f.k]} disabled={locked} maxLength={300} onChange={(e) => setD({ ...d, [f.k]: e.target.value })} />
          ) : (
            <TextArea key={f.k} label={f.label + (f.required ? ' *' : '')} hint={f.hint} rows={f.rows ?? 3} value={d[f.k]} disabled={locked} maxLength={2000} onChange={(e) => setD({ ...d, [f.k]: e.target.value })} />
          ),
        )}
      </div>
      {d.teacherComment && readOnlyComment && <p className="rounded-lg bg-purple-50 px-3 py-2 text-sm"><strong>{tr("Мұғалімнің пікірі:")}</strong> {d.teacherComment}</p>}
      <div className="flex flex-wrap items-center gap-2">
        {!locked ? (
          <Button variant="teal" disabled={missing.length > 0} icon={<Send size={17} />} onClick={async () => { const n = { ...d, status: 'submitted' as const }; setD(n); await store.saveScenario(n); toast(tr("Сценарий мұғалімге жіберілді")); }}>{tr("Мұғалімге жіберу")}</Button>
        ) : (
          <Button variant="secondary" onClick={async () => { const n = { ...d, status: 'draft' as const }; setD(n); await store.saveScenario(n); }}>{tr("Өңдеуге қайтару")}</Button>
        )}
        {missing.length > 0 && !locked && <span className="text-xs text-amber-800">{tr("Толтырылмаған міндетті өрістер:")} {missing.length}</span>}
      </div>
    </Card>
  );
}

function TeacherReview() {
  const all = useLive(async () => ({ sc: await store.listScenarios(), st: await store.listStudents() }), []);
  const [comment, setComment] = useState<Record<string, string>>({});
  const toast = useToast();
  if (!all) return null;
  const subs = all.sc.filter((s) => s.status === 'submitted');
  return (
    <section className="mt-10">
      <h2 className="mb-3 text-xl font-bold">{tr("Оқушылар жіберген сценарийлер (мұғалім)")}</h2>
      {subs.length === 0 ? <EmptyState title={tr("Жіберілген сценарий жоқ")} /> : subs.map((s) => (
        <Card key={s.id} className="mb-3 p-4 text-sm">
          <p className="font-bold text-navy">{s.title} <span className="font-normal text-ink-mute">— {all.st.find((x) => x.id === s.studentId)?.name}</span></p>
          {FIELDS.filter((f) => s[f.k]).map((f) => <p key={f.k} className="mt-1"><strong>{f.label}:</strong> {s[f.k]}</p>)}
          <div className="mt-2 flex gap-2">
            <input className="input" placeholder={tr("Пікір жазу")} value={comment[s.id] ?? s.teacherComment} onChange={(e) => setComment({ ...comment, [s.id]: e.target.value })} aria-label={tr("Мұғалімнің пікірі")} />
            <Button size="md" onClick={async () => { await store.saveScenario({ ...s, teacherComment: comment[s.id] ?? s.teacherComment }); toast(tr("Пікір сақталды")); }}>{tr("Сақтау")}</Button>
          </div>
        </Card>
      ))}
    </section>
  );
}

export function MyScenarioPage() {
  const { activeStudent, openProfileDialog, teacherMode } = useApp();
  const confirm = useConfirm();
  const list = useLive(() => (activeStudent ? store.listScenarios(activeStudent.id) : Promise.resolve([])), [activeStudent?.id]) ?? [];
  const [sel, setSel] = useState<string | null>(null);
  const current = list.find((s) => s.id === sel) ?? list[0];
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
      <PageHeader eyebrow={tr("5-модуль")} title={tr("Менің сценарийім")} text={tr("Сыныптастарыңа арналған тәжірибе сценарийін құрастыр: сұрақ, болжам нұсқалары, айнымалылар, күтілетін нәтиже және модельдің шегі.")} />
      {!activeStudent ? (
        <EmptyState title={tr("Профиль таңдалмаған")} text={tr("Сценарий сенің профиліңе сақталады.")} action={<Button variant="teal" onClick={() => openProfileDialog()}>{tr("Профиль таңдау")}</Button>} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
          <div className="space-y-2">
            <Button variant="teal" className="w-full" icon={<FilePlus2 size={18} />} onClick={async () => { const s = makeScenario(activeStudent.id); await store.saveScenario(s); setSel(s.id); }}>{tr("Жаңа сценарий")}</Button>
            {list.map((s) => (
              <div key={s.id} className={`flex items-center gap-1 rounded-lg border bg-white ${current?.id === s.id ? 'border-teal' : 'border-line'}`}>
                <button className="flex-1 px-3 py-2 text-left text-sm" onClick={() => setSel(s.id)}>
                  <span className="font-semibold text-navy">{s.title || tr("Атаусыз сценарий")}</span>
                  <span className="block text-xs text-ink-mute">{s.status === 'submitted' ? tr("жіберілді") : tr("жоба")}</span>
                </button>
                <button className="p-2 text-ink-mute hover:text-red-700" aria-label={tr("Сценарийді жою")} onClick={async () => { if (await confirm({ title: tr("Сценарийді жою"), text: tr("«{0}» біржола жойылады.", s.title || tr("Атаусыз сценарий")), confirmLabel: tr("Жою"), danger: true })) await store.deleteScenario(s.id); }}><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
          {current ? <Editor sc={current} readOnlyComment /> : <EmptyState title={tr("Сценарий жоқ")} text={tr("«Жаңа сценарий» батырмасын басып, алғашқы зерттеуіңді жоспарла.")} />}
        </div>
      )}
      {teacherMode && <TeacherReview />}
    </div>
  );
}
