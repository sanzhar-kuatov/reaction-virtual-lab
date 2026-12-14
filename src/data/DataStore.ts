import type { Attempt, CustomScenario, Settings, StudentProfile, TeacherAssessment } from './types';
import { tr } from '@/i18n';

/**
 * Persistence boundary. The app only talks to this interface, so a shared backend
 * (see docs/BACKEND_OPTION.md) can be added as another implementation.
 */
/**
 * Persistence boundary. The app only talks to this interface, so a shared backend
 * (see docs/BACKEND_OPTION.md) can be added as another implementation.
 */
export interface DataStore {
  listStudents(): Promise<StudentProfile[]>;
  getStudent(id: string): Promise<StudentProfile | undefined>;
  saveStudent(s: StudentProfile): Promise<void>;
  /** Deletes the student and all of their attempts, assessments and scenarios. */
  /** Deletes the student and all of their attempts, assessments and scenarios. */
  deleteStudent(id: string): Promise<void>;

  listAttempts(filter?: { studentId?: string; experimentId?: string }): Promise<Attempt[]>;
  getAttempt(id: string): Promise<Attempt | undefined>;
  /** Rejects any change to a prediction that has already been locked. */
  /** Rejects any change to a prediction that has already been locked. */
  saveAttempt(a: Attempt): Promise<void>;
  deleteAttempt(id: string): Promise<void>;

  listAssessments(): Promise<TeacherAssessment[]>;
  getAssessment(attemptId: string): Promise<TeacherAssessment | undefined>;
  saveAssessment(a: TeacherAssessment): Promise<void>;

  listScenarios(studentId?: string): Promise<CustomScenario[]>;
  saveScenario(s: CustomScenario): Promise<void>;
  deleteScenario(id: string): Promise<void>;

  getSettings(): Promise<Settings>;
  saveSettings(patch: Partial<Settings>): Promise<Settings>;

  /** Adds new records in one transaction; fails (and adds nothing) if any id already exists. */
  /** Adds new records in one transaction; fails (and adds nothing) if any id already exists. */
  bulkAdd(r: { students?: StudentProfile[]; attempts?: Attempt[]; assessments?: TeacherAssessment[]; scenarios?: CustomScenario[] }): Promise<void>;

  /** Removes every record flagged isDemo. */
  /** Removes every record flagged isDemo. */
  clearDemo(): Promise<void>;
  /** Removes every record (settings are reset too). */
  /** Removes every record (settings are reset too). */
  clearAll(): Promise<void>;
}

export class LockedPredictionError extends Error {
  constructor() {
    super(tr("Бекітілген болжамды өзгертуге болмайды."));
    this.name = 'LockedPredictionError';
  }
}
