import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it } from 'vitest';
import { pendingCount, setToken, SyncingLocalStore, tokenFor } from '@/cloud/studentSync';
import { CloudTeacherStore } from '@/cloud/teacherStore';
import { makeAttempt, makeScenario, makeStudent } from '@/data/factories';
import type { TeacherAssessment } from '@/data/types';

/** Records rpc calls; `next` decides each answer. */
function fakeRpc(next: (fn: string, args: Record<string, unknown>) => { data?: unknown; error?: { message: string } | null }) {
  const calls: { fn: string; args: Record<string, unknown> }[] = [];
  const sb = {
    rpc: async (fn: string, args: Record<string, unknown>) => {
      calls.push({ fn, args });
      const r = next(fn, args);
      return { data: r.data ?? null, error: r.error ?? null };
    },
  } as unknown as SupabaseClient;
  return { sb, calls };
}

/** A tiny in-memory PostgREST stand-in for the tables the teacher store uses. */
function fakeTables(fail = () => false) {
  const tables: Record<string, Map<string, Record<string, unknown>>> = {};
  const pk: Record<string, string> = { assessments: 'attempt_id' };
  const t = (name: string) => (tables[name] ??= new Map());
  const result = (data: unknown = null) => (fail() ? { data: null, error: { message: 'Failed to fetch' } } : { data, error: null });
  const sb = {
    from(name: string) {
      const key = pk[name] ?? 'id';
      const write = (rows: Record<string, unknown> | Record<string, unknown>[]) => {
        const r = result();
        if (!r.error) for (const row of [rows].flat()) t(name).set(String(row[key]), { ...t(name).get(String(row[key])), ...row });
        return Promise.resolve(r);
      };
      return {
        upsert: write,
        insert: write,
        select: () => {
          const q = {
            order: () => q,
            eq: () => q,
            range: (from: number, to: number) => Promise.resolve(result([...t(name).values()].slice(from, to + 1))),
            then: (res: (v: unknown) => void) => res(result([...t(name).values()])),
          };
          return q;
        },
        delete: () => ({
          eq: (col: string, v: unknown) => {
            const r = result();
            if (!r.error) for (const [k, row] of t(name)) if (row[col] === v) t(name).delete(k);
            return Promise.resolve(r);
          },
          neq: () => {
            const r = result();
            if (!r.error) t(name).clear();
            return Promise.resolve(r);
          },
        }),
      };
    },
  } as unknown as SupabaseClient;
  return { sb, tables, t };
}

let n = 0;
beforeEach(() => localStorage.clear());

