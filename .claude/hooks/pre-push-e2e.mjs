/**
 * Hook PreToolUse (Bash): antes de un `git push`, ejecuta las pruebas E2E
 * (playwright-bdd + Gherkin) y genera el reporte Allure.
 *
 * Recibe por stdin el JSON del evento de Claude Code y:
 *  - solo actúa si el comando es un `git push` (ignora el resto de comandos);
 *  - corre `npm run test:e2e` (bddgen + playwright test);
 *  - genera el reporte Allure (`npm run allure:report`) para poder inspeccionarlo;
 *  - si las pruebas pasan  -> exit 0 (el push continúa);
 *  - si alguna prueba falla -> escribe el motivo en stderr y exit 2, con lo que
 *    Claude Code ABORTA el `git push`.
 */

import { spawnSync } from 'node:child_process';

let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let command = '';
  try {
    command = JSON.parse(raw || '{}').tool_input?.command || '';
  } catch {
    // JSON inválido/vacío: no hay comando que inspeccionar.
  }

  // Detecta `git push` (con o sin flags), evitando falsos positivos como
  // `git commit -m "add push button"`.
  const esGitPush = /\bgit\s+(?:-{1,2}\S+\s+)*push\b/.test(command);
  if (!esGitPush) process.exit(0);

  const cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const run = (cmd) =>
    spawnSync(cmd, { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', shell: true, cwd });

  process.stderr.write('▶ git push detectado: ejecutando pruebas E2E (Playwright + Gherkin)…\n');
  const e2e = run('npm run test:e2e');
  const salida = (e2e.stdout || '') + (e2e.stderr || '');

  // Genera el reporte Allure en ambos casos (útil para inspeccionar fallos).
  run('npm run allure:report');

  if (e2e.status === 0) {
    process.stderr.write('✅ Pruebas E2E OK — reporte en allure-report/. Push permitido.\n');
    process.exit(0);
  }

  process.stderr.write(
    '\n❌ PUSH ABORTADO: fallaron las pruebas E2E (Playwright/Gherkin).\n' +
      'Revisa el reporte en allure-report/ (npm run allure:serve) y corrige antes de reintentar.\n\n' +
      salida.slice(-4000) +
      '\n'
  );
  process.exit(2);
});
