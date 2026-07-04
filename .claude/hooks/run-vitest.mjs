/**
 * Hook PostToolUse: ejecuta la suite de Vitest tras crear/editar código JS/TS.
 *
 * Recibe por stdin el JSON del evento de Claude Code y:
 *  - solo continúa para archivos .js/.jsx/.ts/.tsx/.mjs/.cjs (ignora node_modules);
 *  - corre `npx vitest run --passWithNoTests` (modo no interactivo, sin watch);
 *  - si las pruebas pasan -> exit 0 (silencioso);
 *  - si fallan -> escribe el resultado en stderr y exit 2, para que Claude lo vea.
 */

import { spawnSync } from 'node:child_process';

let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let filePath = '';
  try {
    filePath = JSON.parse(raw || '{}').tool_input?.file_path || '';
  } catch {
    // JSON inválido o vacío: no hay nada que validar.
  }

  const isCode = /\.(jsx?|tsx?|mjs|cjs)$/i.test(filePath);
  if (!isCode || /node_modules/.test(filePath)) process.exit(0);

  const r = spawnSync('npx vitest run --passWithNoTests', {
    stdio: ['ignore', 'pipe', 'pipe'],
    encoding: 'utf8',
    shell: true,
    cwd: process.env.CLAUDE_PROJECT_DIR || process.cwd(),
  });

  if (r.status === 0) process.exit(0);

  const output = (r.stdout || '') + (r.stderr || '');
  process.stderr.write(`Vitest falló tras editar ${filePath}\n\n${output}\n`);
  process.exit(2);
});
