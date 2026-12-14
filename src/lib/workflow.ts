import type { ExperimentDefinition } from '@/content/types';
import type { Attempt, MeasurementValue } from '@/data/types';
import { tr } from '@/i18n';

const filled = (s: string | undefined | null) => !!s && s.trim().length > 0;
export const MIN_REASON_LENGTH = 10;

export function isMeasurementFilled(v: MeasurementValue | undefined): boolean {
  if (Array.isArray(v)) return v.length > 0;
  return filled(v);
}

/** Missing requirements for locking the prediction (empty array = can lock). */
/** Missing requirements for locking the prediction (empty array = can lock). */
export function predictionMissing(def: ExperimentDefinition, a: Attempt): string[] {
  const missing: string[] = [];
  const unanswered = def.parts.filter((p) => !a.prediction.answers[p.id]);
  if (unanswered.length) missing.push(def.parts.length > 1 ? tr("Әр бөлікке болжам нұсқасын таңда") : tr("Болжам нұсқасын таңда"));
  if ((a.prediction.reasoning ?? '').trim().length < MIN_REASON_LENGTH) missing.push(tr("«Өйткені ...» — болжамыңның себебін жаз (кемінде бір сөйлем)"));
  if (!a.prediction.confidence) missing.push(tr("Сенімділік деңгейін белгіле"));
  return missing;
}

export function observationMissing(def: ExperimentDefinition, a: Attempt): string[] {
  const o = a.observation;
  const missing: string[] = [];
  if (o.runs.length === 0) missing.push(tr("Виртуалды тәжірибені кемінде бір рет жүргіз"));
  const emptyFields = def.observationFields.filter((f) => !f.optional && !isMeasurementFilled(o.measurements[f.id]));
  if (emptyFields.length) missing.push(tr("Өлшеу кестесін толтыр ({0} бос жол)", emptyFields.length));
  for (const f of def.observationFields) {
    if (f.kind === 'number' && filled(o.measurements[f.id] as string) && Number.isNaN(parseNumber(o.measurements[f.id] as string))) {
      missing.push(tr("«{0}» өрісіне сан жаз", f.label));
      break;
    }
  }
  if (!filled(o.changed)) missing.push(tr("«Не өзгертеміз?» сұрағына жауап бер"));
  if (!filled(o.constant)) missing.push(tr("«Не тұрақты қалады?» сұрағына жауап бер"));
  if (!filled(o.measured)) missing.push(tr("«Нені өлшейміз?» сұрағына жауап бер"));
  if (!filled(o.noticed)) missing.push(tr("«Не байқадым?» сұрағына жауап бер"));
  return missing;
}

export function comparisonMissing(a: Attempt): string[] {
  const m: string[] = [];
  if (!a.comparison.verdict) m.push(tr("Болжамың расталды ма — белгіле"));
  if (!filled(a.comparison.difference)) m.push(tr("Айырмашылықты (немесе сәйкестікті) түсіндір"));
  return m;
}

export function justificationMissing(a: Attempt): string[] {
  const j = a.justification;
  const m: string[] = [];
  if (!filled(j.conclusion)) m.push(tr("Қорытынды"));
  if (!filled(j.data)) m.push(tr("Бақылау деректері"));
  if (!filled(j.law)) m.push(tr("Химиялық заңдылық"));
  if (!filled(j.comparisonText)) m.push(tr("Болжаммен салыстыру"));
  if (!filled(j.limitation)) m.push(tr("Модельдің шектеуі"));
  if (!filled(j.reflectionBefore) || !filled(j.reflectionNow) || !filled(j.reflectionBecause)) m.push(tr("«Менің түсінігім өзгерді ме?» рефлексиясы"));
  return m;
}

/** Accepts both "1,5" and "1.5". */
/** Accepts both "1,5" and "1.5". */
export function parseNumber(s: string | undefined | null): number {
  if (s === undefined || s === null) return NaN;
  const t = String(s).trim().replace(',', '.');
  if (t === '') return NaN;
  return Number(t);
}

export const STAGE_ORDER = ['predict', 'observe', 'compare', 'justify', 'done'] as const;
export const stageIndex = (s: Attempt['stage']) => STAGE_ORDER.indexOf(s);
