import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  workers: 1,
  timeout: 30000,
  expect: { timeout: 9000 },
  failOnFlakyTests: true,
  use: {
    baseURL: 'http://localhost:5198',
    channel: process.env.CHROME_CHANNEL ?? 'chrome',
    viewport: { width: 1440, height: 900 },
    trace: 'off', actionTimeout: 9000,
  },
  webServer: {
    command: 'npm run dev -- --host localhost --port 5198 --strictPort --mode test --bypass-lock',
    url: 'http://localhost:5198',
    env: { VITE_API_BASE_URL: 'http://localhost:27100' },
    timeout: 90000,
  },
})
