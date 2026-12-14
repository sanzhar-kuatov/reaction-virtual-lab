import { ArrowRight, Users } from 'lucide-react';
import { ROLES, stageById } from '@/content/methodology';
import type { ExperimentDefinition } from '@/content/types';
import type { Attempt, MeasurementValue } from '@/data/types';
import { Button, TextArea } from '@/components/ui';
import { observationMissing } from '@/lib/workflow';
import { MissingList, ObservationTable, PanelTitle } from './shared';
import { tr } from '@/i18n';

export function ObservePanel({ def, attempt, update, onNext, readOnly }: { def: ExperimentDefinition; attempt: Attempt; update: (fn: (a: Attempt) => Attempt, immediate?: boolean) => Promise<void>; onNext: () => void; readOnly?: boolean }) {
  const s = stageById('observe');
  const o = attempt.observation;
  const missing = observationMissing(def, attempt);
  const setObs = (patch: Partial<Attempt['observation']>) => update((a) => ({ ...a, observation: { ...a.observation, ...patch } }));
  const setMeasure = (id: string, v: MeasurementValue) => update((a) => ({ ...a, observation: { ...a.observation, measurements: { ...a.observation.measurements, [id]: v } } }));

  return (
    <div className="space-y-5">
      <PanelTitle color={s.color} eyebrow={tr("2-кезең · Бақыла")} title={tr("Бақылау парағы")}>
        {tr("Модельде айнымалыны өзгертіп, тәжірибені жүргіз. Көрсеткіштерді кестеге жаз.")}
      </PanelTitle>

      <div className="grid gap-3">
        <TextArea label={tr("Не өзгертеміз?")} rows={2} value={o.changed} onChange={(e) => setObs({ changed: e.target.value })} disabled={readOnly} />
        <TextArea label={tr("Не тұрақты қалады?")} rows={2} value={o.constant} onChange={(e) => setObs({ constant: e.target.value })} disabled={readOnly} />
        <TextArea label={tr("Нені өлшейміз?")} rows={2} value={o.measured} onChange={(e) => setObs({ measured: e.target.value })} disabled={readOnly} />
      </div>

      <div>
        <h3 className="mb-1 text-base font-bold">{tr("Өлшеу кестесі")}</h3>
        <p className="hint mb-2">{def.observationText}</p>
        <ObservationTable def={def} values={o.measurements} onChange={setMeasure} readOnly={readOnly} />
      </div>

      <TextArea
        label={tr("Не байқадым?")}
        hint={tr("Түс, газ, тұнба, температура, масса, уақыт — нені көрдің, нені өлшедің?")}
        value={o.noticed}
        onChange={(e) => setObs({ noticed: e.target.value })}
        disabled={readOnly}
        data-testid="noticed"
      />

      <details className="rounded-xl border border-line bg-white p-3">
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-navy">
          <Users size={16} /> {tr("Топпен жұмыс: рөлдер (міндетті емес)")}
        </summary>
        <div className="mt-3 grid gap-2">
          {ROLES.map((r) => (
            <label key={r.id} className="block text-sm">
              <span className="font-semibold">{r.label}</span> <span className="text-xs text-ink-mute">— {r.duty}</span>
              <input
                className="input mt-1 py-1.5 text-sm"
                value={o.roles[r.id] ?? ''}
                disabled={readOnly}
                onChange={(e) => setObs({ roles: { ...o.roles, [r.id]: e.target.value } })}
                placeholder={tr("Оқушының аты")}
              />
            </label>
          ))}
        </div>
      </details>

      {!readOnly && (
        <>
          <MissingList items={missing} title={tr("«Салыстыр» кезеңіне өту үшін:")} />
          <Button
            size="lg"
            className="w-full"
            style={{ background: missing.length ? undefined : stageById('compare').color }}
            disabled={missing.length > 0}
            onClick={async () => {
              await update((a) => ({ ...a, stage: a.stage === 'observe' ? 'compare' : a.stage }), true);
              onNext();
            }}
            icon={<ArrowRight size={18} />}
            data-testid="to-compare"
          >
            {tr("Салыстыруға өту")}
          </Button>
        </>
      )}
    </div>
  );
}
