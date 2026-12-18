import type { SupabaseClient } from '@supabase/supabase-js';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { LockedPredictionError } from '@/data/DataStore';
import { DexieStore } from '@/data/dexieStore';
import { DEFAULT_SETTINGS, type Attempt, type CustomScenario, type Settings, type StudentProfile, type TeacherAssessment } from '@/data/types';
import { check } from './config';

/** Settings the teacher shares through the server; the rest (e.g. active profile) stays in the tab. */
const SHARED: (keyof Settings)[] = ['showExplanation', 'matrixNotes', 'lastBackupAt'];
const PAGE = 1000;
const CHUNK = 500;

const studentRow = (s: StudentProfile) => ({ id: s.id, name: s.name, is_demo: s.isDemo, data: s });
const attemptRow = (a: Attempt) => ({ id: a.id, student_id: a.studentId, experiment_id: a.experimentId, is_demo: a.isDemo, data: a, updated_at: a.updatedAt });
const assessmentRow = (a: TeacherAssessment) => ({ attempt_id: a.attemptId, is_demo: a.isDemo, data: a, updated_at: new Date().toISOString() });
const scenarioRow = (s: CustomScenario) => ({ id: s.id, student_id: s.studentId, is_demo: s.isDemo, data: s, updated_at: s.updatedAt });
const predictionKey = (a: Attempt) =>
  JSON.stringify([a.prediction.answers, a.prediction.reasoning, a.prediction.ownWords, a.prediction.confidence, a.prediction.lockedAt]);

function chunks<T>(xs: T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += CHUNK) out.push(xs.slice(i, i + CHUNK));
  return out;
}

/**
 * The teacher's view of the server. Data is copied into an in-memory database (never written to
 * this browser's storage) so every page works unchanged; each change is written to the server
 * first and only then to the in-memory copy, so the screen never shows something the server refused.
 */
export class CloudTeacherStore extends DexieStore {
  loadError: string | null = null;
  loadedAt: string | null = null;

  constructor(private readonly sb: SupabaseClient) {
    super('reaction-lab-cloud', { indexedDB: new IDBFactory(), IDBKeyRange });
  }

  private async fetchAll<T>(table: string, order: string): Promise<T[]> {
    const out: T[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data } = check(await this.sb.from(table).select('data').order(order).range(from, from + PAGE - 1));
      const rows = (data ?? []) as { data: T }[];
      out.push(...rows.map((r) => r.data));
      if (rows.length < PAGE) return out;
    }
  }

  /** (Re)loads everything from the server into memory. */
  async load() {
    const [students, attempts, assessments, scenarios, settingsRows] = await Promise.all([
      this.fetchAll<StudentProfile>('students', 'id'),
      this.fetchAll<Attempt>('attempts', 'id'),
      this.fetchAll<TeacherAssessment>('assessments', 'attempt_id'),
      this.fetchAll<CustomScenario>('scenarios', 'id'),
      this.sb.from('app_settings').select('data').eq('id', 'app').then(check),
    ]);
    const shared = ((settingsRows.data?.[0] as { data?: Partial<Settings> } | undefined)?.data ?? {}) as Partial<Settings>;
    const db = this.db;
    await db.transaction('rw', [db.students, db.attempts, db.assessments, db.scenarios, db.settings], async () => {
      const keep = await db.settings.get('app');
      await Promise.all([db.students.clear(), db.attempts.clear(), db.assessments.clear(), db.scenarios.clear()]);
      await db.students.bulkPut(students);
      await db.attempts.bulkPut(attempts);
      await db.assessments.bulkPut(assessments);
      await db.scenarios.bulkPut(scenarios);
      const active = keep?.activeStudentId && students.some((s) => s.id === keep.activeStudentId) ? keep.activeStudentId : null;
      await db.settings.put({ ...DEFAULT_SETTINGS, ...pick(shared), activeStudentId: active, id: 'app' });
    });
    this.loadError = null;
    this.loadedAt = new Date().toISOString();
  }

  override async saveStudent(s: StudentProfile) {
    check(await this.sb.from('students').upsert(studentRow(s)));
    await super.saveStudent(s);
  }
  override async deleteStudent(id: string) {
    check(await this.sb.from('students').delete().eq('id', id));
    await super.deleteStudent(id);
  }

  override async saveAttempt(a: Attempt) {
    const existing = await this.db.attempts.get(a.id);
    if (existing?.prediction.lockedAt && predictionKey(existing) !== predictionKey(a)) throw new LockedPredictionError();
    const row = { ...a, updatedAt: new Date().toISOString() };
    check(await this.sb.from('attempts').upsert(attemptRow(row)));
    await super.saveAttempt(a);
  }
  override async deleteAttempt(id: string) {
    check(await this.sb.from('attempts').delete().eq('id', id));
    await super.deleteAttempt(id);
  }

  override async saveAssessment(a: TeacherAssessment) {
    check(await this.sb.from('assessments').upsert(assessmentRow(a)));
    await super.saveAssessment(a);
  }

  override async saveScenario(s: CustomScenario) {
    const row = { ...s, updatedAt: new Date().toISOString() };
    check(await this.sb.from('scenarios').upsert(scenarioRow(row)));
    await super.saveScenario(s);
  }
  override async deleteScenario(id: string) {
    check(await this.sb.from('scenarios').delete().eq('id', id));
    await super.deleteScenario(id);
  }

  override async saveSettings(patch: Partial<Settings>) {
    if (SHARED.some((k) => k in patch)) {
      const next = pick({ ...(await this.getSettings()), ...patch });
      check(await this.sb.from('app_settings').upsert({ id: 'app', data: next }));
    }
    return super.saveSettings(patch);
  }

  override async bulkAdd(r: { students?: StudentProfile[]; attempts?: Attempt[]; assessments?: TeacherAssessment[]; scenarios?: CustomScenario[] }) {
    // Parents before children (foreign keys).
    for (const c of chunks(r.students ?? [])) check(await this.sb.from('students').insert(c.map(studentRow)));
    for (const c of chunks(r.attempts ?? [])) check(await this.sb.from('attempts').insert(c.map(attemptRow)));
    for (const c of chunks(r.assessments ?? [])) check(await this.sb.from('assessments').insert(c.map(assessmentRow)));
    for (const c of chunks(r.scenarios ?? [])) check(await this.sb.from('scenarios').insert(c.map(scenarioRow)));
    await super.bulkAdd(r);
  }

  override async clearDemo() {
    for (const t of ['assessments', 'scenarios', 'attempts', 'students']) check(await this.sb.from(t).delete().eq('is_demo', true));
    await super.clearDemo();
  }

  /** Deletes every student (and with them all attempts, grades, scenarios and device links) on the server. Classes are kept. */
  override async clearAll() {
    check(await this.sb.from('students').delete().neq('id', ''));
    const shared = pick(await this.getSettings());
    await super.clearAll();
    await super.saveSettings(shared);
  }
}

function pick(s: Partial<Settings>): Partial<Settings> {
  const out: Partial<Settings> = {};
  for (const k of SHARED) if (k in s) (out as Record<string, unknown>)[k] = s[k];
  return out;
}
