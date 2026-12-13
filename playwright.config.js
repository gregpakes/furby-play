import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  use: {
    baseURL: 'http://127.0.0.1:8794',
    viewport: { width: 1024, height: 768 },
    hasTouch: true
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } }
  ],
  webServer: {
    command: 'npx wrangler d1 migrations apply SAVES --local --persist-to .wrangler/playwright && npm run dev -- --port 8794 --persist-to .wrangler/playwright',
    url: 'http://127.0.0.1:8794',
    timeout: 60000
  }
});
