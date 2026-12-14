import type { ExperimentDefinition } from '@/content/types';
import type { Attempt, MeasurementValue } from '@/data/types';

const filled = (s: string | undefined | null) => !!s && s.trim().length > 0;
export const MIN_REASON_LENGTH = 10;

export function isMeasurementFilled(v: MeasurementValue | undefined): boolean {
  if (Array.isArray(v)) return v.length > 0;
  return filled(v);
}

/** Missing requirements for locking the prediction (empty array = can lock). */
export function predictionMissing(def: ExperimentDefinition, a: Attempt): string[] {
  const missing: string[] = [];
  const unanswered = def.parts.filter((p) => !a.prediction.answers[p.id]);
  if (unanswered.length) missing.push(def.parts.length > 1 ? 'Әр бөлікке болжам нұсқасын таңда' : 'Болжам нұсқасын таңда');
  if ((a.prediction.reasoning ?? '').trim().length < MIN_REASON_LENGTH) missing.push('«Өйткені ...» — болжамыңның себебін жаз (кемінде бір сөйлем)');
  if (!a.prediction.confidence) missing.push('Сенімділік деңгейін белгіле');
  return missing;
}

export function observationMissing(def: ExperimentDefinition, a: Attempt): string[] {
  const o = a.observation;
  const missing: string[] = [];
  if (o.runs.length === 0) missing.push('Виртуалды тәжірибені кемінде бір рет жүргіз');
  const emptyFields = def.observationFields.filter((f) => !f.optional && !isMeasurementFilled(o.measurements[f.id]));
  if (emptyFields.length) missing.push(`Өлшеу кестесін толтыр (${emptyFields.length} бос жол)`);
  for (const f of def.observationFields) {
    if (f.kind === 'number' && filled(o.measurements[f.id] as string) && Number.isNaN(parseNumber(o.measurements[f.id] as string))) {
      missing.push(`«${f.label}» өрісіне сан жаз`);
      break;
    }
  }
  if (!filled(o.changed)) missing.push('«Не өзгертеміз?» сұрағына жауап бер');
  if (!filled(o.constant)) missing.push('«Не тұрақты қалады?» сұрағына жауап бер');
  if (!filled(o.measured)) missing.push('«Нені өлшейміз?» сұрағына жауап бер');
  if (!filled(o.noticed)) missing.push('«Не байқадым?» сұрағына жауап бер');
  return missing;
}

export function comparisonMissing(a: Attempt): string[] {
  const m: string[] = [];
  if (!a.comparison.verdict) m.push('Болжамың расталды ма — белгіле');
  if (!filled(a.comparison.difference)) m.push('Айырмашылықты (немесе сәйкестікті) түсіндір');
  return m;
}

export function justificationMissing(a: Attempt): string[] {
  const j = a.justification;
  const m: string[] = [];
  if (!filled(j.conclusion)) m.push('Қорытынды');
  if (!filled(j.data)) m.push('Бақылау деректері');
  if (!filled(j.law)) m.push('Химиялық заңдылық');
  if (!filled(j.comparisonText)) m.push('Болжаммен салыстыру');
  if (!filled(j.limitation)) m.push('Модельдің шектеуі');
  if (!filled(j.reflectionBefore) || !filled(j.reflectionNow) || !filled(j.reflectionBecause)) m.push('«Менің түсінігім өзгерді ме?» рефлексиясы');
  return m;
}

/** Accepts both "1,5" and "1.5". */
export function parseNumber(s: string | undefined | null): number {
  if (s === undefined || s === null) return NaN;
  const t = String(s).trim().replace(',', '.');
  if (t === '') return NaN;
  return Number(t);
}

export const STAGE_ORDER = ['predict', 'observe', 'compare', 'justify', 'done'] as const;
export const stageIndex = (s: Attempt['stage']) => STAGE_ORDER.indexOf(s);
