// e2e/playwright.config.js
import { defineConfig } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

export default defineConfig({
  testDir: __dirname,
  timeout: 90000,
  expect: {
    timeout: 15000
  },
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: 'http://localhost:5179',
    headless: true,
    channel: process.env.CI ? undefined : 'chrome',
    trace: 'retain-on-failure'
  },
  webServer: [
    {
      command: 'node e2e/start-test-backend.js',
      cwd: rootDir,
      env: {
        PORT: '5099',
        CORS_ORIGIN: 'http://localhost:5179,http://127.0.0.1:5179'
      },
      url: 'http://127.0.0.1:5099/api/health',
      reuseExistingServer: false,
      timeout: 60000
    },
    {
      command: 'npm --prefix frontend run dev -- --port 5179',
      cwd: rootDir,
      env: {
        VITE_API_BASE_URL: 'http://127.0.0.1:5099/api',
        VITE_WS_URL: 'http://127.0.0.1:5099',
        VITE_HOSPITAL_TZ: 'Asia/Kolkata'
      },
      url: 'http://localhost:5179',
      reuseExistingServer: false,
      timeout: 60000
    }
  ]
});
