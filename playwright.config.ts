import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

if (existsSync('.env.test.local')) process.loadEnvFile('.env.test.local')
const visual = process.env.VISUAL === '1'
const backend = resolve(process.env.AUDIT_SERVER_DIR || '../Ag3ntAud1t-server')
if (!visual && !existsSync(resolve(backend, 'test/e2e-server.ts'))) {
  throw new Error('Склонируйте Ag3ntAud1t-server рядом с клиентом или укажите AUDIT_SERVER_DIR в .env.test.local.')
}
const baseURL = visual ? 'http://127.0.0.1:16006' : 'http://127.0.0.1:15173'

export default defineConfig({
  testDir: './tests',
  testMatch: visual ? 'visual.spec.ts' : ['audits.spec.ts', 'auth.spec.ts'],
  workers: 1,
  use: {
    baseURL, viewport: { width: 900, height: 480 }, timezoneId: 'UTC',
    reducedMotion: 'reduce', locale: 'ru-RU',
    channel: process.env.PW_CHANNEL || undefined,
  },
  webServer: visual ? {
    command: 'npx storybook dev --ci --no-open --host 127.0.0.1 -p 16006',
    url: baseURL, timeout: 90000,
  } : [
    {
      command: 'node test/e2e-server.ts', cwd: backend, url: 'http://127.0.0.1:18200/healthz',
      gracefulShutdown: { signal: 'SIGTERM', timeout: 10000 },
    },
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 15173 --strictPort',
      url: baseURL,
      env: {
        VITE_AUDIT_API_URL: 'http://127.0.0.1:18200',
        VITE_STUDY_AGENT_URL: 'http://127.0.0.1:18201/api/chat',
      },
    },
  ],
})
