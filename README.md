# «Реакцияға дейін ойлан» — виртуалды химия зертханасы

> **Болжа → Бақыла → Салыстыр → Негізде.** Ойланбай көрілген тәжірибе — жай анимация. Болжаммен көрілген тәжірибе — зерттеу.

An offline-capable web app for Grade 8 chemistry. The interface is in Kazakh (default) and Russian (switch «ҚАЗ / РУС» in the header). Every virtual experiment starts with the student's own prediction, reason and confidence. The model unlocks only after the prediction is locked. The student then compares the result with the locked prediction and justifies the conclusion with a chemical law.

Methodology and content: **Биболатова Салтанат Нуралиевна**, №228 Жалпы білім беретін мектеп, Алматы қаласы, Түрксіб ауданы. Prepared for «Педагогикалық идеялар фестивалі» («Шеберлік палитрасы»).

## Features

- **Four-stage workflow for all 12 experiments** (4 modules). The model is not mounted until the prediction (option(s) + «Өйткені …» + confidence 1–3) is locked. A locked prediction can never be changed (enforced in the data layer). A wrong prediction is never penalised.
- **12 distinct interactive simulations** with instruments, measurement tables and graphs. All numbers are labelled «Модельдік деректер» (see [docs/SIMULATION_ASSUMPTIONS.md](docs/SIMULATION_ASSUMPTIONS.md)). №3, №4 and №7 are marked virtual / teacher demonstration only.
- **Student**: local profiles, autosave and resume at the same stage, «Қайта зерттеу» (a new attempt never overwrites the old one), self-check, «Ғылыми түсіндірме» after «Негізде» (teacher can switch it off), printable report (browser → Save as PDF), JSON export for the teacher.
- **Teacher area** (Мұғалім кабинеті):
  - **Болжам сенімділігі матрицасы**, using the rule from the source. Filters: experiment, class, period, prediction part, first or latest attempt. Clickable student lists, common confident-wrong answers and a note field.
  - 5-criterion rubric (0/1/2, max 10, three level labels). Completeness-only suggestions are marked «Ұсыныс».
  - Teacher key, three-period monitoring table, and CSV (Excel, UTF-8 BOM) and JSON export.
  - Multi-file JSON import that merges results from several devices.
  - **Password-protected.** Only the teacher can open the area (see «Two ways to run it» below).
- **Server mode (optional, Supabase)**: teacher accounts (username + password) that work from any device. Nobody registers on the site: the admin creates the accounts; students join a class with a code and their work is uploaded automatically, while still working offline. Setup: [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md).
- **Demo mode** (`#/demo`): №2 for a projector. Hall tally, a mandatory presenter prediction, the closed flask, then the open flask, then comparison and the law of conservation of mass. Fullscreen, reset and arrow-key navigation.
- **Менің сценарийім**: students design their own experiment and submit it. The teacher comments.
- **Demonstration data**: a fictional class, clearly labelled everywhere, removable in one action. It is never mixed silently into real statistics.
- **Two languages**: Kazakh and Russian. The choice is remembered on the device. Switching saves any unsaved work first, then reloads the page.
- **PWA**: works offline after the first visit. Installable. Fonts are bundled (Inter with full Kazakh Cyrillic). No external requests and no analytics.

## Quick start

Requires Node.js 20+ (developed with Node 22).

```bash
npm install
npm run dev        # development server → http://localhost:5173
npm run build      # type-check + production build → dist/
npm run preview    # serve the production build → http://localhost:4173
```

| Script              | What it does                                                                         |
| ------------------- | ------------------------------------------------------------------------------------ |
| `npm test`          | Unit and component tests (Vitest + Testing Library + fake IndexedDB)                 |
| `npm run e2e`       | Builds, then runs the Playwright end-to-end suite against `vite preview` (port 4174) |
| `npm run e2e:only`  | Runs the e2e suite against the existing `dist/`                                      |
| `npm run e2e:cloud` | Server-mode e2e: builds with Supabase settings and runs against a local stand-in     |
| `npm run typecheck` | TypeScript only                                                                      |

