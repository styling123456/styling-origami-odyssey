import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  timeout: 45_000,
  use: { baseURL: 'http://127.0.0.1:4196', channel: process.env.CHROME_CHANNEL || undefined },
  webServer: { command: 'node server.mjs', url: 'http://127.0.0.1:4196', env: { PORT: '4196', HOST: '127.0.0.1' }, reuseExistingServer: false }
});
