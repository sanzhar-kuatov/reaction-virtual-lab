# Server mode with Supabase: setup

Server mode gives you:

- **One teacher account** (login + password) that opens Мұғалім кабинеті **from any device**. Class data is kept on the server, never in the teacher's browser storage.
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

**Authentication → Sign In / Providers**: switch off **Allow new users to sign up**. The teacher account is created by the script in step 5, so nobody needs to sign up on the site.

Even with sign-ups left on, a stranger who registers gets no access: only the account listed in the `teachers` table can read data.

## 4. Connect the website (Vercel)

1. In Supabase open **Project Settings → API Keys** (or **Connect**) and copy:
   - the **Project URL**, e.g. `https://abcd1234.supabase.co`;
   - the **publishable** key (`sb_publishable_…`), or the legacy **anon public** key. This key is meant to be public: it only allows what `schema.sql` permits.
2. In Vercel open your project → **Settings → Environment Variables** and add, for *Production* (and *Preview* if you use it):

   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | the Project URL |
   | `VITE_SUPABASE_ANON_KEY` | the publishable / anon key |

3. **Redeploy**: Deployments → the latest deployment → ⋯ → **Redeploy**. The settings are built into the site, so they apply only after a new build.

For local development, put the same two lines in a file called `.env.local` (see `.env.example`). It is ignored by git.

## 5. Create the teacher account

This runs on your own computer, from the project folder. It needs the **secret** key: in Supabase **Project Settings → API Keys**, the **secret** key (`sb_secret_…`), or the legacy **service_role** key.

> ⚠️ The secret key can read and change everything. Never put it in Vercel, in a `VITE_` variable, in a file in the repository, or in a chat. Use it only in the terminal command below.

Windows PowerShell:

```powershell
$env:SUPABASE_URL = "https://abcd1234.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY = "sb_secret_..."
node scripts/create-teacher.mjs saltanat
```

macOS / Linux / Git Bash:

```bash
SUPABASE_URL=https://abcd1234.supabase.co SUPABASE_SERVICE_ROLE_KEY=sb_secret_... node scripts/create-teacher.mjs saltanat
```

Replace `saltanat` with the login you want: Latin letters, digits, `.`, `-`, `_`. The script asks for the password twice (at least 8 characters). It is not shown while you type.

Then open the site → **Мұғалім кабинеті** and sign in with that login and password.

### Forgotten password, or a different teacher

- **Reset the password**: run the same command with the same login. It sets a new password.
- **Hand the cabinet to another login**: run it with the new login and add `--replace`. The old login is deleted. Students' data stays.
- Only one teacher account can exist. The script refuses to create a second one unless `--replace` is given.
- The teacher can also change the password while signed in: Мұғалім кабинеті → Баптаулар.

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
| The teacher | Read and change everything: students, results, grades, classes, settings. |

The server also enforces the method: once a prediction is locked, a student cannot change it, even by calling the server directly. A student can never change the assessment period or the teacher's comments.

All of this is tested on real Postgres: `tests/unit/supabase-schema.test.ts`, and `npm run e2e:cloud`, which runs the whole app against a local stand-in for Supabase.

## Good to know

- **Free plan pauses**: a free Supabase project is paused after about a week with no activity. Data is kept. Open the Supabase dashboard and click **Restore**. To avoid this during the school year, use the site regularly or move to a paid plan.
- **Names only**: students are stored by the name they type. A student could type a classmate's name. They would add work under that name but could not see the classmate's results. The teacher can delete wrong entries (Оқушылар → delete).
- **Same name on several devices**: a student who joins again with the same name and code (for example on a different school computer) continues as the same student. Each device sees grades only for the work it uploaded.
- **Deleting a class** removes the code, so nobody can join with it. Students and their results stay.
- **Backups**: Supabase keeps daily backups on paid plans only. On the free plan, use Деректер → Толық JSON көшірме from time to time.
- **Shared computers**: the teacher's sign-in ends when the tab is closed, after 30 minutes without activity, or with «Режимнен шығу». Class data is held only in the page's memory, never in the browser's storage.