The first time you run e2e, install the browser: `npx playwright install chromium`.

## Tests

- `tests/unit/` (58 tests):
  - engine invariants for every experiment (for example: closed flask Δm = 0; atoms conserved in №4 for all start counts; №9 pH < 7 up to extreme dilution; MnO₂ mass unchanged);
  - matrix rules;
  - rubric levels;
  - Start stays disabled until the prediction is complete, and no key text appears before the lock;
  - the locked prediction is refused by the store;
  - JSON round trip, merge and validation, and CSV escaping;
  - teacher password hashing, recovery code and validation;
  - i18n: every Kazakh string in `src/` goes through `tr()`, has a Russian translation with matching `{0}` placeholders, and no Russian entry is stale;
  - `supabase/schema.sql` on real Postgres (PGlite): anonymous users cannot read any table; a signed-in non-teacher sees nothing; students change only their own records; a locked prediction, the period and teacher comments cannot be overwritten; feedback returns only the device's own grades;
  - server-mode client: the upload queue keeps work while offline and re-sends work changed during an upload; grades come back; the teacher's store writes to the server first and keeps nothing in browser storage.
- `tests/e2e/` (28 tests):
  - each of the 12 experiments completed through all four stages;
  - gating;
  - reload resumes the attempt;
  - a second attempt keeps the first;
  - profiles are isolated;
  - a teacher score appears in the report;
  - matrix counts;
  - JSON export → delete all → import;
  - CSV;
  - demo-data removal;
  - demo mode;
  - axe accessibility scan (no serious or critical violations) on every page and every teacher tab;
  - Kazakh font check;
  - no horizontal scrolling at 375/768/1280 px;
  - offline reload and work;
  - the teacher area cannot be opened without the password: setup validation, locking on exit, a new tab asks again, 5 wrong attempts lock it, the recovery code resets it;
  - switching to Russian and back keeps an unfinished prediction.
- `tests/e2e-cloud/` (5 tests, `npm run e2e:cloud`): the app built in server mode against `mock-supabase.mjs`, a local stand-in that runs the real `schema.sql` on PGlite and answers the Supabase HTTP calls the app uses. The teacher account is created with the real setup script. The tests cover:
  - wrong password refused, class and code created;
  - only the admin creates, resets and deletes teacher accounts (through the real `api/teachers.js`); a teacher gets 403 when calling it, and an anonymous caller gets 401;
  - a student joins and their work reaches the teacher on another device;
  - the grade returns to the student;
  - a student's browser gets «permission denied» from the tables;
  - offline work uploads later;
  - signing out leaves no session behind;
  - axe scans of the new screens.

  The stand-in is not Supabase itself: check the first real setup by hand (docs/SUPABASE_SETUP.md, step 6).

## Data, privacy and limitations

### Two ways to run it

- **Local mode (default, no setup).** Everything stays in each browser, and the teacher area has a local password (below). Good for a single classroom computer or the festival demo.
- **Server mode (Supabase).** Turned on by two settings in Vercel. Teachers sign in with a username and password from any device (accounts created only by the admin), students join with a class code, and the server enforces who sees what. See [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md). In this mode the local password screen is not used. The teacher's class data is held only in the page's memory, and the session ends when the tab is closed or after 30 minutes idle. Student devices keep their own work locally, upload it, and never receive other students' data.

### Local mode

- **All data lives in this browser's IndexedDB**, separately for each site address. Clearing browser data deletes it. Make regular JSON backups (Мұғалім кабинеті → Деректер). The app shows the date of the last backup.
- **Teacher password.** The first time anyone opens Мұғалім кабинеті on a device, it asks to _set_ a password. **The teacher should do this before students use the device**, otherwise a student could set it first. After that:
  - the area opens only with the password (PBKDF2-SHA-256, 210 000 iterations, random salt; only the hash is stored);
  - a one-time **recovery code** is shown once at setup. Write it down: it is the only way back in if the password is forgotten;
  - 5 wrong attempts lock the form for 5 minutes;
  - the session ends after 30 minutes of inactivity, when the tab is closed, or with «Режимнен шығу»;
  - the password can be changed in Баптаулар (a new recovery code is issued). «Барлығын жою» keeps the password.
