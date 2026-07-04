/**
 * Step definitions E2E (playwright-bdd) para los .feature de Gherkin.
 *
 * A diferencia de tests/ (vitest, lógica pura), aquí las pruebas corren en un
 * NAVEGADOR REAL (Chromium) sobre el juego servido en http://localhost:8765.
 * Cada paso interactúa con la página cargada (connect5.html + connect5.logic.js).
 *
 * Las funciones checkWin/isFull/winsAt/aiMove/scheduleAI y el estado G son
 * globales de la página, por lo que se invocan dentro de page.evaluate().
 */
import { createBdd } from 'playwright-bdd';
import { expect } from '@playwright/test';

const { Given, When, Then } = createBdd();

const MORADO = 1;
const jugadorDe = (nombre) => (nombre === 'morado' ? 1 : 2);

const DIRECCIONES = {
  'horizontal':           [0, 1],
  'vertical':             [1, 0],
  'diagonal-descendente': [1, 1],
  'diagonal-ascendente':  [-1, 1],
};

// ---------------------------------------------------------------------------
//  Antecedentes (compartido por ambas features)
// ---------------------------------------------------------------------------
Given('un tablero vacío de {int} por {int}', async ({ page }, filas, columnas) => {
  await page.goto('/connect5.html');
  await page.waitForFunction(
    () => typeof window.startGame === 'function' && typeof window.checkWin === 'function'
  );
  // Tablero cuadrado n×n (el juego usa un único tamaño para filas y columnas).
  const n = Math.max(filas, columnas);
  // Arranca una partida vs IA (difícil) con un tablero limpio.
  await page.evaluate((size) => {
    settings.size = size;
    startGame('ai', 'hard');
  }, n);
});

// ===========================================================================
//  REGLAS: victoria y empate
// ===========================================================================
When('el morado alinea cuatro fichas en dirección {word} desde la fila 7 columna 3', async ({ page }, direccion) => {
  await page.evaluate(({ dir, DIRS }) => {
    const [dr, dc] = DIRS[dir];
    const r0 = 7, c0 = 3;
    for (let k = 0; k < 4; k++) G.board[r0 + dr * k][c0 + dc * k] = 1;
    window.__quinta = { r: r0 + dr * 4, c: c0 + dc * 4 };
  }, { dir: direccion, DIRS: DIRECCIONES });
});

Then('colocar la quinta ficha del morado cierra una línea ganadora', async ({ page }) => {
  const linea = await page.evaluate(() => checkWin(G.board, window.__quinta.r, window.__quinta.c, 1));
  expect(linea, 'checkWin debe devolver la línea de 5').not.toBeNull();
  expect(linea).toHaveLength(5);
});

When('coloco estas fichas del morado', async ({ page }, dataTable) => {
  const celdas = dataTable.hashes().map((f) => ({ fila: Number(f.fila), col: Number(f.col) }));
  await page.evaluate((celdas) => {
    for (const { fila, col } of celdas) G.board[fila][col] = 1;
  }, celdas);
});

Then('con solo cuatro fichas el morado aún no tiene una línea de 5', async ({ page }) => {
  const linea = await page.evaluate(() => checkWin(G.board, 7, 6, 1));
  expect(linea, 'con cuatro fichas todavía no debe haber línea de 5').toBeNull();
});

Then('al colocar el morado en la fila {int} columna {int} se forma una línea de 5', async ({ page }, r, c) => {
  const linea = await page.evaluate(({ r, c }) => checkWin(G.board, r, c, 1), { r, c });
  expect(linea).not.toBeNull();
});

Then('al colocar el morado en la fila {int} columna {int} se rellena el hueco y se forma una línea de 5', async ({ page }, r, c) => {
  const linea = await page.evaluate(({ r, c }) => checkWin(G.board, r, c, 1), { r, c });
  expect(linea).not.toBeNull();
});

Then('al colocar el morado en la fila {int} columna {int} no se forma una línea de 5', async ({ page }, r, c) => {
  const linea = await page.evaluate(({ r, c }) => checkWin(G.board, r, c, 1), { r, c });
  expect(linea).toBeNull();
});

When('se ocupan todas las casillas del tablero', async ({ page }) => {
  await page.evaluate(() => {
    const n = G.n;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) G.board[r][c] = (r + c) % 2 ? 1 : 2;
  });
});

Then('el tablero se considera lleno', async ({ page }) => {
  expect(await page.evaluate(() => isFull(G.board))).toBe(true);
});

When('se ocupan todas las casillas del tablero salvo la fila {int} columna {int}', async ({ page }, hr, hc) => {
  await page.evaluate(({ hr, hc }) => {
    const n = G.n;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (r === hr && c === hc) continue;
      G.board[r][c] = (r + c) % 2 ? 1 : 2;
    }
  }, { hr, hc });
});

Then('el tablero no se considera lleno', async ({ page }) => {
  expect(await page.evaluate(() => isFull(G.board))).toBe(false);
});

// ===========================================================================
//  IA: táctica (bloqueo, remate, apertura)
// ===========================================================================
Given('que el {word} tiene cuatro fichas consecutivas en la fila {int} desde la columna {int}', async ({ page }, quien, fila, col) => {
  await page.evaluate(({ p, fila, col }) => {
    for (let k = 0; k < 4; k++) G.board[fila][col + k] = p;
  }, { p: jugadorDe(quien), fila, col });
});

When('la IA calcula la mejor jugada para el cian', async ({ page }) => {
  // Dispara el flujo real de la IA del juego (mismo camino que en una partida).
  await page.evaluate(() => { G.lastAI = null; G.turn = 2; scheduleAI(); });
  // `G` es un global léxico (let), no una propiedad de window: se referencia directo.
  await page.waitForFunction(() => typeof G !== 'undefined' && G && (G.lastAI || G.over), null, { timeout: 5000 });
});

Then('la jugada elegida gana la partida de inmediato', async ({ page }) => {
  const r = await page.evaluate(() => ({ over: G.over, winner: G.winner }));
  expect(r.over && r.winner === 2, 'la IA debería haber ganado la partida').toBe(true);
});

Then('la IA justifica su jugada como jugada ganadora', async ({ page }) => {
  const txt = await page.evaluate(() => document.getElementById('ai-explain').textContent.toLowerCase());
  expect(txt).toContain('ganadora');
});

Then('la jugada elegida impide que el morado gane', async ({ page }) => {
  // La IA debe haber ocupado la casilla en la que el morado habría hecho cinco.
  const bloquea = await page.evaluate(() => {
    if (!G.lastAI) return false;
    const copia = G.board.map((row) => row.slice());
    return winsAt(copia, G.lastAI.r, G.lastAI.c, 1);
  });
  expect(bloquea, 'la jugada de la IA debe ser la casilla de bloqueo del morado').toBe(true);
});

Then('la IA justifica su jugada como un bloqueo', async ({ page }) => {
  const txt = await page.evaluate(() => document.getElementById('ai-explain').textContent.toLowerCase());
  expect(txt).toContain('bloque');
});

Then('la jugada elegida es la casilla central de la fila {int} columna {int}', async ({ page }, r, c) => {
  const m = await page.evaluate(() => G.lastAI);
  expect(m).toBeTruthy();
  expect(m.r).toBe(r);
  expect(m.c).toBe(c);
});
