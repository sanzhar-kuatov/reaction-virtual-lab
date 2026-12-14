import { EXPERIMENTS, experimentById } from '@/content/experiments';
import { KEYS } from '@/content/keys';
import type { Period, Quadrant } from '@/content/methodology';
import type { ExperimentId } from '@/content/types';
import type { Attempt, StudentProfile } from '@/data/types';
import { isMeasurementFilled } from './workflow';

/** Per-part correctness of a locked prediction. */
export function partCorrectness(a: Attempt): Record<string, boolean> {
  const key = KEYS[a.experimentId];
  const out: Record<string, boolean> = {};
  for (const [part, correct] of Object.entries(key.correct)) out[part] = a.prediction.answers[part] === correct;
  return out;
}

/** Rule D1: a prediction is correct only if every part matches the key. */
export function isPredictionCorrect(a: Attempt): boolean {
  return Object.values(partCorrectness(a)).every(Boolean);
}

/** «Болжам сенімділігі матрицасы»: confidence 3 = high, 1–2 = low. */
export function classify(correct: boolean, confidence: number): Quadrant {
  if (confidence === 3) return correct ? 'strong' : 'misconception';
  return correct ? 'weak' : 'gap';
}

export const quadrantOf = (a: Attempt): Quadrant | null =>
  a.prediction.lockedAt && a.prediction.confidence ? classify(isPredictionCorrect(a), a.prediction.confidence) : null;

export interface MatrixFilter {
  experimentId?: ExperimentId | 'all';
  classGroup?: string | 'all';
  period?: Period | 'all';
  includeDemo: boolean;
  basis: 'first' | 'latest';
  /** Classify by a single prediction part (multi-part experiments) instead of all parts. */
  part?: string;
}

export interface MatrixEntry {
  attempt: Attempt;
  student: StudentProfile;
  quadrant: Quadrant;
}

/**
 * Select one locked attempt per (student, experiment) — the first (original prediction)
 * or the latest — after filtering, and classify it.
 */
export function buildMatrix(attempts: Attempt[], students: StudentProfile[], f: MatrixFilter): MatrixEntry[] {
  const byId = new Map(students.map((s) => [s.id, s]));
  const eligible = attempts.filter((a) => {
    const st = byId.get(a.studentId);
    if (!st || !a.prediction.lockedAt || !a.prediction.confidence) return false;
    if (!f.includeDemo && (a.isDemo || st.isDemo)) return false;
    if (f.experimentId && f.experimentId !== 'all' && a.experimentId !== f.experimentId) return false;
    if (f.classGroup && f.classGroup !== 'all' && st.classGroup !== f.classGroup) return false;
    if (f.period && f.period !== 'all' && a.period !== f.period) return false;
    return true;
  });
  const groups = new Map<string, Attempt>();
  for (const a of eligible) {
    const k = `${a.studentId}|${a.experimentId}`;
    const cur = groups.get(k);
    if (!cur) groups.set(k, a);
    else if (f.basis === 'first' ? a.attemptNo < cur.attemptNo : a.attemptNo > cur.attemptNo) groups.set(k, a);
  }
  return [...groups.values()].map((a) => {
    const quadrant =
      f.part && f.experimentId && f.experimentId !== 'all'
        ? classify(a.prediction.answers[f.part] === KEYS[a.experimentId].correct[f.part], a.prediction.confidence!)
        : quadrantOf(a)!;
    return { attempt: a, student: byId.get(a.studentId)!, quadrant };
  });
}

export function countQuadrants(entries: MatrixEntry[]): Record<Quadrant, number> {
  const c: Record<Quadrant, number> = { strong: 0, misconception: 0, weak: 0, gap: 0 };
  for (const e of entries) c[e.quadrant]++;
  return c;
}

export const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0);

/** Most common confidently-wrong answers per experiment (for «Қате түсінік» focus). */
export function commonMisconceptions(entries: MatrixEntry[]) {
  const rows: { experimentId: ExperimentId; optionText: string; count: number }[] = [];
  const map = new Map<string, number>();
  for (const e of entries) {
    if (e.quadrant !== 'misconception') continue;
    const def = experimentById(e.attempt.experimentId)!;
    const text = def.parts
      .map((p) => {
        const opt = p.options.find((o) => o.id === e.attempt.prediction.answers[p.id]);
        return `${p.label ? p.label + ': ' : ''}${opt?.label ?? '—'}`;
      })
      .join('; ');
    const k = `${e.attempt.experimentId}|${text}`;
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  for (const [k, count] of map) {
    const [experimentId, optionText] = k.split('|') as [ExperimentId, string];
    rows.push({ experimentId, optionText, count });
  }
  return rows.sort((a, b) => b.count - a.count);
}

export function confidenceDistribution(entries: MatrixEntry[]) {
  return [1, 2, 3].map((c) => {
    const at = entries.filter((e) => e.attempt.prediction.confidence === c);
    return { confidence: c, correct: at.filter((e) => isPredictionCorrect(e.attempt)).length, wrong: at.filter((e) => !isPredictionCorrect(e.attempt)).length };
  });
}

/** Monitoring indicators («Нәтижелерді тіркеу кестесі»), computed from completed attempts only. */
export interface MonitoringRow {
  period: Period;
  n: number;
  reasoned: number;
  quantitative: number;
  compared: number;
  lawBased: number;
  confidentWrong: number;
}

export function monitoring(attempts: Attempt[], assessed: Map<string, { predict: number; observe: number; compare: number; justify: number }>): MonitoringRow[] {
  const periods: Period[] = ['initial', 'mid', 'final'];
  return periods.map((p) => {
    const rows = attempts.filter((a) => a.period === p && a.stage === 'done');
    const n = rows.length;
    const share = (fn: (a: Attempt) => boolean) => pct(rows.filter(fn).length, n);
    return {
      period: p,
      n,
      // Teacher scores are preferred when present; otherwise objective record checks.
      reasoned: share((a) => (assessed.get(a.id)?.predict ?? (a.prediction.reasoning.trim().length >= 25 ? 2 : 0)) === 2),
      quantitative: share((a) => (assessed.get(a.id)?.observe ?? (hasNumbers(a) ? 2 : 0)) === 2),
      compared: share((a) => (assessed.get(a.id)?.compare ?? (a.comparison.verdict && a.comparison.difference.trim().length >= 25 ? 2 : 0)) === 2),
      lawBased: share((a) => (assessed.get(a.id)?.justify ?? 0) === 2),
      confidentWrong: share((a) => quadrantOf(a) === 'misconception'),
    };
  });
}

export function hasNumbers(a: Attempt): boolean {
  const def = experimentById(a.experimentId)!;
  const numeric = def.observationFields.filter((f) => f.kind === 'number');
  if (!numeric.length) return def.observationFields.some((f) => isMeasurementFilled(a.observation.measurements[f.id]));
  return numeric.every((f) => f.optional || isMeasurementFilled(a.observation.measurements[f.id]));
}

export function experimentStats(attempts: Attempt[]) {
  return EXPERIMENTS.map((e) => {
    const rows = attempts.filter((a) => a.experimentId === e.id);
    const locked = rows.filter((a) => a.prediction.lockedAt);
    return {
      experiment: e,
      attempts: rows.length,
      completed: rows.filter((a) => a.stage === 'done').length,
      students: new Set(rows.map((a) => a.studentId)).size,
      correctShare: pct(locked.filter(isPredictionCorrect).length, locked.length),
      avgConfidence: locked.length ? locked.reduce((s, a) => s + (a.prediction.confidence ?? 0), 0) / locked.length : 0,
    };
  });
}