- **Limits of the password.** It is device-level protection for a classroom, not a server login. The data itself sits unencrypted in this browser's IndexedDB. Someone with developer tools, or who clears the site's data (which also deletes all results), can get around it. Student profiles are not password-protected: anyone at the device can switch profile. For a real server login, use server mode.

### Both modes
- Exported JSON and CSV files contain student names. Store them carefully.
- Statistics (matrix, monitoring) are computed **only from real records** (this browser, or the server in server mode). The app contains no real student results. The bundled demo class is fictional and labelled as such.
- Simulations are teaching models, not laboratory instructions. See [docs/SIMULATION_ASSUMPTIONS.md](docs/SIMULATION_ASSUMPTIONS.md).

## Deployment

`dist/` is a static site with hash routing and relative paths: Netlify Drop, Vercel, Cloudflare Pages, GitHub Pages or any static server. Step-by-step instructions are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Project structure

```
src/
  app/            layout, routing context, profile dialog
  components/     UI kit (ui.tsx), logo, lab equipment SVG (lab/equipment.tsx)
  content/        experiments, teacher keys, modules, methodology texts (rubric, matrix, rules)
  i18n/           tr(), language switch, Russian dictionaries (ru/)
  data/           DataStore interface, Dexie (IndexedDB) implementation, store selection, demo seed
  cloud/          server mode: Supabase client, teacher store (server → memory), student upload queue
  features/       home, catalogue, workflow (lab), results, teacher, myScenario, about, demo
  lib/            workflow rules, diagnostics (matrix, monitoring), assessment, import/export, CSV
  sim/            engines/ (pure models), scenes/ (SVG + controls), clock, chart
supabase/         schema.sql (tables, row-level security, student functions)
api/              teachers.js (Vercel function: admin-only teacher accounts)
scripts/          create-teacher.mjs (admin account), gen-icons.mjs
tests/unit, tests/e2e, tests/e2e-cloud
docs/             simulation assumptions, deployment, Supabase setup, backend notes
```

## Languages and proof-reading

The experiment questions, options, variables and teacher keys come from «Тәжірибе сценарийлері және болжам парағы» (sections 5 and 9). They live in `src/content/experiments.ts` and `src/content/keys.ts`. Methodology texts (stages, rubric, matrix, rules, self-check) are in `src/content/methodology.ts`. Kazakh interface labels are written inline in the components, wrapped in `tr("…")`.

**Russian** lives in `src/i18n/`:

- `index.ts`: `tr()`, `trValue()`, language choice (localStorage key `reaction-lab.lang`), `LOCALE` for dates and numbers.
- `ru/content.ts`: experiments, keys and methodology.
- `ru/ui.ts`: interface labels.

Each entry is keyed by a short hash of the Kazakh text, with the Kazakh original in a comment above it. If a Kazakh text is edited, `npm test` names the entry that needs a new translation. Russian uses option letters А/Б/В/Г where Kazakh uses А/Ә/Б/В. Data the student typed is never translated.

The Russian translation was produced for this project, not by a professional translator. **A Russian-speaking chemistry teacher should proof-read `src/i18n/ru/` before it is used in class**, and the author should proof-read the Kazakh copy before the festival.

## Open decisions (defaults used)

1. A multi-part prediction (№1, №6, №10, №12) counts as correct for the matrix only if **all** parts are correct. Single parts can be filtered separately.
2. «Ғылыми түсіндірме» is shown to students after «Негізде». The teacher can switch it off in Баптаулар. The «targeted misconception» text and the full key remain teacher-only.
3. Local mode: the teacher area is password-protected on each device. Server mode: teacher accounts created by the admin, valid on all devices. Students identify themselves by name and class code, without passwords.

## Acknowledgements

The scenario pack suggests PhET, ChemCollective and BilimLand. These remain good external alternatives. This app's simulations are original and need no internet connection.

WB99-Z3NM-MJNA-5BMP
