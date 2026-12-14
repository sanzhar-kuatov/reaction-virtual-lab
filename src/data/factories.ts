import type { ExperimentId } from '@/content/types';
import type { Attempt, CustomScenario, StudentProfile } from './types';
import { newId, nowIso } from './ids';

export function makeStudent(name: string, classGroup = '', isDemo = false): StudentProfile {
  return { id: newId('st'), name: name.trim(), classGroup: classGroup.trim(), createdAt: nowIso(), isDemo };
}

export function makeAttempt(studentId: string, experimentId: ExperimentId, attemptNo: number, isDemo = false): Attempt {
  const now = nowIso();
  return {
    id: newId('at'),
    studentId,
    experimentId,
    attemptNo,
    period: null,
    stage: 'predict',
    prediction: { answers: {}, reasoning: '', ownWords: '', confidence: null, lockedAt: null },
    observation: { changed: '', constant: '', measured: '', noticed: '', measurements: {}, runs: [], roles: {} },
    comparison: { verdict: null, difference: '' },
    justification: {
      conclusion: '',
      data: '',
      law: '',
      comparisonText: '',
      limitation: '',
      reflectionBefore: '',
      reflectionNow: '',
      reflectionBecause: '',
    },
    selfCheck: {},
    createdAt: now,
    updatedAt: now,
    completedAt: null,
    isDemo,
  };
}

export function makeScenario(studentId: string): CustomScenario {
  const now = nowIso();
  return {
    id: newId('sc'),
    studentId,
    title: '',
    question: '',
    options: '',
    misconceptionOption: '',
    hypothesis: '',
    reasoning: '',
    changed: '',
    constant: '',
    measured: '',
    observationPlan: '',
    expectedResult: '',
    conclusion: '',
    modelLimit: '',
    environment: '',
    status: 'draft',
    teacherComment: '',
    createdAt: now,
    updatedAt: now,
    isDemo: false,
  };
}
