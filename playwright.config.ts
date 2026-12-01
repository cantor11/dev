import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const BASE = process.env.VITE_BASE_PATH || '/dev/';

/**
 * End-to-end suite against the production build served under the GitHub
 * Pages base path. Build first (`npm run build:pages`); CI does it in the
 * workflow. Headless Chromium has no GPU, so the 3D view is exercised through
 * its software-rendering path (classic view first, "open the 3D anyway").
 */
export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}${BASE}`,
    locale: 'es-CO',
    contextOptions: {
      reducedMotion: 'reduce',
    },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort --base=${BASE}`,
    url: `http://localhost:${PORT}${BASE}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
