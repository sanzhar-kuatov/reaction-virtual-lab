# «Реакцияға дейін ойлан» — виртуалды химия зертханасы

> **Болжа → Бақыла → Салыстыр → Негізде.** Ойланбай көрілген тәжірибе — жай анимация. Болжаммен көрілген тәжірибе — зерттеу.

An offline-capable web app for Grade 8 chemistry. The whole interface is in Kazakh. Every virtual experiment starts with the student's own prediction, reason and confidence. The model unlocks only after the prediction is locked. The student then compares the result with the locked prediction and justifies the conclusion with a chemical law.

Methodology and content: **Биболатова Салтанат Нуралиевна**, №228 Жалпы білім беретін мектеп, Алматы қаласы, Түрксіб ауданы. Prepared for «Педагогикалық идеялар фестивалі» («Шеберлік палитрасы»).

## Features

- **Four-stage workflow for all 12 experiments** (4 modules). The model is not mounted until the prediction (option(s) + «Өйткені …» + confidence 1–3) is locked. A locked prediction can never be changed (enforced in the data layer). A wrong prediction is never penalised.
- **12 distinct interactive simulations** with instruments, measurement tables and graphs. All numbers are labelled «Модельдік деректер» (see [docs/SIMULATION_ASSUMPTIONS.md](docs/SIMULATION_ASSUMPTIONS.md)). №3, №4 and №7 are marked virtual / teacher demonstration only.
- **Student**: local profiles, autosave and resume at the same stage, «Қайта зерттеу» (a new attempt never overwrites the old one), self-check, «Ғылыми түсіндірме» after «Негізде» (teacher can switch it off), printable report (browser → Save as PDF), JSON export for the teacher.
- **Teacher area** (Мұғалім кабинеті):
  - **Болжам сенімділігі матрицасы**, using the rule from the source. Filters: experiment, class, period, prediction part, first or latest attempt. Clickable student lists, common confident-wrong answers and a note field.
  - 5-criterion rubric (0/1/2, max 10, three level labels). Completeness-only suggestions are marked «Ұсыныс».
  - Teacher key, three-period monitoring table, and CSV (Excel, UTF-8 BOM) and JSON export.
  - Multi-file JSON import that merges results from several devices. An optional local PIN.
- **Demo mode** (`#/demo`): №2 for a projector. Hall tally, a mandatory presenter prediction, the closed flask, then the open flask, then comparison and the law of conservation of mass. Fullscreen, reset and arrow-key navigation.
- **Менің сценарийім**: students design their own experiment and submit it. The teacher comments.
- **Demonstration data**: a fictional class, clearly labelled everywhere, removable in one action. It is never mixed silently into real statistics.
- **PWA**: works offline after the first visit. Installable. Fonts are bundled (Inter with full Kazakh Cyrillic). No external requests and no analytics.

## Quick start

Requires Node.js 20+ (developed with Node 22).

```bash
npm install
npm run dev        # development server → http://localhost:5173
npm run build      # type-check + production build → dist/
npm run preview    # serve the production build → http://localhost:4173
```

| Script | What it does |
|---|---|
| `npm test` | Unit and component tests (Vitest + Testing Library + fake IndexedDB) |
| `npm run e2e` | Builds, then runs the Playwright end-to-end suite against `vite preview` (port 4174) |
| `npm run e2e:only` | Runs the e2e suite against the existing `dist/` |
| `npm run typecheck` | TypeScript only |

The first time you run e2e, install the browser: `npx playwright install chromium`.

## Tests

- `tests/unit/` (32 tests):
  - engine invariants for every experiment (for example: closed flask Δm = 0; atoms conserved in №4 for all start counts; №9 pH < 7 up to extreme dilution; MnO₂ mass unchanged);
  - matrix rules;
  - rubric levels;
  - Start stays disabled until the prediction is complete, and no key text appears before the lock;
  - the locked prediction is refused by the store;
  - JSON round trip, merge and validation, and CSV escaping.
- `tests/e2e/` (25 tests):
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
  - offline reload and work.

## Data, privacy and limitations

- **All data lives in this browser's IndexedDB**, separately for each site address. Clearing browser data deletes it. Make regular JSON backups (Мұғалім кабинеті → Деректер). The app shows the date of the last backup.
- **This is not an authentication system.** Anyone using the same browser profile can see all profiles and the teacher area. The teacher PIN only hides keys from students at a glance. Use separate devices or browser profiles when that matters. For a real multi-user setup see [docs/BACKEND_OPTION.md](docs/BACKEND_OPTION.md).
- Exported JSON and CSV files contain student names. Store them carefully.
- Statistics (matrix, monitoring) are computed **only from records in this browser**. The app contains no real student results. The bundled demo class is fictional and labelled as such.
- Simulations are teaching models, not laboratory instructions. See [docs/SIMULATION_ASSUMPTIONS.md](docs/SIMULATION_ASSUMPTIONS.md).

## Deployment

`dist/` is a static site with hash routing and relative paths: Netlify Drop, Vercel, Cloudflare Pages, GitHub Pages or any static server. Step-by-step instructions are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Project structure

```
src/
  app/            layout, routing context, profile dialog
  components/     UI kit (ui.tsx), logo, lab equipment SVG (lab/equipment.tsx)
  content/        experiments, teacher keys, modules, methodology texts (rubric, matrix, rules)
  data/           DataStore interface, Dexie (IndexedDB) implementation, demo seed
  features/       home, catalogue, workflow (lab), results, teacher, myScenario, about, demo
  lib/            workflow rules, diagnostics (matrix, monitoring), assessment, import/export, CSV
  sim/            engines/ (pure models), scenes/ (SVG + controls), clock, chart
tests/unit, tests/e2e
docs/           simulation assumptions, deployment, backend option
```

## Proof-reading the Kazakh text

The experiment questions, options, variables and teacher keys come from «Тәжірибе сценарийлері және болжам парағы» (sections 5 and 9). They live in `src/content/experiments.ts` and `src/content/keys.ts`. Methodology texts (stages, rubric, matrix, rules, self-check) are in `src/content/methodology.ts`. Interface labels are written inline in the components under `src/features/` and `src/components/`. They were not gathered into a single `i18n` file. The author should proof-read the interface copy before the festival.

## Open decisions (defaults used)

1. A multi-part prediction (№1, №6, №10, №12) counts as correct for the matrix only if **all** parts are correct. Single parts can be filtered separately.
2. «Ғылыми түсіндірме» is shown to students after «Негізде». The teacher can switch it off in Баптаулар. The «targeted misconception» text and the full key remain teacher-only.
3. The teacher PIN is optional and local (see limitations).

## Acknowledgements

The scenario pack suggests PhET, ChemCollective and BilimLand. These remain good external alternatives. This app's simulations are original and need no internet connection.
