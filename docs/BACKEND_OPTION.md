# Backend

**Implemented:** server mode with Supabase. Setup: [SUPABASE_SETUP.md](SUPABASE_SETUP.md). Schema and security rules: [`supabase/schema.sql`](../supabase/schema.sql).

How it maps onto the app:

- Every read and write already went through the `DataStore` interface (`src/data/DataStore.ts`). Server mode adds two implementations, chosen once at start-up in `src/data/store.ts`:
  - `CloudTeacherStore` (`src/cloud/teacherStore.ts`): the signed-in teacher. It loads the server data into an **in-memory** database and writes each change to the server first.
  - `SyncingLocalStore` (`src/cloud/studentSync.ts`): student devices. Work is stored locally (offline-first) and queued. The queue is sent through the `student_*` Postgres functions, which accept only the student's own records, keep a locked prediction locked, and never return other students' data.
- Teacher login: Supabase Auth, username + password. The admin account is created by `scripts/create-teacher.mjs`. Other teachers are created only by the admin through `api/teachers.js` (a Vercel function holding the secret key server-side). Row-level security grants table access only to users in `public.teachers`, and all teachers share the data.
- Students: name + class code (`student_join`). Each device gets its own token. No e-mail or password for children.

The original design notes follow. They describe a fuller version, with several teachers and per-student logins, that was not needed.

## Recommended design

| Need | Suggested solution |
|---|---|
| Hosting + database + auth | **Supabase** (Postgres, Auth, Row Level Security; generous free tier). Firebase (Firestore + Auth) is an equivalent alternative. |
| Teacher accounts | E-mail login (magic link) for teachers only. |
| Student access | Teacher creates a class and gets a join code. Students join with the code and a pseudonym (no e-mail, no personal data required). |
| Access rules | RLS: a student reads and writes only their own rows. A teacher reads all rows of their classes. Only the teacher writes assessments. |
| Locked predictions | Enforce on the server too: a database trigger rejects updates to `prediction` once `locked_at` is set. This mirrors `LockedPredictionError`. |
| Offline | Keep `DexieStore` as a local cache. An `ApiDataStore` writes locally first, queues changes and syncs when online (last-writer-wins per attempt, except locked predictions). |

## Tables (sketch)

```
classes(id, teacher_id, name, join_code, created_at)
students(id, class_id, display_name, auth_user_id, created_at)
attempts(id, student_id, experiment_id, attempt_no, period, stage,
         prediction jsonb, locked_at, observation jsonb, comparison jsonb,
         justification jsonb, self_check jsonb, created_at, updated_at, completed_at)
assessments(attempt_id pk, teacher_id, scores jsonb, comment, assessed_at)
scenarios(id, student_id, payload jsonb, status, teacher_comment, updated_at)
```

The JSON export format (`src/lib/exchange.ts`, `schemaVersion: 1`) maps one-to-one onto these tables. It can be used to migrate existing local data.

## Privacy checklist before going online

- Get consent from the school and the parents. Store only first name + initial, or pseudonyms.
- Choose a data region and write down who can see what.
- Add a way to delete a student's data on request. The local version already has this.
- Keep the «Модельдік деректер» and demo-data labels. Never show demo data as real results.
