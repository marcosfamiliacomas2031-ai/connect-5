import { defineConfig, devices } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';

// playwright-bdd genera specs de Playwright a partir de los .feature de Gherkin.
// Reutilizamos las MISMAS features que las pruebas unitarias (una sola fuente Gherkin).
const testDir = defineBddConfig({
  features: 'features/**/*.feature',
  steps: 'e2e/steps/**/*.js',
});

export default defineConfig({
  testDir,
  reporter: [
    ['line'],
    // Reporter de Allure: escribe los resultados que luego el CLI convierte en HTML.
    ['allure-playwright', { resultsDir: 'allure-results', detail: true }],
  ],
  use: {
    baseURL: 'http://localhost:8765',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  // Playwright arranca el servidor estático del juego antes de las pruebas.
  webServer: {
    command: 'node e2e/server.cjs',
    url: 'http://localhost:8765/connect5.html',
    reuseExistingServer: true,
    timeout: 30_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
