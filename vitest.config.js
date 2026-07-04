import { defineConfig } from 'vitest/config';

// Vitest solo debe ejecutar las pruebas unitarias de tests/ (vitest-cucumber).
// Los specs E2E de Playwright (generados en .features-gen/ y las carpetas e2e/)
// usan @playwright/test y NO deben correr bajo Vitest ni bajo el hook automático.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.js'],
    exclude: ['node_modules', 'dist', '.features-gen', 'e2e', 'allure-results', 'allure-report'],
  },
});
