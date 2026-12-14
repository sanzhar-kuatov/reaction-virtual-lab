import type { TeacherAuth } from '@/lib/teacherAuth';
import type { ExperimentId } from '@/content/types';
import type { Confidence, Period, RubricCriterion, SelfCheckValue, Verdict } from '@/content/methodology';

export type AttemptStage = 'predict' | 'observe' | 'compare' | 'justify' | 'done';

export interface StudentProfile {
  id: string;
  name: string;
  classGroup: string;
  createdAt: string;
  isDemo: boolean;
}

export interface Prediction {
  answers: Record<string, string>;
  reasoning: string;
  ownWords: string;
  confidence: Confidence | null;
  /** ISO timestamp. Once set the prediction is immutable for this attempt. */
  lockedAt: string | null;
}

export type MeasurementValue = string | string[];

export interface SimRun {
  label: string;
  at: string;
}

export interface Observation {
  changed: string;
  constant: string;
  measured: string;
  noticed: string;
  measurements: Record<string, MeasurementValue>;
  runs: SimRun[];
  roles: Record<string, string>;
}

export interface Comparison {
  verdict: Verdict | null;
  difference: string;
}

export interface Justification {
  conclusion: string;
  data: string;
  law: string;
  comparisonText: string;
  limitation: string;
  reflectionBefore: string;
  reflectionNow: string;
  reflectionBecause: string;
}

export interface Attempt {
  id: string;
  studentId: string;
  experimentId: ExperimentId;
  attemptNo: number;
  period: Period | null;
  stage: AttemptStage;
  prediction: Prediction;
  observation: Observation;
  comparison: Comparison;
  justification: Justification;
  selfCheck: Record<string, SelfCheckValue>;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  isDemo: boolean;
}

export type Score = 0 | 1 | 2;

export interface TeacherAssessment {
  attemptId: string;
  scores: Record<RubricCriterion, Score>;
  comment: string;
  assessedAt: string;
  isDemo: boolean;
}

export interface CustomScenario {
  id: string;
  studentId: string;
  title: string;
  question: string;
  options: string;
  misconceptionOption: string;
  hypothesis: string;
  reasoning: string;
  changed: string;
  constant: string;
  measured: string;
  observationPlan: string;
  expectedResult: string;
  conclusion: string;
  modelLimit: string;
  environment: string;
  status: 'draft' | 'submitted';
  teacherComment: string;
  createdAt: string;
  updatedAt: string;
  isDemo: boolean;
}

export interface Settings {
  id: 'app';
  activeStudentId: string | null;
  /** Teacher password (salted PBKDF2 hash) — see src/lib/teacherAuth.ts. */
  teacherAuth: TeacherAuth | null;
  failedLogins: number;
  lockedUntil: string | null;
  showExplanation: boolean;
  lastBackupAt: string | null;
  matrixNotes: Record<string, string>;
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'app',
  activeStudentId: null,
  teacherAuth: null,
  failedLogins: 0,
  lockedUntil: null,
  showExplanation: true,
  lastBackupAt: null,
  matrixNotes: {},
};
