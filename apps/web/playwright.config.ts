import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  workers: 2,
  use: { baseURL: 'http://127.0.0.1:3100', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 } } },
  ],
  webServer: [
    {
      command: 'node --import tsx tests/fixtures/api.ts',
      url: 'http://127.0.0.1:18000/health/ready',
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'npm run dev -- --port 3100',
      env: {
        EVENTHUB_DIST_DIR: '.next-e2e',
        API_INTERNAL_URL: 'http://127.0.0.1:18000',
        PUBLIC_WEB_URL: 'http://127.0.0.1:3100',
      },
      url: 'http://127.0.0.1:3100/preview',
      reuseExistingServer: !process.env.CI,
      timeout: 120000,
    },
  ],
})
