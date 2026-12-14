# Optional backend (not built)

The current version stores all data **locally in the browser (IndexedDB)**. This is the right choice for a festival demo, for a single classroom computer, and for students who send their results to the teacher as JSON files. It is **not** a multi-user system:

- There are no user accounts. Anyone using the same browser profile can open every student profile.
- The teacher area has a local password (PBKDF2 hash, recovery code, lockout after wrong attempts). It keeps students out in the classroom, but it is not server-side security: the data is unencrypted in the browser, and someone with developer tools or who clears the site data can get around it.
- Data from different devices is combined only by exporting and importing JSON files.

If the school wants a shared class space (each student on their own device, the teacher sees results live), a backend is needed. The code is prepared for this: every read and write goes through the `DataStore` interface (`src/data/DataStore.ts`). The current implementation is `DexieStore`.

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
