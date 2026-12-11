import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './playwright',
  timeout: 45000,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:4203',
    launchOptions: {
      executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    },
    headless: true
  },
  webServer: {
    command: 'node ./playwright/serve-dist.mjs',
    url: 'http://127.0.0.1:4203/project/board',
    reuseExistingServer: !process.env.CI,
    timeout: 30000
  }
});
