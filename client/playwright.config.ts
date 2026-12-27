import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright E2E configuration for OrderFlow.
 *
 * The suite is self-contained: Playwright boots BOTH servers itself —
 *   1. the .NET API running on SQLite (no Postgres/Docker needed), and
 *   2. the Angular dev server —
 * then drives a real Chromium browser against them. The API uses the "E2E"
 * environment, which recreates a fresh, seeded SQLite database on every start,
 * so runs are deterministic. Production (Render/Postgres) is never touched.
 */

const API_PORT = 8080;
const WEB_PORT = 4200;

export default defineConfig({
  testDir: './e2e',
  // Run serially: the tests share one seeded database, and a couple of them write.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],

  webServer: [
    {
      // The API on SQLite, fresh schema + seed data on every start.
      command:
        'dotnet run --project ../src/OrderFlow.Api/OrderFlow.Api.csproj -c Release --no-launch-profile',
      url: `http://localhost:${API_PORT}/health`,
      timeout: 180_000,
      reuseExistingServer: !process.env.CI,
      stdout: 'pipe',
      stderr: 'pipe',
      env: {
        ASPNETCORE_ENVIRONMENT: 'E2E',
        ASPNETCORE_URLS: `http://localhost:${API_PORT}`,
        Database__Provider: 'Sqlite',
        ConnectionStrings__DefaultConnection: 'Data Source=orderflow-e2e.db',
      },
    },
    {
      // The Angular app (dev build points at http://localhost:8080/api).
      command: `npm run start -- --port ${WEB_PORT}`,
      url: `http://localhost:${WEB_PORT}`,
      timeout: 180_000,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
