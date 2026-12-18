import Dexie, { type DexieOptions, type Table } from 'dexie';
import type { DataStore } from './DataStore';
import { LockedPredictionError } from './DataStore';
import {
  DEFAULT_SETTINGS,
  type Attempt,
  type CustomScenario,
  type Settings,
  type StudentProfile,
  type TeacherAssessment,
} from './types';

class LabDB extends Dexie {
  students!: Table<StudentProfile, string>;
  attempts!: Table<Attempt, string>;
  assessments!: Table<TeacherAssessment, string>;
  scenarios!: Table<CustomScenario, string>;
  settings!: Table<Settings, string>;

  constructor(name: string, options?: DexieOptions) {
    super(name, options);
    this.version(1).stores({
      students: 'id, name, classGroup, isDemo',
      attempts: 'id, studentId, experimentId, [studentId+experimentId], isDemo, updatedAt',
      assessments: 'attemptId, isDemo',
      scenarios: 'id, studentId, isDemo',
      settings: 'id',
    });
  }
}

const predictionKey = (a: Attempt) =>
  JSON.stringify([a.prediction.answers, a.prediction.reasoning, a.prediction.ownWords, a.prediction.confidence, a.prediction.lockedAt]);

export class DexieStore implements DataStore {
  readonly db: LabDB;

  /** `options` lets the database run elsewhere than the browser's IndexedDB (e.g. in memory). */
  constructor(name = 'reaction-lab', options?: DexieOptions) {
    this.db = new LabDB(name, options);
  }

  listStudents() {
    return this.db.students.orderBy('name').toArray();
  }
  getStudent(id: string) {
    return this.db.students.get(id);
  }
  async saveStudent(s: StudentProfile) {
    await this.db.students.put(s);
  }
  async deleteStudent(id: string) {
    await this.db.transaction('rw', [this.db.students, this.db.attempts, this.db.assessments, this.db.scenarios, this.db.settings], async () => {
      const attempts = await this.db.attempts.where('studentId').equals(id).primaryKeys();
      await this.db.assessments.bulkDelete(attempts);
      await this.db.attempts.bulkDelete(attempts);
      await this.db.scenarios.where('studentId').equals(id).delete();
      await this.db.students.delete(id);
      const s = await this.db.settings.get('app');
      if (s?.activeStudentId === id) await this.db.settings.put({ ...s, activeStudentId: null });
    });
  }

  async listAttempts(filter: { studentId?: string; experimentId?: string } = {}) {
    let rows: Attempt[];
    if (filter.studentId && filter.experimentId) {
      rows = await this.db.attempts.where('[studentId+experimentId]').equals([filter.studentId, filter.experimentId]).toArray();
    } else if (filter.studentId) {
      rows = await this.db.attempts.where('studentId').equals(filter.studentId).toArray();
    } else if (filter.experimentId) {
      rows = await this.db.attempts.where('experimentId').equals(filter.experimentId).toArray();
    } else {
      rows = await this.db.attempts.toArray();
    }
    return rows.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }
  getAttempt(id: string) {
    return this.db.attempts.get(id);
  }
  async saveAttempt(a: Attempt) {
    await this.db.transaction('rw', this.db.attempts, async () => {
      const existing = await this.db.attempts.get(a.id);
      if (existing?.prediction.lockedAt && predictionKey(existing) !== predictionKey(a)) {
        throw new LockedPredictionError();
      }
      await this.db.attempts.put({ ...a, updatedAt: new Date().toISOString() });
    });
  }
  async deleteAttempt(id: string) {
    await this.db.transaction('rw', this.db.attempts, this.db.assessments, async () => {
      await this.db.assessments.delete(id);
      await this.db.attempts.delete(id);
    });
  }

  listAssessments() {
    return this.db.assessments.toArray();
  }
  getAssessment(attemptId: string) {
    return this.db.assessments.get(attemptId);
  }
  async saveAssessment(a: TeacherAssessment) {
    await this.db.assessments.put(a);
  }

  async listScenarios(studentId?: string) {
    const rows = studentId ? await this.db.scenarios.where('studentId').equals(studentId).toArray() : await this.db.scenarios.toArray();
    return rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  async saveScenario(s: CustomScenario) {
    await this.db.scenarios.put({ ...s, updatedAt: new Date().toISOString() });
  }
  async deleteScenario(id: string) {
    await this.db.scenarios.delete(id);
  }

  async getSettings() {
    return { ...DEFAULT_SETTINGS, ...((await this.db.settings.get('app')) ?? {}) };
  }
  async saveSettings(patch: Partial<Settings>) {
    const next = { ...(await this.getSettings()), ...patch, id: 'app' as const };
    await this.db.settings.put(next);
    return next;
  }

  async bulkAdd(r: { students?: StudentProfile[]; attempts?: Attempt[]; assessments?: TeacherAssessment[]; scenarios?: CustomScenario[] }) {
    await this.db.transaction('rw', [this.db.students, this.db.attempts, this.db.assessments, this.db.scenarios], async () => {
      if (r.students?.length) await this.db.students.bulkAdd(r.students);
      if (r.attempts?.length) await this.db.attempts.bulkAdd(r.attempts);
      if (r.assessments?.length) await this.db.assessments.bulkAdd(r.assessments);
      if (r.scenarios?.length) await this.db.scenarios.bulkAdd(r.scenarios);
    });
  }
  async clearDemo() {
    await this.db.transaction('rw', [this.db.students, this.db.attempts, this.db.assessments, this.db.scenarios], async () => {
      await this.db.students.filter((x) => x.isDemo).delete();
      await this.db.attempts.filter((x) => x.isDemo).delete();
      await this.db.assessments.filter((x) => x.isDemo).delete();
      await this.db.scenarios.filter((x) => x.isDemo).delete();
    });
    const s = await this.getSettings();
    if (s.activeStudentId && !(await this.db.students.get(s.activeStudentId))) await this.saveSettings({ activeStudentId: null });
  }
  async clearAll() {
    // The teacher password survives «Барлығын жою», so the cleared device is not left open.
    const { teacherAuth } = await this.getSettings();
    await Promise.all([
      this.db.students.clear(),
      this.db.attempts.clear(),
      this.db.assessments.clear(),
      this.db.scenarios.clear(),
      this.db.settings.clear(),
    ]);
    if (teacherAuth) await this.db.settings.put({ ...DEFAULT_SETTINGS, teacherAuth });
  }
}
