import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://localhost:3001',
    httpCredentials: { username: 'admin', password: 'e2epassword' },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'ADMIN_USER=admin ADMIN_PASS=e2epassword PORT=3001 DB_PATH=./data/e2e-test.db node src/index.js',
    url: 'http://localhost:3001/api/health',
    reuseExistingServer: !process.env.CI,
  },
})
