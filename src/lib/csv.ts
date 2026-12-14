import { experimentById } from '@/content/experiments';
import { confidenceLabel, periodLabel, QUADRANTS, RUBRIC, rubricLevel, verdictLabel } from '@/content/methodology';
import type { Attempt, StudentProfile, TeacherAssessment } from '@/data/types';
import { totalScore } from './assessment';
import { isPredictionCorrect, quadrantOf, type MatrixEntry, type MonitoringRow } from './diagnostics';
import { toCsv } from './exchange';

export function attemptsCsv(attempts: Attempt[], students: StudentProfile[], assessments: TeacherAssessment[]) {
  const sMap = new Map(students.map((s) => [s.id, s]));
  const aMap = new Map(assessments.map((x) => [x.attemptId, x]));
  const header = ['Оқушы', 'Сынып', 'Демо', '№', 'Тәжірибе', 'Зерттеу', 'Кезең', 'Бағалау кезеңі', 'Болжам', 'Өйткені', 'Сенімділік', 'Болжам дұрыс па (диагностика)', 'Матрица аймағы', 'Салыстыру', 'Айырмашылығы', 'Қорытынды', 'Заңдылық', 'Модельдің шектеуі', ...RUBRIC.map((r) => r.name), 'Барлығы', 'Деңгей', 'Мұғалім пікірі', 'Құрылған', 'Аяқталған'];
  const rows = attempts.map((a) => {
    const def = experimentById(a.experimentId)!;
    const s = sMap.get(a.studentId);
    const as = aMap.get(a.id);
    const pred = def.parts.map((p) => `${p.label ? p.label + ': ' : ''}${p.options.find((o) => o.id === a.prediction.answers[p.id])?.label ?? ''}`).join('; ');
    const q = quadrantOf(a);
    return [
      s?.name, s?.classGroup, a.isDemo ? 'иә' : '', def.number, def.title, a.attemptNo, a.stage === 'done' ? 'аяқталды' : a.stage, periodLabel(a.period ?? undefined), pred, a.prediction.reasoning,
      a.prediction.confidence ? `${a.prediction.confidence} — ${confidenceLabel(a.prediction.confidence)}` : '', a.prediction.lockedAt ? (isPredictionCorrect(a) ? 'иә' : 'жоқ') : '', q ? QUADRANTS[q].title : '',
      a.comparison.verdict ? verdictLabel(a.comparison.verdict) : '', a.comparison.difference, a.justification.conclusion, a.justification.law, a.justification.limitation,
      ...RUBRIC.map((r) => (as ? as.scores[r.id] : '')), as ? totalScore(as) : '', as ? rubricLevel(totalScore(as)) : '', as?.comment ?? '', a.createdAt, a.completedAt ?? '',
    ];
  });
  return toCsv([header, ...rows]);
}

export function matrixCsv(entries: MatrixEntry[]) {
  return toCsv([
    ['Оқушы', 'Сынып', 'Тәжірибе', 'Зерттеу', 'Сенімділік', 'Болжам дұрыс па', 'Аймақ'],
    ...entries.map((e) => [e.student.name, e.student.classGroup, `№${experimentById(e.attempt.experimentId)!.number}`, e.attempt.attemptNo, e.attempt.prediction.confidence, isPredictionCorrect(e.attempt) ? 'иә' : 'жоқ', QUADRANTS[e.quadrant].title]),
  ]);
}

export function monitoringCsv(rows: MonitoringRow[]) {
  return toCsv([
    ['Көрсеткіш', ...rows.map((r) => `${periodLabel(r.period)} (n=${r.n})`)],
    ['Болжамын себеппен негіздеген оқушылар (%)', ...rows.map((r) => r.reasoned)],
    ['Модельдегі өзгерісті сандық көрсеткішпен сипаттаған оқушылар (%)', ...rows.map((r) => r.quantitative)],
    ['Болжам мен нәтижені дұрыс салыстырған оқушылар (%)', ...rows.map((r) => r.compared)],
    ['Қорытындыны заңдылықпен негіздеген оқушылар (%)', ...rows.map((r) => r.lawBased)],
    ['«Сенімді қате» аймағындағы болжамдар үлесі (%)', ...rows.map((r) => r.confidentWrong)],
  ]);
}
