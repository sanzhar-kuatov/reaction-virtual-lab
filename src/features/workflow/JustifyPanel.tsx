import { CheckCircle2, ClipboardPaste } from 'lucide-react';
import { CONCLUSION_FIELDS, stageById } from '@/content/methodology';
import type { Attempt } from '@/data/types';
import { Button, useConfirm } from '@/components/ui';
import { justificationMissing } from '@/lib/workflow';
import { MissingList, PanelTitle } from './shared';
import { tr } from '@/i18n';

export function JustifyPanel({ attempt, update, onDone, readOnly }: { attempt: Attempt; update: (fn: (a: Attempt) => Attempt, immediate?: boolean) => Promise<void>; onDone: () => void; readOnly?: boolean }) {
  const s = stageById('justify');
  const j = attempt.justification;
  const confirm = useConfirm();
  const missing = justificationMissing(attempt);
  const set = (patch: Partial<Attempt['justification']>) => update((a) => ({ ...a, justification: { ...a.justification, ...patch } }));

  const finish = async () => {
    const ok = await confirm({
      title: tr("Зерттеуді аяқтайсың ба?"),
      text: tr("Аяқтағаннан кейін жауаптарың есепке сақталады және ғылыми түсіндірме ашылады. Кейін жаңа зерттеуді қайта бастауға болады — бұл нәтиже өзгермейді."),
      confirmLabel: tr("Аяқтау"),
    });
    if (!ok) return;
    await update((a) => ({ ...a, stage: 'done', completedAt: new Date().toISOString() }), true);
    onDone();
  };

  return (
    <div className="space-y-5">
      <PanelTitle color={s.color} eyebrow={tr("4-кезең · Негізде")} title={tr("Ғылыми қорытынды")}>
        {tr("Заңдылық + менің дерегім + модельдің шектеуі. Сөйлем үлгілерін қолдануға болады.")}
      </PanelTitle>
      {CONCLUSION_FIELDS.map((f) => (
        <div key={f.id}>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor={`j-${f.id}`} className="text-sm font-semibold text-navy">
              {f.label}
            </label>
            {!readOnly && !j[f.id] && (
              <button type="button" className="inline-flex items-center gap-1 text-xs font-semibold text-stage-justify hover:underline" onClick={() => set({ [f.id]: f.starter } as Partial<Attempt['justification']>)}>
                <ClipboardPaste size={13} /> {tr("Үлгіні қою")}
              </button>
            )}
          </div>
          <textarea
            id={`j-${f.id}`}
            rows={f.id === 'conclusion' || f.id === 'law' ? 3 : 2}
            className="input"
            placeholder={f.starter}
            value={j[f.id]}
            disabled={readOnly}
            maxLength={2000}
            onChange={(e) => set({ [f.id]: e.target.value } as Partial<Attempt['justification']>)}
          />
        </div>
      ))}
      <fieldset className="rounded-xl border border-[#DDD0FB] bg-[#FAF7FF] p-4">
        <legend className="px-1 text-sm font-bold text-stage-justify">{tr("Менің түсінігім өзгерді ме?")}</legend>
        <div className="space-y-2 text-[15px] leading-relaxed">
          <label className="block">
            {tr("Тәжірибеге дейін мен")}
            <input className="input my-1" value={j.reflectionBefore} disabled={readOnly} onChange={(e) => set({ reflectionBefore: e.target.value })} aria-label={tr("Тәжірибеге дейін мен ... деп ойладым")} />
            {tr("деп ойладым.")}
          </label>
          <label className="block">
            {tr("Енді мен")}
            <input className="input my-1" value={j.reflectionNow} disabled={readOnly} onChange={(e) => set({ reflectionNow: e.target.value })} aria-label={tr("Енді мен ... деп түсінемін")} />
            {tr("деп түсінемін,")}
          </label>
          <label className="block">
            {tr("себебі")}
            <input className="input my-1" value={j.reflectionBecause} disabled={readOnly} onChange={(e) => set({ reflectionBecause: e.target.value })} aria-label={tr("себебі ...")} />
          </label>
        </div>
      </fieldset>
      {!readOnly && (
        <>
          <MissingList items={missing} title={tr("Зерттеуді аяқтау үшін толтыр:")} />
          <Button size="lg" className="w-full" style={{ background: missing.length ? undefined : s.color }} disabled={missing.length > 0} onClick={finish} icon={<CheckCircle2 size={18} />} data-testid="finish">
            {tr("Зерттеуді аяқтау")}
          </Button>
        </>
      )}
    </div>
  );
}
