import type { Attempt, CustomScenario, StudentProfile, TeacherAssessment } from '@/data/types';

export interface TeacherData {
  students: StudentProfile[];
  attempts: Attempt[];
  assessments: TeacherAssessment[];
  scenarios: CustomScenario[];
  /** Демо деректерді статистикаға қосу (барлық бөлімге ортақ). */
  demo: boolean;
  setDemo: (v: boolean) => void;
}

export const classesOf = (students: StudentProfile[]) => [...new Set(students.map((s) => s.classGroup).filter(Boolean))].sort();