describe('Оқушы құрылғысы: серверге жіберу кезегі', () => {
  it('профиль сыныпқа қосылмаса, ештеңе жіберілмейді', async () => {
    const store = new SyncingLocalStore(`sync-${++n}`);
    const st = makeStudent('Әлия');
    await store.saveStudent(st);
    await store.saveAttempt(makeAttempt(st.id, 'e02', 1));
    expect(pendingCount()).toBe(0);
  });

  it('зерттеу мен сценарий жіберіледі; интернет жоқ кезде кезекте қалады', async () => {
    let online = false;
    const { sb, calls } = fakeRpc(() => (online ? {} : { error: { message: 'Failed to fetch' } }));
    const store = new SyncingLocalStore(`sync-${++n}`);
    store.start(sb);
    const st = makeStudent('Әлия');
    await store.saveStudent(st);
    setToken(st.id, 'tok-1');
    const a = makeAttempt(st.id, 'e02', 1);
    await store.saveAttempt(a);
    await store.saveScenario({ ...makeScenario(st.id), title: 'Менің тәжірибем' });
    expect(pendingCount()).toBe(2);

    await store.flush();
    expect(pendingCount()).toBe(2); // offline: kept

    online = true;
    await store.flush();
    expect(pendingCount()).toBe(0);
    const sent = calls.filter((c) => c.fn === 'student_save_attempt').at(-1)!;
    expect(sent.args.p_token).toBe('tok-1');
    expect((sent.args.p_data as { id: string }).id).toBe(a.id);
    expect(calls.some((c) => c.fn === 'student_save_scenario')).toBe(true);

    await store.deleteAttempt(a.id);
    await store.flush();
    expect(calls.at(-1)).toEqual({ fn: 'student_delete_attempt', args: { p_token: 'tok-1', p_id: a.id } });
  });

  it('мұғалім оқушыны жойса (RL:token), профиль тек құрылғыда қалады', async () => {
    const { sb } = fakeRpc(() => ({ error: { message: 'RL:token' } }));
    const store = new SyncingLocalStore(`sync-${++n}`);
    store.start(sb);
    const st = makeStudent('Әлия');
    await store.saveStudent(st);
    setToken(st.id, 'tok-gone');
    await store.saveAttempt(makeAttempt(st.id, 'e02', 1));
    await store.flush();
    expect(pendingCount()).toBe(0);
    expect(tokenFor(st.id)).toBeNull();
    expect(await store.listAttempts({ studentId: st.id })).toHaveLength(1);
  });

  it('жіберу кезінде қайта сақталған зерттеу кезекте қалады', async () => {
    let store!: SyncingLocalStore;
    let st!: ReturnType<typeof makeStudent>;
    let resaved = false;
    const { sb } = fakeRpc(() => ({}));
    const slow = {
      rpc: async (fn: string, args: Record<string, unknown>) => {
        if (!resaved) {
          resaved = true;
          const a = (await store.listAttempts({ studentId: st.id }))[0];
          await store.saveAttempt({ ...a, stage: 'observe' });
        }
        return sb.rpc(fn, args);
      },
    } as unknown as SupabaseClient;
    store = new SyncingLocalStore(`sync-${++n}`);
    store.start(slow);
    st = makeStudent('Әлия');
    await store.saveStudent(st);
    setToken(st.id, 'tok-1');
    await store.saveAttempt(makeAttempt(st.id, 'e02', 1));
    await store.flush();
    expect(pendingCount()).toBe(1);
    await store.flush();
    expect(pendingCount()).toBe(0);
  });

  it('мұғалімнің бағасы, пікірі және баптауы құрылғыға келеді', async () => {
    const store = new SyncingLocalStore(`sync-${++n}`);
    const st = makeStudent('Әлия');
    await store.saveStudent(st);
    const a = makeAttempt(st.id, 'e02', 1);
    await store.saveAttempt(a);
    const sc = makeScenario(st.id);
    await store.saveScenario(sc);
    setToken(st.id, 'tok-1');
    const grade: TeacherAssessment = { attemptId: a.id, scores: { predict: 2, observe: 2, compare: 1, justify: 1, model: 0 }, comment: 'Жарайсың', assessedAt: '2026-12-18T10:00:00Z', isDemo: false };
    const { sb } = fakeRpc(() => ({
      data: { assessments: [grade, { ...grade, attemptId: 'at_someone_else' }], scenarios: [{ id: sc.id, teacherComment: 'Керемет идея' }], showExplanation: false },
    }));
    store.start(sb);
    await store.pullFeedback();
    expect(await store.getAssessment(a.id)).toMatchObject({ comment: 'Жарайсың' });
    expect(await store.getAssessment('at_someone_else')).toBeUndefined();
    expect((await store.listScenarios(st.id))[0].teacherComment).toBe('Керемет идея');
    expect((await store.getSettings()).showExplanation).toBe(false);
    expect(pendingCount()).toBe(0); // feedback is not sent back
  });
});

describe('Мұғалім: сервердегі деректер', () => {
  it('серверден жүктейді, өзгерісті алдымен серверге жазады', async () => {
    const { sb, t } = fakeTables();
    const st = makeStudent('Әлия', '8 «Б»');
    t('students').set(st.id, { id: st.id, data: st });
    const a = makeAttempt(st.id, 'e02', 1);
    t('attempts').set(a.id, { id: a.id, data: a });
    t('app_settings').set('app', { id: 'app', data: { showExplanation: false } });
    const store = new CloudTeacherStore(sb);
    await store.load();
    expect((await store.listStudents()).map((s) => s.name)).toEqual(['Әлия']);
    expect((await store.getSettings()).showExplanation).toBe(false);

    const grade: TeacherAssessment = { attemptId: a.id, scores: { predict: 2, observe: 2, compare: 2, justify: 2, model: 2 }, comment: '', assessedAt: '2026-12-18T10:00:00Z', isDemo: false };
    await store.saveAssessment(grade);
    expect(t('assessments').get(a.id)).toMatchObject({ attempt_id: a.id, data: grade });
    await store.saveSettings({ showExplanation: true, activeStudentId: st.id });
    expect(t('app_settings').get('app')!.data).toEqual({ showExplanation: true, matrixNotes: {}, lastBackupAt: null });
  });

  it('сервер қабылдамаса, жергілікті көшірме де өзгермейді', async () => {
    let down = false;
    const { sb } = fakeTables(() => down);
    const store = new CloudTeacherStore(sb);
    await store.load();
    down = true;
    await expect(store.saveStudent(makeStudent('Әлия'))).rejects.toThrow('Failed to fetch');
    expect(await store.listStudents()).toEqual([]);
  });

  it('мұғалім деректері браузердің IndexedDB-сіне жазылмайды', async () => {
    const { sb } = fakeTables();
    const store = new CloudTeacherStore(sb);
    await store.load();
    await store.saveStudent(makeStudent('Әлия'));
    const names = (await indexedDB.databases()).map((d) => d.name);
    expect(names).not.toContain('reaction-lab-cloud');
  });
});
