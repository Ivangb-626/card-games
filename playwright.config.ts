import { defineConfig } from '@playwright/test'

// Pruebas de extremo a extremo (decisión del 2026-12-09, Fase 27): usan el Chrome instalado, sin descargar navegadores,
// y solo los modos que no necesitan backend (Todo en uno y Contadores).
export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  timeout: 60_000,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:5199', channel: 'chrome', locale: 'es-ES', viewport: { width: 420, height: 900 }, screenshot: 'only-on-failure', trace: 'off' },
  webServer: { command: 'npx vite --port 5199 --strictPort', url: 'http://localhost:5199', reuseExistingServer: true, timeout: 60_000 },
  outputDir: 'e2e/results',
})
