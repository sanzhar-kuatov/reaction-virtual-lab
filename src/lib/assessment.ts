import type { RubricCriterion } from '@/content/methodology';
import type { Attempt, Score, TeacherAssessment } from '@/data/types';
import { hasNumbers } from './diagnostics';
import { tr } from '@/i18n';

export const totalScore = (a: Pick<TeacherAssessment, 'scores'>) =>
  (Object.values(a.scores) as number[]).reduce((s, x) => s + x, 0);

const len = (s: string) => s.trim().length;

/**
 * Heuristic *suggestions* for the teacher (never final scores).
 * They only look at completeness, not at scientific correctness.
 */
/**
 * Heuristic *suggestions* for the teacher (never final scores).
 * They only look at completeness, not at scientific correctness.
 */
export function suggestScores(a: Attempt): Record<RubricCriterion, { score: Score; why: string }> {
  const r = a.prediction.reasoning;
  const j = a.justification;
  return {
    predict:
      len(r) === 0
        ? { score: 0, why: tr("Себебі жазылмаған") }
        : /өйткені|себебі|себепті|сондықтан/i.test(r) && len(r) >= 40
          ? { score: 2, why: tr("Себеп «өйткені/себебі» арқылы толық жазылған — мазмұнын тексеріңіз") }
          : { score: 1, why: tr("Себебі қысқа немесе жалпылама болуы мүмкін") },
    observe: hasNumbers(a)
      ? { score: 2, why: tr("Өлшеу кестесі сандық мәндермен толтырылған") }
      : len(a.observation.noticed) > 0
        ? { score: 1, why: tr("Сипаттама бар, бірақ сандық мәндер толық емес") }
        : { score: 0, why: tr("Бақылау жазылмаған") },
    compare: !a.comparison.verdict
      ? { score: 0, why: tr("Салыстыру жоқ") }
      : len(a.comparison.difference) >= 40
        ? { score: 2, why: tr("Айырмашылық толық сипатталған — нақтылығын тексеріңіз") }
        : { score: 1, why: tr("Тек белгі немесе қысқа түсініктеме") },
    justify:
      len(j.law) === 0 && len(j.conclusion) === 0
        ? { score: 0, why: tr("Қорытынды жоқ") }
        : len(j.law) > 0 && len(j.data) > 0 && /\d/.test(j.data + j.conclusion)
          ? { score: 2, why: tr("Заңдылық пен сандық дерек бар — байланысын тексеріңіз") }
          : { score: 1, why: tr("Заңдылық бар, дерекпен байланысы әлсіз болуы мүмкін") },
    model:
      len(j.limitation) === 0
        ? { score: 0, why: tr("Шектеу аталмаған") }
        : len(j.limitation) >= 40
          ? { score: 2, why: tr("Шектеу толық сипатталған — нақтылығын тексеріңіз") }
          : { score: 1, why: tr("Шектеу жалпылама болуы мүмкін") },
  };
}
