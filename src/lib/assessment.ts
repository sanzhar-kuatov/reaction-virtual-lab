import type { RubricCriterion } from '@/content/methodology';
import type { Attempt, Score, TeacherAssessment } from '@/data/types';
import { hasNumbers } from './diagnostics';

export const totalScore = (a: Pick<TeacherAssessment, 'scores'>) =>
  (Object.values(a.scores) as number[]).reduce((s, x) => s + x, 0);

const len = (s: string) => s.trim().length;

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
        ? { score: 0, why: 'Себебі жазылмаған' }
        : /өйткені|себебі|себепті|сондықтан/i.test(r) && len(r) >= 40
          ? { score: 2, why: 'Себеп «өйткені/себебі» арқылы толық жазылған — мазмұнын тексеріңіз' }
          : { score: 1, why: 'Себебі қысқа немесе жалпылама болуы мүмкін' },
    observe: hasNumbers(a)
      ? { score: 2, why: 'Өлшеу кестесі сандық мәндермен толтырылған' }
      : len(a.observation.noticed) > 0
        ? { score: 1, why: 'Сипаттама бар, бірақ сандық мәндер толық емес' }
        : { score: 0, why: 'Бақылау жазылмаған' },
    compare: !a.comparison.verdict
      ? { score: 0, why: 'Салыстыру жоқ' }
      : len(a.comparison.difference) >= 40
        ? { score: 2, why: 'Айырмашылық толық сипатталған — нақтылығын тексеріңіз' }
        : { score: 1, why: 'Тек белгі немесе қысқа түсініктеме' },
    justify:
      len(j.law) === 0 && len(j.conclusion) === 0
        ? { score: 0, why: 'Қорытынды жоқ' }
        : len(j.law) > 0 && len(j.data) > 0 && /\d/.test(j.data + j.conclusion)
          ? { score: 2, why: 'Заңдылық пен сандық дерек бар — байланысын тексеріңіз' }
          : { score: 1, why: 'Заңдылық бар, дерекпен байланысы әлсіз болуы мүмкін' },
    model:
      len(j.limitation) === 0
        ? { score: 0, why: 'Шектеу аталмаған' }
        : len(j.limitation) >= 40
          ? { score: 2, why: 'Шектеу толық сипатталған — нақтылығын тексеріңіз' }
          : { score: 1, why: 'Шектеу жалпылама болуы мүмкін' },
  };
}
