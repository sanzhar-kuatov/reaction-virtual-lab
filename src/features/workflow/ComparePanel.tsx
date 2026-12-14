import { ArrowRight } from 'lucide-react';
import { stageById, VERDICTS } from '@/content/methodology';
import type { ExperimentDefinition } from '@/content/types';
import type { Attempt } from '@/data/types';
import { Button, cx, TextArea } from '@/components/ui';
import { comparisonMissing } from '@/lib/workflow';
import { MissingList, ObservationTable, PanelTitle, PredictionSummary } from './shared';

export function ComparePanel({ def, attempt, update, onNext, readOnly }: { def: ExperimentDefinition; attempt: Attempt; update: (fn: (a: Attempt) => Attempt, immediate?: boolean) => Promise<void>; onNext: () => void; readOnly?: boolean }) {
  const s = stageById('compare');
  const c = attempt.comparison;
  const missing = comparisonMissing(attempt);
  const set = (patch: Partial<Attempt['comparison']>) => update((a) => ({ ...a, comparison: { ...a.comparison, ...patch } }));
  return (
    <div className="space-y-5">
      <PanelTitle color={s.color} eyebrow="3-кезең · Салыстыр" title="Болжам мен нәтиже">
        Бастапқы болжамыңды өз бақылау деректеріңмен адал салыстыр. Қай бөлігі расталды, қай бөлігі расталмады?
      </PanelTitle>
      <div className="grid gap-3">
        <PredictionSummary def={def} attempt={attempt} compact />
        <div className="rounded-xl border-2 border-stage-observe/30 bg-[#FFFBF2] p-3">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-stage-observe">Менің бақылау деректерім</p>
          <ObservationTable def={def} values={attempt.observation.measurements} readOnly />
          {attempt.observation.noticed && (
            <p className="mt-2 text-sm">
              <span className="font-semibold">Не байқадым: </span>
              {attempt.observation.noticed}
            </p>
          )}
        </div>
      </div>
      <fieldset>
        <legend className="label">Менің болжамым:</legend>
        <div role="radiogroup" aria-label="Болжамның расталуы" className="grid gap-1.5">
          {VERDICTS.map((v) => (
            <label
              key={v.value}
              className={cx(
                'flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-[15px]',
                c.verdict === v.value ? 'border-stage-compare bg-[#ECF8F0] font-semibold text-navy' : 'border-line bg-white hover:border-navy-200',
                readOnly && 'cursor-default',
              )}
            >
              <input type="radio" className="h-4 w-4 accent-[#15803D]" name="verdict" checked={c.verdict === v.value} disabled={readOnly} onChange={() => set({ verdict: v.value })} />
              {v.label}
            </label>
          ))}
        </div>
      </fieldset>
      <TextArea
        label="Айырмашылығы"
        hint="Болжамыңның қай бөлігі расталды, қайсысы расталмады? Нақты дерекке сілтеме жаса."
        placeholder="Мен ... деп болжадым, бірақ модель ... көрсетті."
        value={c.difference}
        onChange={(e) => set({ difference: e.target.value })}
        disabled={readOnly}
        data-testid="difference"
      />
      {!readOnly && (
        <>
          <p className="rounded-lg bg-[#ECF8F0] px-3 py-2 text-sm text-green-900">Қате болжам — табыс: болжам расталмаса, сен жаңа нәрсе білдің. Тек оның себебін түсіндір.</p>
          <MissingList items={missing} title="«Негізде» кезеңіне өту үшін:" />
          <Button
            size="lg"
            className="w-full"
            style={{ background: missing.length ? undefined : stageById('justify').color }}
            disabled={missing.length > 0}
            onClick={async () => {
              await update((a) => ({ ...a, stage: a.stage === 'compare' ? 'justify' : a.stage }), true);
              onNext();
            }}
            icon={<ArrowRight size={18} />}
            data-testid="to-justify"
          >
            Негіздеуге өту
          </Button>
        </>
      )}
    </div>
  );
}
