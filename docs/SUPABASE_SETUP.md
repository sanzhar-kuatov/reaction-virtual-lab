# Server mode with Supabase: setup

Server mode gives you:

- **Teacher accounts with a username and password** that open Мұғалім кабинеті **from any device**. Nobody can register on the site. **You (the admin) create your own account with a script**, then add every other teacher yourself in Мұғалім кабинеті → **Мұғалімдер**. All teachers see the school's shared data. Class data is kept on the server, never in a teacher's browser storage.
- **Students join with their name and a class code.** Their work is saved on their own device first, so it still works offline, and it is uploaded automatically. Grades and comments come back to them.
- **Students cannot open the teacher area or read anyone's data**, even with the browser's developer tools. The server checks every request (Postgres row-level security).

Without the two settings in step 4, the app keeps working exactly as before: everything stays in each browser, with the local teacher password.

It takes about 15 minutes. You need a free Supabase account and access to your Vercel project.

---

## 1. Create the Supabase project

1. Go to <https://supabase.com>, sign up and click **New project**.
2. Choose a name (e.g. `reaction-lab`), set a database password (store it safely; the app does not need it), pick a region close to Kazakhstan (e.g. *Central EU (Frankfurt)*), and create the project.
3. Wait until the project is ready (1–2 minutes).

## 2. Create the tables and security rules

1. In the project, open **SQL Editor → New query**.
2. Open [`supabase/schema.sql`](../supabase/schema.sql) from this repository, copy **all** of it, paste it into the editor and click **Run**.
3. You should see "Success. No rows returned". The script is safe to run again later, for example after an update.

## 3. Turn off public sign-ups (recommended)

**Authentication → Sign In / Providers**: switch off **Allow new users to sign up**. Teacher accounts are created only by you (step 5 and Мұғалімдер), so nobody needs to sign up.

Even with sign-ups left on, a stranger who registers gets no access: only accounts listed in the `teachers` table can read data, and only the admin can add to it.

## 4. Connect the website (Vercel)

1. In Supabase open **Project Settings → API Keys** (or **Connect**) and copy:
   - the **Project URL**, e.g. `https://abcd1234.supabase.co`;
   - the **publishable** key (`sb_publishable_…`), or the legacy **anon public** key. This key is meant to be public: it only allows what `schema.sql` permits.
2. In Vercel open your project → **Settings → Environment Variables** and add, for *Production* (and *Preview* if you use it):

   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | the Project URL |
   | `VITE_SUPABASE_ANON_KEY` | the publishable / anon key |

3. Add two more variables. These are **server-only**: they are used by the small server function `api/teachers.js`, which lets the admin create teacher accounts. Mark them **Sensitive**, and **do not** give them a `VITE_` prefix, because a `VITE_` variable would be published inside the website:

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | the Project URL (same as above) |
   | `SUPABASE_SERVICE_ROLE_KEY` | the **secret** key (`sb_secret_…`), or the legacy **service_role** key |

   The function only works for a signed-in admin. The browser never sees this key.
4. **Redeploy**: Deployments → the latest deployment → ⋯ → **Redeploy**. The settings take effect only after a new build.

For local development, put the same two lines in a file called `.env.local` (see `.env.example`). It is ignored by git.

## 5. Create your admin account

This runs once, on your own computer, from the project folder. It needs the same **secret** key.

> ⚠️ The secret key can read and change everything. It belongs only in the server-only Vercel variable above and in this terminal command. Never put it in a `VITE_` variable, in a file in the repository, or in a chat.

Windows PowerShell:

```powershell
$env:SUPABASE_URL = "https://abcd1234.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY = "sb_secret_..."
node scripts/create-teacher.mjs sanzhar
```

macOS / Linux / Git Bash:

```bash
SUPABASE_URL=https://abcd1234.supabase.co SUPABASE_SERVICE_ROLE_KEY=sb_secret_... node scripts/create-teacher.mjs sanzhar
```

`sanzhar` is your username: Latin letters, digits, `.`, `-`, `_`. The script asks for the password twice (at least 8 characters). It is not shown while you type. The account it creates is the **admin**.

Then open the site → **Мұғалім кабинеті** and sign in with that username and password.

### Adding teachers

Signed in as admin: Мұғалім кабинеті → **Мұғалімдер** → **Жаңа мұғалім**. Enter a username (e.g. `saltanat`) and a first password, click **Тіркелгі құру**, then give both to the teacher in person. In the same list you can set a new password for a teacher or delete their account. Students' data and grades stay.

- Teachers sign in with **username + password**, see all classes and results, and can change their own password in Баптаулар. They cannot see the Мұғалімдер tab or create accounts.
- The admin account cannot be deleted from the site.
- **Admin forgot the password**: run the script again with the same username. It sets a new password.
- The script always makes the given username an admin. Run it only for accounts that should be admins.

## 6. First lesson

1. Teacher: Мұғалім кабинеті → **Оқушылар** → **Сыныптар және қосылу кодтары** → enter `8 «Б»` → **Сынып құру**. A code such as `WZQVVP` appears. Write it on the board.
2. Each student, on their own device: **Профиль таңдау** → their name + the code → **Сыныпқа қосылу**. They need the internet once to join. After that they can work offline, and their work is sent when the connection returns.
3. The teacher sees the results in the cabinet. Press **Жаңарту** to load the latest work.
4. To move old results from the earlier local version: export JSON on the old device (Мұғалім кабинеті → Деректер → Толық JSON көшірме), then import it while signed in. Imported data is written to the server.

## How it is protected

| Who | Can do |
|---|---|
| Anyone on the internet (with the public key) | Join a class **if they know its code**; upload, change or delete **only the work their own device uploaded**; read grades **only for that work**. Nothing else: the tables are not readable. |
| A signed-in user who is not in `teachers` | Nothing. |
| A teacher | Read and change the school's data: students, results, grades, classes, settings. Cannot create or change teacher accounts. |
| The admin | Everything a teacher can, plus create teacher accounts, reset their passwords and delete them (through `api/teachers.js`, which checks the admin's sign-in on every request). |

The server also enforces the method: once a prediction is locked, a student cannot change it, even by calling the server directly. A student can never change the assessment period or the teacher's comments.

All of this is tested on real Postgres: `tests/unit/supabase-schema.test.ts`, and `npm run e2e:cloud`, which runs the whole app against a local stand-in for Supabase.

## Good to know

- **Free plan pauses**: a free Supabase project is paused after about a week with no activity. Data is kept. Open the Supabase dashboard and click **Restore**. To avoid this during the school year, use the site regularly or move to a paid plan.
- **Names only**: students are stored by the name they type. A student could type a classmate's name. They would add work under that name but could not see the classmate's results. The teacher can delete wrong entries (Оқушылар → delete).
- **Same name on several devices**: a student who joins again with the same name and code (for example on a different school computer) continues as the same student. Each device sees grades only for the work it uploaded.
- **Deleting a class** removes the code, so nobody can join with it. Students and their results stay.
- **Backups**: Supabase keeps daily backups on paid plans only. On the free plan, use Деректер → Толық JSON көшірме from time to time.
- **Shared data**: every teacher can change or delete any class data, including «Барлығын жою». Create accounts only for people you trust with the whole school's results.
- **Shared computers**: the teacher's sign-in ends when the tab is closed, after 30 minutes without activity, or with «Режимнен шығу». Class data is held only in the page's memory, never in the browser's storage.
