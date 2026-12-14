import { experimentById } from '@/content/experiments';
import { confidenceLabel, periodLabel, QUADRANTS, RUBRIC, rubricLevel, verdictLabel } from '@/content/methodology';
import type { Attempt, StudentProfile, TeacherAssessment } from '@/data/types';
import { totalScore } from './assessment';
import { isPredictionCorrect, quadrantOf, type MatrixEntry, type MonitoringRow } from './diagnostics';
import { toCsv } from './exchange';
import { tr } from '@/i18n';

export function attemptsCsv(attempts: Attempt[], students: StudentProfile[], assessments: TeacherAssessment[]) {
  const sMap = new Map(students.map((s) => [s.id, s]));
  const aMap = new Map(assessments.map((x) => [x.attemptId, x]));
  const header = [tr("Оқушы"), tr("Сынып"), tr("Демо"), '№', tr("Тәжірибе"), tr("Зерттеу"), tr("Кезең"), tr("Бағалау кезеңі"), tr("Болжам"), tr("Өйткені"), tr("Сенімділік"), tr("Болжам дұрыс па (диагностика)"), tr("Матрица аймағы"), tr("Салыстыру"), tr("Айырмашылығы"), tr("Қорытынды"), tr("Заңдылық"), tr("Модельдің шектеуі"), ...RUBRIC.map((r) => r.name), tr("Барлығы"), tr("Деңгей"), tr("Мұғалім пікірі"), tr("Құрылған"), tr("Аяқталған")];
  const rows = attempts.map((a) => {
    const def = experimentById(a.experimentId)!;
    const s = sMap.get(a.studentId);
    const as = aMap.get(a.id);
    const pred = def.parts.map((p) => `${p.label ? p.label + ': ' : ''}${p.options.find((o) => o.id === a.prediction.answers[p.id])?.label ?? ''}`).join('; ');
    const q = quadrantOf(a);
    return [
      s?.name, s?.classGroup, a.isDemo ? tr("иә") : '', def.number, def.title, a.attemptNo, a.stage === 'done' ? tr("аяқталды") : a.stage, periodLabel(a.period ?? undefined), pred, a.prediction.reasoning,
      a.prediction.confidence ? `${a.prediction.confidence} — ${confidenceLabel(a.prediction.confidence)}` : '', a.prediction.lockedAt ? (isPredictionCorrect(a) ? tr("иә") : tr("жоқ")) : '', q ? QUADRANTS[q].title : '',
      a.comparison.verdict ? verdictLabel(a.comparison.verdict) : '', a.comparison.difference, a.justification.conclusion, a.justification.law, a.justification.limitation,
      ...RUBRIC.map((r) => (as ? as.scores[r.id] : '')), as ? totalScore(as) : '', as ? rubricLevel(totalScore(as)) : '', as?.comment ?? '', a.createdAt, a.completedAt ?? '',
    ];
  });
  return toCsv([header, ...rows]);
}

export function matrixCsv(entries: MatrixEntry[]) {
  return toCsv([
    [tr("Оқушы"), tr("Сынып"), tr("Тәжірибе"), tr("Зерттеу"), tr("Сенімділік"), tr("Болжам дұрыс па"), tr("Аймақ")],
    ...entries.map((e) => [e.student.name, e.student.classGroup, `№${experimentById(e.attempt.experimentId)!.number}`, e.attempt.attemptNo, e.attempt.prediction.confidence, isPredictionCorrect(e.attempt) ? tr("иә") : tr("жоқ"), QUADRANTS[e.quadrant].title]),
  ]);
}

export function monitoringCsv(rows: MonitoringRow[]) {
  return toCsv([
    [tr("Көрсеткіш"), ...rows.map((r) => `${periodLabel(r.period)} (n=${r.n})`)],
    [tr("Болжамын себеппен негіздеген оқушылар (%)"), ...rows.map((r) => r.reasoned)],
    [tr("Модельдегі өзгерісті сандық көрсеткішпен сипаттаған оқушылар (%)"), ...rows.map((r) => r.quantitative)],
    [tr("Болжам мен нәтижені дұрыс салыстырған оқушылар (%)"), ...rows.map((r) => r.compared)],
    [tr("Қорытындыны заңдылықпен негіздеген оқушылар (%)"), ...rows.map((r) => r.lawBased)],
    [tr("«Сенімді қате» аймағындағы болжамдар үлесі (%)"), ...rows.map((r) => r.confidentWrong)],
  ]);
}
