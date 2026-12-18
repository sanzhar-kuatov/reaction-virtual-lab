// @vitest-environment node
/**
 * Runs supabase/schema.sql on a real Postgres (PGlite, in-process) with a minimal stand-in for
 * Supabase's auth schema and roles, and checks the security rules: students can only add or change
 * their own records through the student_* functions; only a listed teacher can read the tables.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';

const TEACHER = '11111111-1111-1111-1111-111111111111';
const OTHER_USER = '22222222-2222-2222-2222-222222222222';
let db: PGlite;

const AUTH_STUB = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  grant usage on schema auth to anon, authenticated;
  grant usage on schema public to anon, authenticated;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant execute on function auth.uid() to anon, authenticated;
`;

async function as<T>(role: 'anon' | 'teacher' | 'other', fn: () => Promise<T>): Promise<T> {
  const sub = role === 'teacher' ? TEACHER : role === 'other' ? OTHER_USER : '';
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${sub}', false); set role ${role === 'anon' ? 'anon' : 'authenticated'};`);
  try {
    return await fn();
  } finally {
    await db.exec('reset role;');
  }
}
const q = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows;
const fails = async (p: Promise<unknown>, msg: RegExp) => {
  await expect(p).rejects.toThrow(msg);
};

const attempt = (id: string, studentId: string, extra: Record<string, unknown> = {}) => ({
  id, studentId, experimentId: 'e02', period: null, isDemo: false,
  prediction: { answers: { main: 'a' }, reasoning: 'себебі', ownWords: '', confidence: 2, lockedAt: null },
  ...extra,
});

let classId: string;
let s1: { studentId: string; token: string };
let s2: { studentId: string; token: string };

beforeAll(async () => {
  db = new PGlite();
  await db.exec(AUTH_STUB);
  await db.exec(readFileSync(join(__dirname, '../../supabase/schema.sql'), 'utf8'));
  await db.exec(`insert into auth.users values ('${TEACHER}'), ('${OTHER_USER}'); insert into public.teachers values ('${TEACHER}');`);
  classId = (await q<{ id: string }>(`insert into public.classes (name, code) values ('8 «Б»', 'K7Q4PX') returning id`))[0].id;
}, 60_000);

describe('supabase/schema.sql', () => {
  it('re-running the schema is safe', async () => {
    await db.exec(readFileSync(join(__dirname, '../../supabase/schema.sql'), 'utf8'));
  });

  it('a student joins with a class code; wrong code or empty name is refused', async () => {
    await as('anon', async () => {
      await fails(q(`select public.student_join('NOPE00', 'Айгерім')`), /RL:code/);
      await fails(q(`select public.student_join('K7Q4PX', ' ')`), /RL:name/);
      s1 = (await q<{ r: { studentId: string; token: string; classGroup: string } }>(`select public.student_join(' k7q4px ', 'Айгерім  Сәрсен') r`))[0].r;
      expect((s1 as unknown as { classGroup: string }).classGroup).toBe('8 «Б»');
      s2 = (await q<{ r: { studentId: string; token: string } }>(`select public.student_join('K7Q4PX', 'Диас Нұрлан') r`))[0].r;
      // Same name on another device → same student, new token
      const again = (await q<{ r: { studentId: string; token: string; name: string } }>(`select public.student_join('K7Q4PX', 'айгерім сәрсен') r`))[0].r;
      expect(again.studentId).toBe(s1.studentId);
      expect(again.token).not.toBe(s1.token);
      expect(again.name).toBe('Айгерім Сәрсен');
    });
  });

  it('anonymous users cannot read or write any table directly', async () => {
    await as('anon', async () => {
      for (const t of ['students', 'attempts', 'assessments', 'scenarios', 'classes', 'device_tokens', 'teachers', 'app_settings']) {
        await fails(q(`select * from public.${t}`), /permission denied/);
      }
      await fails(q(`insert into public.classes (name, code) values ('x', 'ABCD12')`), /permission denied/);
    });
  });

  it('a signed-in user who is not the teacher sees nothing and cannot write', async () => {
    await as('other', async () => {
      expect(await q(`select * from public.students`)).toEqual([]);
      expect(await q(`select * from public.classes`)).toEqual([]);
      await fails(q(`insert into public.classes (name, code) values ('x', 'ABCD12')`), /row-level security/);
      expect((await q<{ t: boolean }>(`select public.is_teacher() t`))[0].t).toBe(false);
      expect((await q<{ t: boolean }>(`select public.is_admin() t`))[0].t).toBe(false);
    });
  });

  it('students save only their own attempts; a locked prediction and the period cannot be changed', async () => {
    await as('anon', async () => {
      const a = attempt('at_1', s1.studentId);
      await q(`select public.student_save_attempt($1, $2)`, [s1.token, a]);
      const locked = { ...a.prediction, lockedAt: '2026-12-18T10:00:00.000Z' };
      await q(`select public.student_save_attempt($1, $2)`, [s1.token, { ...a, prediction: locked }]);
      // Try to rewrite the locked prediction and set a period
      await q(`select public.student_save_attempt($1, $2)`, [s1.token, { ...a, period: 'final', stage: 'done', prediction: { ...locked, answers: { main: 'b' } } }]);
      // Another student cannot overwrite or claim it
      await fails(q(`select public.student_save_attempt($1, $2)`, [s2.token, { ...a, studentId: s2.studentId }]), /RL:owner/);
      await fails(q(`select public.student_save_attempt($1, $2)`, [s2.token, attempt('at_x', s1.studentId)]), /RL:bad/);
      await fails(q(`select public.student_save_attempt($1, $2)`, ['00000000-0000-0000-0000-000000000000', a]), /RL:token/);
      // Delete by someone else does nothing
      await q(`select public.student_delete_attempt($1, 'at_1')`, [s2.token]);
    });
    await as('teacher', async () => {
      const row = (await q<{ data: Record<string, unknown> & { prediction: { answers: { main: string } } } }>(`select data from public.attempts where id = 'at_1'`))[0];
      expect(row.data.prediction.answers.main).toBe('a');
      expect(row.data.period).toBeNull();
      expect(row.data.stage).toBe('done');
      // The teacher sets the period; the student's next save keeps it
      await q(`update public.attempts set data = jsonb_set(data, '{period}', '"mid"') where id = 'at_1'`);
    });
    await as('anon', async () => {
      await q(`select public.student_save_attempt($1, $2)`, [s1.token, { ...attempt('at_1', s1.studentId), period: null }]);
    });
    await as('teacher', async () => {
      expect((await q<{ p: string }>(`select data->>'period' p from public.attempts where id = 'at_1'`))[0].p).toBe('mid');
    });
  });

  it('feedback returns only this device’s grades and comments', async () => {
    await as('anon', async () => {
      await q(`select public.student_save_attempt($1, $2)`, [s2.token, attempt('at_2', s2.studentId)]);
      await q(`select public.student_save_scenario($1, $2)`, [s1.token, { id: 'sc_1', studentId: s1.studentId, title: 'Менің', teacherComment: 'өзім жаздым' }]);
    });
    await as('teacher', async () => {
      await q(`insert into public.assessments (attempt_id, data) values ('at_1', '{"attemptId":"at_1","comment":"Жақсы"}'), ('at_2', '{"attemptId":"at_2","comment":"Басқа"}')`);
      await q(`update public.scenarios set data = jsonb_set(data, '{teacherComment}', '"Керемет"') where id = 'sc_1'`);
      await q(`update public.app_settings set data = '{"showExplanation": false}'`);
    });
    await as('anon', async () => {
      // A student's resubmission does not erase the teacher's comment
      await q(`select public.student_save_scenario($1, $2)`, [s1.token, { id: 'sc_1', studentId: s1.studentId, title: 'Өзгертілді', teacherComment: '' }]);
      const f = (await q<{ f: { assessments: { comment: string }[]; scenarios: { teacherComment: string }[]; showExplanation: boolean } }>(`select public.student_feedback($1) f`, [s1.token]))[0].f;
      expect(f.assessments.map((x) => x.comment)).toEqual(['Жақсы']);
      expect(f.scenarios).toEqual([{ id: 'sc_1', teacherComment: 'Керемет' }]);
      expect(f.showExplanation).toBe(false);
    });
  });

  it('only an admin teacher is admin; teachers cannot read or change the teachers list directly', async () => {
    await as('teacher', async () => {
      expect((await q<{ t: boolean }>(`select public.is_admin() t`))[0].t).toBe(false);
      await fails(q(`select * from public.teachers`), /permission denied/);
      await fails(q(`update public.teachers set is_admin = true`), /permission denied/);
    });
    await db.exec(`update public.teachers set is_admin = true where user_id = '${TEACHER}'`);
    await as('teacher', async () => {
      expect((await q<{ t: boolean }>(`select public.is_admin() t`))[0].t).toBe(true);
    });
    await as('anon', async () => {
      await fails(q(`select public.is_admin()`), /permission denied/);
    });
  });

  it('the teacher reads everything; deleting a student removes their records and tokens', async () => {
    await as('teacher', async () => {
      expect((await q(`select * from public.students`)).length).toBe(2);
      await q(`delete from public.students where id = $1`, [s2.studentId]);
      expect(await q(`select * from public.attempts where id = 'at_2'`)).toEqual([]);
      expect(await q(`select * from public.assessments where attempt_id = 'at_2'`)).toEqual([]);
    });
    await as('anon', async () => {
      await fails(q(`select public.student_feedback($1)`, [s2.token]), /RL:token/);
    });
    expect(classId).toBeTruthy();
  });
});
