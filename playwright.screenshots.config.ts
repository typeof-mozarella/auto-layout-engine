import { defineConfig, devices } from '@playwright/test';

// npm run screenshots: README images from the sandbox, written to docs/img
export default defineConfig({
  testDir: 'scripts',
  testMatch: 'screenshots.spec.ts',
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:4173',
    viewport: { width: 1280, height: 760 },
  },
  webServer: {
    command: 'npm run build:sandbox && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    // a preview that's already running (npm run preview) is fine locally
    reuseExistingServer: !process.env.CI,
  },
});
