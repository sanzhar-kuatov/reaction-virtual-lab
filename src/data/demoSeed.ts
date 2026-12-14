import { EXPERIMENTS } from '@/content/experiments';
import { KEYS } from '@/content/keys';
import type { Confidence, Period } from '@/content/methodology';
import type { ExperimentId } from '@/content/types';
import type { DataStore } from './DataStore';
import { makeAttempt, makeStudent } from './factories';
import type { Attempt, Score, StudentProfile, TeacherAssessment } from './types';
import { tr } from '@/i18n';

/**
 * DEMONSTRATION DATA ONLY. Fictional students and generated answers so a teacher can try the
 * dashboard. Every record is flagged isDemo and shown with a «Демонстрациялық деректер» label.
 * These are not real results and must not be presented as such.
 */
/**
 * DEMONSTRATION DATA ONLY. Fictional students and generated answers so a teacher can try the
 * dashboard. Every record is flagged isDemo and shown with a «Демонстрациялық деректер» label.
 * These are not real results and must not be presented as such.
 */
const NAMES = [tr("Әлихан Б."), tr("Аружан С."), tr("Нұрислам К."), tr("Томирис А."), tr("Ерасыл Ж."), tr("Айым Т."), tr("Дамир О."), tr("Інжу М."), tr("Санжар Е."), tr("Мадина Р."), tr("Ахмет Ғ."), tr("Әсел Қ.")];
export const DEMO_CLASS = tr("8 «Ә» (демо)");

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

export async function seedDemo(store: DataStore) {
  const r = rng(20261214);
  const exps: ExperimentId[] = ['e02', 'e03', 'e05', 'e06', 'e08', 'e09', 'e11', 'e12'];
  const base = Date.now() - 1000 * 60 * 60 * 24 * 60;
  const students: StudentProfile[] = [];
  const attempts: Attempt[] = [];
  const assessments: TeacherAssessment[] = [];
  for (let i = 0; i < NAMES.length; i++) {
    const st = { ...makeStudent(NAMES[i], DEMO_CLASS, true) };
    students.push(st);
    for (const [ei, expId] of exps.entries()) {
      if (r() < 0.2) continue;
      const def = EXPERIMENTS.find((e) => e.id === expId)!;
      const key = KEYS[expId];
      const periods: Period[] = ['initial', 'mid', 'final'];
      const period = periods[Math.min(2, Math.floor(ei / 3))];
      const a = makeAttempt(st.id, expId, 1, true);
      const when = new Date(base + (ei * 7 + i) * 86400000).toISOString();
      a.createdAt = a.updatedAt = when;
      a.period = period;
      // Later periods: fewer confident misconceptions (illustrative only).
      const pCorrect = period === 'initial' ? 0.35 : period === 'mid' ? 0.5 : 0.65;
      for (const part of def.parts) {
        const correct = r() < pCorrect;
        const wrong = part.options.filter((o) => o.id !== key.correct[part.id]);
        a.prediction.answers[part.id] = correct ? key.correct[part.id] : wrong[Math.floor(r() * wrong.length)].id;
      }
      a.prediction.confidence = (1 + Math.floor(r() * 3)) as Confidence;
      a.prediction.reasoning = r() < 0.6 ? tr("Менің болжамым осындай, өйткені тұрмыста осыған ұқсас құбылысты көргенмін және бөлшектер туралы білемін.") : tr("Солай болады деп ойлаймын.");
      a.prediction.lockedAt = when;
      const finished = r() < 0.8;
      a.stage = finished ? 'done' : 'observe';
      if (finished) {
        for (const f of def.observationFields) a.observation.measurements[f.id] = f.kind === 'number' ? (10 + r() * 50).toFixed(1) : f.kind === 'multi' ? [] : tr("Демо жазба");
        a.observation = { ...a.observation, changed: tr("Демо"), constant: tr("Демо"), measured: tr("Демо"), noticed: tr("Модельде өзгерісті байқадым (демо)."), runs: [{ label: tr("демо"), at: when }] };
        a.comparison = { verdict: r() < 0.5 ? 'confirmed' : r() < 0.5 ? 'partial' : 'notConfirmed', difference: tr("Болжамымның бір бөлігі расталды, себебі модельдің көрсеткіші басқаша болды (демо).") };
        a.justification = { conclusion: tr("Демо қорытынды."), data: tr("Демо дерек."), law: key.law, comparisonText: tr("Демо салыстыру."), limitation: key.modelLimit, reflectionBefore: tr("басқаша"), reflectionNow: tr("дұрыс түсінікті"), reflectionBecause: tr("модель көрсетті") };
        a.completedAt = when;
      }
      attempts.push(a);
      if (finished && r() < 0.6) {
        const sc = (): Score => (r() < 0.25 ? 1 : 2) as Score;
        assessments.push({ attemptId: a.id, scores: { predict: sc(), observe: sc(), compare: sc(), justify: sc(), model: (r() < 0.5 ? 1 : 2) as Score }, comment: tr("Демо пікір."), assessedAt: when, isDemo: true });
      }
    }
  }
  // One transaction: the demo set appears (and can be removed) only as a whole.
  await store.bulkAdd({ students, attempts, assessments });
}
