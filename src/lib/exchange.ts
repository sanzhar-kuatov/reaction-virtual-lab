import { z } from 'zod';
import type { DataStore } from '@/data/DataStore';
import type { Attempt, CustomScenario, StudentProfile, TeacherAssessment } from '@/data/types';
import { tr } from '@/i18n';

export const APP_ID = 'reaktsiyaga-deiin-oilan';
export const SCHEMA_VERSION = 1;

const str = z.string();
const iso = z.string().min(1);

const studentSchema = z.object({ id: str.min(1), name: str.min(1), classGroup: str.default(''), createdAt: iso, isDemo: z.boolean().default(false) });

const attemptSchema = z.object({
  id: str.min(1),
  studentId: str.min(1),
  experimentId: z.enum(['e01', 'e02', 'e03', 'e04', 'e05', 'e06', 'e07', 'e08', 'e09', 'e10', 'e11', 'e12']),
  attemptNo: z.number().int().positive(),
  period: z.enum(['initial', 'mid', 'final']).nullable().default(null),
  stage: z.enum(['predict', 'observe', 'compare', 'justify', 'done']),
  prediction: z.object({
    answers: z.record(str),
    reasoning: str,
    ownWords: str.default(''),
    confidence: z.union([z.literal(1), z.literal(2), z.literal(3)]).nullable(),
    lockedAt: z.string().nullable(),
  }),
  observation: z.object({
    changed: str,
    constant: str,
    measured: str,
    noticed: str,
    measurements: z.record(z.union([str, z.array(str)])),
    runs: z.array(z.object({ label: str, at: str })),
    roles: z.record(str).default({}),
  }),
  comparison: z.object({ verdict: z.enum(['confirmed', 'partial', 'notConfirmed']).nullable(), difference: str }),
  justification: z.object({
    conclusion: str,
    data: str,
    law: str,
    comparisonText: str,
    limitation: str,
    reflectionBefore: str,
    reflectionNow: str,
    reflectionBecause: str,
  }),
  selfCheck: z.record(z.enum(['yes', 'partly', 'help'])).default({}),
  createdAt: iso,
  updatedAt: iso,
  completedAt: z.string().nullable(),
  isDemo: z.boolean().default(false),
});

const score = z.union([z.literal(0), z.literal(1), z.literal(2)]);
const assessmentSchema = z.object({
  attemptId: str.min(1),
  scores: z.object({ predict: score, observe: score, compare: score, justify: score, model: score }),
  comment: str.default(''),
  assessedAt: iso,
  isDemo: z.boolean().default(false),
});

const scenarioSchema = z.object({
  id: str.min(1),
  studentId: str.min(1),
  title: str,
  question: str,
  options: str,
  misconceptionOption: str.default(''),
  hypothesis: str.default(''),
  reasoning: str.default(''),
  changed: str,
  constant: str,
  measured: str,
  observationPlan: str.default(''),
  expectedResult: str,
  conclusion: str.default(''),
  modelLimit: str,
  environment: str.default(''),
  status: z.enum(['draft', 'submitted']),
  teacherComment: str.default(''),
  createdAt: iso,
  updatedAt: iso,
  isDemo: z.boolean().default(false),
});

export const exportSchema = z.object({
  app: z.literal(APP_ID),
  schemaVersion: z.number().int(),
  exportedAt: iso,
  students: z.array(studentSchema),
  attempts: z.array(attemptSchema),
  assessments: z.array(assessmentSchema).default([]),
  scenarios: z.array(scenarioSchema).default([]),
});

export type ExportFile = z.infer<typeof exportSchema>;

export async function buildExport(store: DataStore, opts: { studentId?: string; includeDemo?: boolean } = {}): Promise<ExportFile> {
  const keep = <T extends { isDemo: boolean }>(x: T) => opts.includeDemo || !x.isDemo;
  let students = (await store.listStudents()).filter(keep);
  if (opts.studentId) students = students.filter((s) => s.id === opts.studentId);
  const ids = new Set(students.map((s) => s.id));
  const attempts = (await store.listAttempts()).filter((a) => ids.has(a.studentId) && keep(a));
  const attemptIds = new Set(attempts.map((a) => a.id));
  const assessments = (await store.listAssessments()).filter((x) => attemptIds.has(x.attemptId));
  const scenarios = (await store.listScenarios()).filter((s) => ids.has(s.studentId) && keep(s));
  return { app: APP_ID, schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), students, attempts, assessments, scenarios };
}

export type ParseResult = { ok: true; data: ExportFile } | { ok: false; error: string };

