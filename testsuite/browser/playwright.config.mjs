import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  outputDir: 'results',
  snapshotPathTemplate: 'tests/expected/{arg}{ext}',
  updateSnapshots: 'none',
  workers: 1, // The interface (classic / modern) is a setting of the box, so tests cannot run in parallel.
  retries: 2, // Animations and the clock can get in the way. Real differences fail every time.
  timeout: 90_000,
  reporter: [['list'], ['html', { outputFolder: 'report', open: 'never' }]],
  use: {
    viewport: { width: 1400, height: 1000 },
    locale: 'en-US',
    timezoneId: 'Europe/Berlin',
  },
});
