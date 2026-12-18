import { defineConfig, devices } from '@playwright/test';

/**
 * Server-mode E2E: the app built with Supabase settings, talking to a local stand-in for Supabase
 * (tests/e2e-cloud/mock-supabase.mjs: real Postgres via PGlite running supabase/schema.sql).
 */
export default defineConfig({
  testDir: './tests/e2e-cloud',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  globalSetup: './tests/e2e-cloud/global-setup.ts',
  use: {
    baseURL: 'http://localhost:4176/',
    viewport: { width: 1440, height: 900 },
    locale: 'kk-KZ',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
  webServer: [
    { command: 'node tests/e2e-cloud/mock-supabase.mjs 54329', url: 'http://localhost:54329/__reset', reuseExistingServer: false, timeout: 60_000 },
    { command: 'node tests/e2e-cloud/serve-app.mjs', url: 'http://localhost:4176/', reuseExistingServer: false, timeout: 180_000 },
  ],
});