export function parseImport(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: tr("Файл JSON пішімінде емес немесе зақымдалған.") };
  }
  if (!raw || typeof raw !== 'object' || (raw as { app?: unknown }).app !== APP_ID) {
    return { ok: false, error: tr("Бұл файл «Реакцияға дейін ойлан» қолданбасының экспорты емес.") };
  }
  const v = (raw as { schemaVersion?: unknown }).schemaVersion;
  if (typeof v !== 'number' || v > SCHEMA_VERSION) {
    return { ok: false, error: tr("Файл қолданбаның жаңарақ нұсқасында жасалған. Қолданбаны жаңартыңыз.") };
  }
  const r = exportSchema.safeParse(raw);
  if (!r.success) {
    const first = r.error.issues[0];
    return { ok: false, error: tr("Файлдың құрылымы дұрыс емес ({0}).", first.path.join('.') || tr("түбір")) };
  }
  const studentIds = new Set(r.data.students.map((s) => s.id));
  const orphan = r.data.attempts.find((a) => !studentIds.has(a.studentId));
  if (orphan) return { ok: false, error: tr("Файлда оқушысы жоқ нәтиже бар — файл толық емес.") };
  return { ok: true, data: r.data as ExportFile };
}

export interface ImportSummary {
  studentsAdded: number;
  studentsMerged: number;
  attemptsAdded: number;
  attemptsUpdated: number;
  attemptsSkipped: number;
  assessments: number;
  scenarios: number;
}

/**
 * Merge by id. Students with the same id are merged; a student with the same name and class
 * (but different id, e.g. from another device) is also merged. Existing attempts are only
 * replaced by a newer version (updatedAt); a locked prediction is never changed.
 */
/**
 * Merge by id. Students with the same id are merged; a student with the same name and class
 * (but different id, e.g. from another device) is also merged. Existing attempts are only
 * replaced by a newer version (updatedAt); a locked prediction is never changed.
 */
export async function applyImport(store: DataStore, data: ExportFile): Promise<ImportSummary> {
  const sum: ImportSummary = { studentsAdded: 0, studentsMerged: 0, attemptsAdded: 0, attemptsUpdated: 0, attemptsSkipped: 0, assessments: 0, scenarios: 0 };
  const existingStudents = await store.listStudents();
  const idMap = new Map<string, string>();
  for (const s of data.students as StudentProfile[]) {
    const same = existingStudents.find((x) => x.id === s.id) ??
      existingStudents.find((x) => x.name.trim().toLowerCase() === s.name.trim().toLowerCase() && x.classGroup === s.classGroup && x.isDemo === s.isDemo);
    if (same) {
      idMap.set(s.id, same.id);
      sum.studentsMerged++;
    } else {
      await store.saveStudent(s);
      idMap.set(s.id, s.id);
      sum.studentsAdded++;
    }
  }
  const existingAttempts = new Map((await store.listAttempts()).map((a) => [a.id, a]));
  for (const a0 of data.attempts as Attempt[]) {
    const a = { ...a0, studentId: idMap.get(a0.studentId) ?? a0.studentId };
    const cur = existingAttempts.get(a.id);
    if (!cur) {
      // Keep attempt numbers unique per student/experiment.
      const siblings = [...existingAttempts.values()].filter((x) => x.studentId === a.studentId && x.experimentId === a.experimentId);
      if (siblings.some((x) => x.attemptNo === a.attemptNo)) a.attemptNo = Math.max(...siblings.map((x) => x.attemptNo)) + 1;
      await store.saveAttempt(a);
      existingAttempts.set(a.id, a);
      sum.attemptsAdded++;
    } else if (a.updatedAt > cur.updatedAt && JSON.stringify(cur.prediction) === JSON.stringify(a.prediction)) {
      await store.saveAttempt({ ...a, attemptNo: cur.attemptNo });
      sum.attemptsUpdated++;
    } else if (a.updatedAt > cur.updatedAt && !cur.prediction.lockedAt) {
      await store.saveAttempt({ ...a, attemptNo: cur.attemptNo });
      sum.attemptsUpdated++;
    } else {
      sum.attemptsSkipped++;
    }
  }
  for (const x of data.assessments as TeacherAssessment[]) {
    if (!existingAttempts.has(x.attemptId)) continue;
    const cur = await store.getAssessment(x.attemptId);
    if (!cur || x.assessedAt > cur.assessedAt) {
      await store.saveAssessment(x);
      sum.assessments++;
    }
  }
  for (const s of data.scenarios as CustomScenario[]) {
    await store.saveScenario({ ...s, studentId: idMap.get(s.studentId) ?? s.studentId });
    sum.scenarios++;
  }
  return sum;
}

/** RFC 4180 CSV with a UTF-8 BOM so Excel shows Kazakh letters correctly. */
/** RFC 4180 CSV with a UTF-8 BOM so Excel shows Kazakh letters correctly. */
export function toCsv(rows: (string | number | null | undefined)[][]): string {
  const esc = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '﻿' + rows.map((r) => r.map(esc).join(',')).join('\r\n');
}

export function downloadText(filename: string, text: string, mime: string) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const fileStamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
