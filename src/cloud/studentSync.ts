import type { SupabaseClient } from '@supabase/supabase-js';
import { DexieStore } from '@/data/dexieStore';
import type { Attempt, CustomScenario, TeacherAssessment } from '@/data/types';
import { rlCode } from './config';

/**
 * Student devices keep working locally (offline too). Profiles that joined a class with a code
 * have a device token; their attempts and scenarios are queued here and sent to the server
 * through the student_* functions, which accept only the student's own records.
 */
const TOKENS = 'reaction-lab.cloudTokens';
const OUTBOX = 'reaction-lab.outbox';

/** `v` changes on every enqueue, so an item re-queued while it was being sent is sent again. */
type Item = { kind: 'attempt' | 'scenario'; id: string; studentId: string; del?: boolean; v?: number };

const read = <T>(key: string, fallback: T): T => {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? 'null') as T | null) ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, v: unknown) => localStorage.setItem(key, JSON.stringify(v));

export const tokens = () => read<Record<string, string>>(TOKENS, {});
export const tokenFor = (studentId: string) => tokens()[studentId] ?? null;
export function setToken(studentId: string, token: string | null) {
  const t = tokens();
  if (token) t[studentId] = token;
  else delete t[studentId];
  write(TOKENS, t);
  emit();
}

const outbox = () => read<Record<string, Item>>(OUTBOX, {});
export const pendingCount = () => Object.keys(outbox()).length;

type Listener = () => void;
const listeners = new Set<Listener>();
export const onSyncChange = (fn: Listener) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
let lastError: string | null = null;
export const syncError = () => lastError;
function emit() {
  listeners.forEach((fn) => fn());
}

export class SyncingLocalStore extends DexieStore {
  private sb: SupabaseClient | null = null;
  private timer: number | undefined;
  private running = false;

  /** Starts sending queued work and fetching teacher feedback. */
  start(sb: SupabaseClient) {
    this.sb = sb;
    const kick = () => {
      void this.flush().then(() => this.pullFeedback());
    };
    window.addEventListener('online', kick);
    window.addEventListener('focus', kick);
    window.setInterval(kick, 120_000);
    kick();
  }

  private enqueue(item: Item) {
    if (!tokenFor(item.studentId)) return;
    const box = outbox();
    box[`${item.kind}:${item.id}`] = { ...item, v: Date.now() + Math.random() };
    write(OUTBOX, box);
    emit();
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.flush(), 2500);
  }

  override async saveAttempt(a: Attempt) {
    await super.saveAttempt(a);
    this.enqueue({ kind: 'attempt', id: a.id, studentId: a.studentId });
  }
  override async deleteAttempt(id: string) {
    const a = await this.getAttempt(id);
    await super.deleteAttempt(id);
    if (a) this.enqueue({ kind: 'attempt', id, studentId: a.studentId, del: true });
  }
  override async saveScenario(s: CustomScenario) {
    await super.saveScenario(s);
    this.enqueue({ kind: 'scenario', id: s.id, studentId: s.studentId });
  }
  override async deleteScenario(id: string) {
    const s = await this.db.scenarios.get(id);
    await super.deleteScenario(id);
    if (s) this.enqueue({ kind: 'scenario', id, studentId: s.studentId, del: true });
  }
  override async deleteStudent(id: string) {
    await super.deleteStudent(id);
    setToken(id, null);
  }

  /** Sends queued items in order. Stops at the first network error and retries later. */
  async flush() {
    if (!this.sb || this.running) return;
    this.running = true;
    try {
      for (const [key, item] of Object.entries(outbox())) {
        const token = tokenFor(item.studentId);
        let ok = true;
        if (token) {
          try {
            await this.send(token, item);
          } catch (e) {
            const code = rlCode(e);
            if (!code) {
              lastError = (e as Error)?.message ?? 'network';
              ok = false;
            } else if (code === 'token') {
              // The teacher removed this student on the server: keep the work on this device only.
              setToken(item.studentId, null);
            } else {
              console.warn('Rejected by server', key, code);
            }
          }
        }
        if (!ok) break;
        const box = outbox();
        if (JSON.stringify(box[key]) === JSON.stringify(item)) {
          delete box[key];
          write(OUTBOX, box);
        }
        lastError = null;
      }
    } finally {
      this.running = false;
      emit();
    }
  }

  private async send(token: string, item: Item) {
    const sb = this.sb!;
    if (item.kind === 'attempt') {
      const a = item.del ? null : await this.getAttempt(item.id);
      const r = a
        ? await sb.rpc('student_save_attempt', { p_token: token, p_data: a })
        : await sb.rpc('student_delete_attempt', { p_token: token, p_id: item.id });
      if (r.error) throw r.error;
    } else {
      const s = item.del ? null : await this.db.scenarios.get(item.id);
      const r = s
        ? await sb.rpc('student_save_scenario', { p_token: token, p_data: s })
        : await sb.rpc('student_delete_scenario', { p_token: token, p_id: item.id });
      if (r.error) throw r.error;
    }
  }

  /** Copies the teacher's grades, scenario comments and the explanation setting to this device. */
  async pullFeedback() {
    if (!this.sb) return;
    for (const [studentId, token] of Object.entries(tokens())) {
      const r = await this.sb.rpc('student_feedback', { p_token: token });
      if (r.error) {
        if (rlCode(r.error) === 'token') setToken(studentId, null);
        continue;
      }
      const f = r.data as { assessments: TeacherAssessment[]; scenarios: { id: string; teacherComment: string }[]; showExplanation: boolean };
      const mine = new Set((await this.listAttempts({ studentId })).map((a) => a.id));
      await this.db.transaction('rw', this.db.assessments, this.db.scenarios, async () => {
        await this.db.assessments.bulkPut(f.assessments.filter((x) => mine.has(x.attemptId)));
        for (const s of f.scenarios) await this.db.scenarios.update(s.id, { teacherComment: s.teacherComment });
      });
      if (typeof f.showExplanation === 'boolean' && (await this.getSettings()).showExplanation !== f.showExplanation) {
        await this.saveSettings({ showExplanation: f.showExplanation });
      }
    }
  }
}
