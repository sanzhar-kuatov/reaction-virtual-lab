import { Lock, Play } from 'lucide-react';
import { useState } from 'react';
import { CONFIDENCE, RESEARCHER_RULES, stageById } from '@/content/methodology';
import type { ExperimentDefinition } from '@/content/types';
import type { Attempt } from '@/data/types';
import { Button, cx, TextArea, useConfirm } from '@/components/ui';
import { predictionMissing } from '@/lib/workflow';
import { MissingList, PanelTitle, PredictionSummary } from './shared';
import { tr } from '@/i18n';

export function PredictPanel({ def, attempt, update, onLocked }: { def: ExperimentDefinition; attempt: Attempt; update: (fn: (a: Attempt) => Attempt, immediate?: boolean) => Promise<void>; onLocked: () => void }) {
  const s = stageById('predict');
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const locked = !!attempt.prediction.lockedAt;
  const missing = predictionMissing(def, attempt);
  const p = attempt.prediction;

  if (locked) {
    return (
      <div>
        <PanelTitle color={s.color} eyebrow={tr("1-кезең · Болжа")} title={tr("Болжам бекітілді")} />
        <PredictionSummary def={def} attempt={attempt} />
        <p className="mt-3 text-sm text-ink-soft">{tr("Бекітілген болжам осы зерттеу барысында өзгертілмейді. Ол «Салыстыр» кезеңінде нәтижемен қатар көрсетіледі.")}</p>
      </div>
    );
  }

  const setPred = (patch: Partial<Attempt['prediction']>) => update((a) => ({ ...a, prediction: { ...a.prediction, ...patch } }));

  const lock = async () => {
    if (missing.length) return;
    const ok = await confirm({
      title: tr("Болжамды бекітесің бе?"),
      text: tr("Бекітілген болжамды бұл зерттеуде өзгертуге болмайды. Сосын виртуалды тәжірибе іске қосылады. Есіңде болсын: қате болжам — табыс!"),
      confirmLabel: tr("Бекіту және бастау"),
    });
    if (!ok) return;
    setBusy(true);
    await update((a) => ({ ...a, stage: 'observe', prediction: { ...a.prediction, reasoning: a.prediction.reasoning.trim(), lockedAt: new Date().toISOString() } }), true);
    setBusy(false);
    onLocked();
  };

  return (
    <div className="space-y-5">
      <PanelTitle color={s.color} eyebrow={tr("1-кезең · Болжа")} title={tr("Менің болжамым")}>
        {tr("Модельді іске қоспас бұрын нәтижені болжа. Болжамның дұрыстығы бағаланбайды — оның негізділігі бағаланады.")}
      </PanelTitle>

      {def.parts.map((part) => (
        <fieldset key={part.id}>
          <legend className="label">{part.label ?? tr("Болжам нұсқасын таңда")}</legend>
          <div role="radiogroup" aria-label={part.label ?? tr("Болжам нұсқалары")} className="grid gap-1.5">
            {part.options.map((o) => {
              const on = p.answers[part.id] === o.id;
              return (
                <label
                  key={o.id}
                  className={cx(
                    'flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-[15px] transition-colors',
                    on ? 'border-stage-predict bg-[#EFF4FF] font-semibold text-navy' : 'border-line bg-white hover:border-navy-200',
                  )}
                >
                  <input
                    type="radio"
                    className="h-4 w-4 accent-[#2563EB]"
                    name={`part-${part.id}`}
                    checked={on}
                    onChange={() => setPred({ answers: { ...p.answers, [part.id]: o.id } })}
                  />
                  {o.label}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}

      <TextArea
        label={tr("Өйткені ...")}
        hint={tr("«Менің болжамым ..., өйткені ...» — себебін білімге немесе тұрмыстағы тәжірибеңе сүйеніп жаз.")}
        placeholder={tr("Менің болжамым ..., өйткені ...")}
        value={p.reasoning}
        onChange={(e) => setPred({ reasoning: e.target.value })}
        maxLength={1500}
        data-testid="reasoning"
      />

      {def.level !== 'A' && (
        <TextArea
          label={tr("Болжамым өз сөзіммен (міндетті емес)")}
          rows={2}
          value={p.ownWords}
          onChange={(e) => setPred({ ownWords: e.target.value })}
          maxLength={1000}
        />
      )}

      <fieldset>
        <legend className="label">{tr("Сенімділігім")}</legend>
        <div role="radiogroup" aria-label={tr("Сенімділік деңгейі")} className="grid grid-cols-3 gap-2">
          {CONFIDENCE.map((c) => {
            const on = p.confidence === c.value;
            return (
              <button
                key={c.value}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setPred({ confidence: c.value })}
                className={cx(
                  'flex flex-col items-center rounded-xl border-2 px-2 py-3 text-center transition-all',
                  on ? 'border-stage-predict bg-stage-predict text-white shadow-card' : 'border-line bg-white text-navy hover:border-navy-200',
                )}
                data-testid={`confidence-${c.value}`}
              >
                <span className="text-2xl font-extrabold">{c.value}</span>
                <span className={cx('text-xs font-semibold', on ? 'text-white/90' : 'text-ink-soft')}>{c.label}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <MissingList items={missing} title={tr("Тәжірибені бастау үшін:")} />

      <Button
        size="lg"
        className="w-full"
        style={{ background: missing.length ? undefined : s.color }}
        disabled={missing.length > 0 || busy}
        onClick={lock}
        icon={missing.length ? <Lock size={18} /> : <Play size={18} />}
        data-testid="lock-prediction"
      >
        {tr("Болжамды бекіту және тәжірибені бастау")}
      </Button>

      <details className="rounded-xl bg-canvas p-3 text-sm">
        <summary className="cursor-pointer font-semibold text-navy">{tr("Зерттеушінің үш ережесі")}</summary>
        <ol className="mt-2 space-y-1.5">
          {RESEARCHER_RULES.map((r, i) => (
            <li key={r.title}>
              <strong>
                {i + 1}. {r.title}:
              </strong>{' '}
              {r.text}
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
