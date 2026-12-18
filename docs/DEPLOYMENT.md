# Deployment

The app is a static site. `npm run build` writes everything to `dist/`. There is no server code, no database server and no environment variables.

- Routing uses `HashRouter` (`…/#/lab/e02`), so **no rewrite rules are needed** on any host.
- `vite.config.ts` uses `base: './'`, so `dist/` also works from a sub-folder (for example GitHub Pages `https://user.github.io/repo/`).
- A service worker (Workbox, via `vite-plugin-pwa`) pre-caches all files. After the first visit the app works offline and can be installed ("Add to home screen" / "Install app"). When a new version is deployed, users see «Қолданбаның жаңа нұсқасы дайын.» with a button to reload.

## 1. Build

```bash
npm ci          # or: npm install
npm run build   # type-check + production build → dist/
npm run preview # optional local check at http://localhost:4173
```

## 2. Choose a free host

### Netlify (simplest)
- **Netlify Drop**: open <https://app.netlify.com/drop> and drag the `dist` folder onto the page.
- **From Git**: build command `npm run build`, publish directory `dist`.

### Vercel
Import the repository. Framework preset: **Vite**. Build command `npm run build`, output directory `dist`.

### Cloudflare Pages
Create a project from the repository. Build command `npm run build`, build output directory `dist`.

### GitHub Pages
1. Push the repository to GitHub.
2. Add `.github/workflows/pages.yml`:

```yaml
name: Deploy
on: { push: { branches: [main] } }
permissions: { contents: read, pages: write, id-token: write }
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: { name: github-pages }
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm ci && npm run build
      - uses: actions/upload-pages-artifact@v3
        with: { path: dist }
      - uses: actions/deploy-pages@v4
```

3. In the repository: Settings → Pages → Source: **GitHub Actions**.

### School computer without internet
Copy the `dist` folder and serve it with any static server, for example `npx serve dist`. Or open the deployed site once while online: the service worker then keeps it available offline in that browser.

Opening `dist/index.html` directly from disk (`file://`) is **not** supported. Browsers block service workers and IndexedDB behave differently there.

## 3. After deploying

- Open the site, create a test profile, run №2, and check «Мұғалім кабинеті».
- Turn the network off (DevTools → Network → Offline) and reload: the app should still open.
- **Data is stored per browser and per site address.** Moving to a new address (for example from Netlify to GitHub Pages) starts with empty data. Export JSON from the old address first (Мұғалім кабинеті → Деректер), then import it at the new one.

## Server mode (optional)

To run with teacher accounts that work from any device and automatic upload of students' work, add these environment variables to the host (Vercel → Settings → Environment Variables), then redeploy:

- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`: public, built into the site;
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`: server-only, used by `api/teachers.js` so the admin can create teacher accounts. Never give these a `VITE_` prefix.

Full steps, including creating the database and the admin account: [SUPABASE_SETUP.md](SUPABASE_SETUP.md). Without these variables the site runs in local mode.
