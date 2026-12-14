import { AlertCircle, Lock } from 'lucide-react';
import type { ReactNode } from 'react';
import { confidenceLabel } from '@/content/methodology';
import type { ExperimentDefinition, ObservationField } from '@/content/types';
import type { Attempt, MeasurementValue } from '@/data/types';
import { cx } from '@/components/ui';
import { tr, trValue } from '@/i18n';

export function MissingList({ items, title = tr("Келесі кезеңге өту үшін:") }: { items: string[]; title?: string }) {
  if (!items.length) return null;
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900" role="status" data-testid="missing-list">
      <p className="mb-1 flex items-center gap-1.5 font-semibold">
        <AlertCircle size={16} /> {title}
      </p>
      <ul className="ml-5 list-disc space-y-0.5">
        {items.map((m) => (
          <li key={m}>{m}</li>
        ))}
      </ul>
    </div>
  );
}

export function PanelTitle({ color, eyebrow, title, children }: { color: string; eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="mb-4">
      <p className="eyebrow" style={{ color }}>
        {eyebrow}
      </p>
      <h2 className="text-xl font-bold">{title}</h2>
      {children && <p className="mt-1 text-sm text-ink-soft">{children}</p>}
    </div>
  );
}

export function optionText(def: ExperimentDefinition, answers: Record<string, string>) {
  return def.parts.map((p) => ({
    part: p.label,
    text: p.options.find((o) => o.id === answers[p.id])?.label ?? '—',
  }));
}

/** The locked original prediction. */
/** The locked original prediction. */
export function PredictionSummary({ def, attempt, compact }: { def: ExperimentDefinition; attempt: Attempt; compact?: boolean }) {
  const p = attempt.prediction;
  return (
    <div className={cx('rounded-xl border-2 border-stage-predict/30 bg-[#F5F8FF]', compact ? 'p-3' : 'p-4')} data-testid="prediction-summary">
      <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stage-predict">
        <Lock size={13} /> {tr("Бастапқы болжамым (бекітілген)")}
      </p>
      <ul className="space-y-1">
        {optionText(def, p.answers).map((o, i) => (
          <li key={i} className="text-[15px]">
            {o.part && <span className="text-ink-soft">{o.part}: </span>}
            <strong className="text-navy">{o.text}</strong>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-ink">
        <span className="font-semibold">{tr("Өйткені:")} </span>
        {p.reasoning || '—'}
      </p>
      {p.ownWords && (
        <p className="mt-1 text-sm text-ink">
          <span className="font-semibold">{tr("Өз сөзіммен:")} </span>
          {p.ownWords}
        </p>
      )}
      <p className="mt-1 text-sm">
        <span className="font-semibold">{tr("Сенімділігім:")} </span>
        {p.confidence ? `${p.confidence} — ${confidenceLabel(p.confidence)}` : '—'}
      </p>
    </div>
  );
}

const groupFields = (fields: ObservationField[]) => {
  const groups: { name: string; fields: ObservationField[] }[] = [];
  for (const f of fields) {
    const name = f.group ?? '';
    let g = groups.find((x) => x.name === name);
    if (!g) groups.push((g = { name, fields: [] }));
    g.fields.push(f);
  }
  return groups;
};

export function ObservationTable({ def, values, onChange, readOnly }: { def: ExperimentDefinition; values: Record<string, MeasurementValue>; onChange?: (id: string, v: MeasurementValue) => void; readOnly?: boolean }) {
  return (
    <div className="space-y-3" data-testid="observation-table">
      {groupFields(def.observationFields).map((g) => (
        <fieldset key={g.name} className="rounded-xl border border-line bg-white p-3">
          {g.name && <legend className="px-1 text-sm font-bold text-navy">{g.name}</legend>}
          <div className="grid grid-cols-2 gap-2">
            {g.fields.map((f) => {
              const v = values[f.id];
              const id = `obs-${f.id}`;
              if (f.kind === 'multi') {
                const arr = Array.isArray(v) ? v : [];
                return (
                  <div key={f.id} className="col-span-2">
                    <p className="mb-1 text-xs font-semibold text-ink-soft">{f.label}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {f.options!.map((o) => {
                        const on = arr.includes(o);
                        return (
                          <button
                            key={o}
                            type="button"
                            disabled={readOnly}
                            aria-pressed={on}
                            onClick={() => onChange?.(f.id, on ? arr.filter((x) => x !== o) : [...arr, o])}
                            className={cx('rounded-full border px-2.5 py-1 text-xs font-medium', on ? 'border-teal bg-teal-50 text-teal-700' : 'border-line text-ink-soft hover:border-navy-200')}
                          >
                            {trValue(o)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              }
              return (
                <div key={f.id} className={f.kind === 'text' ? 'col-span-2' : ''}>
                  <label htmlFor={id} className="mb-0.5 block text-xs font-semibold text-ink-soft">
                    {f.label}
                    {f.unit && <span className="font-normal text-ink-mute">, {f.unit}</span>}
                    {f.optional && <span className="font-normal text-ink-mute"> {tr("(қосымша)")}</span>}
                  </label>
                  {readOnly ? (
                    <p id={id} className="num min-h-[34px] rounded-md bg-slate-50 px-2 py-1.5 text-sm">
                      {(Array.isArray(v) ? v.map((x) => trValue(x)).join(', ') : v) || '—'}
                    </p>
                  ) : f.kind === 'text' ? (
                    <textarea id={id} rows={2} className="input text-sm" value={(v as string) ?? ''} onChange={(e) => onChange?.(f.id, e.target.value)} />
                  ) : (
                    <input id={id} inputMode="decimal" className="input num py-1.5 text-sm" value={(v as string) ?? ''} onChange={(e) => onChange?.(f.id, e.target.value)} />
                  )}
                </div>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
