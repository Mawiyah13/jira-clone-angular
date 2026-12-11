import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './playwright',
  timeout: 45000,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:4203',
    headless: true
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: {
          executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
        }
      }
    },
    {
      name: 'webkit-mobile',
      use: {
        ...devices['iPhone 13'],
        viewport: { width: 375, height: 812 }
      }
    }
  ],
  webServer: {
    command: 'node ./playwright/serve-dist.mjs',
    url: 'http://127.0.0.1:4203/project/board',
    reuseExistingServer: !process.env.CI,
    timeout: 30000
  }
});
