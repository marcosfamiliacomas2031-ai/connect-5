/**
 * Definiciones de steps (Gherkin) para features/reglas-victoria.feature
 *
 * Ejercitan la lógica pura del juego expuesta por connect5.logic.js:
 *   · checkWin  → detección de 5 en línea
 *   · isFull    → tablero lleno (empate)
 *
 * Nota: checkWin(board, r, c, p) cuenta las fichas contiguas a (r,c) SIN exigir
 * que (r,c) esté ocupada (asume que es la ficha recién colocada, igual que en el
 * juego). Por eso las aserciones no mutan el tablero y son independientes entre sí.
 */
import { loadFeature, describeFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { newBoard, checkWin, isFull, P1, P2 } from '../connect5.logic.js';

const feature = await loadFeature('features/reglas-victoria.feature', { language: 'es' });

// desplazamiento (dr, dc) por cada dirección del tablero
const DIRECCIONES = {
  'horizontal':           [0, 1],
  'vertical':             [1, 0],
  'diagonal-descendente': [1, 1],
  'diagonal-ascendente':  [-1, 1],
};

describeFeature(feature, ({ Background, Scenario, ScenarioOutline }) => {
  let board;

  Background(({ Given }) => {
    Given('un tablero vacío de {int} por {int}', (_, n) => {
      board = newBoard(n);
    });
  });

  ScenarioOutline('Alinear cinco fichas iguales es victoria', ({ When, Then }, variables) => {
    let quinta;
    When('el morado alinea cuatro fichas en dirección <direccion> desde la fila 7 columna 3', () => {
      const [dr, dc] = DIRECCIONES[variables.direccion];
      const r0 = 7, c0 = 3;
      for (let k = 0; k < 4; k++) board[r0 + dr * k][c0 + dc * k] = P1;
      quinta = { r: r0 + dr * 4, c: c0 + dc * 4 };
    });
    Then('colocar la quinta ficha del morado cierra una línea ganadora', () => {
      const linea = checkWin(board, quinta.r, quinta.c, P1);
      expect(linea).not.toBeNull();
      expect(linea).toHaveLength(5);
    });
  });

  Scenario('Cuatro fichas seguidas todavía no ganan, la quinta sí', ({ When, Then, And }) => {
    When('coloco estas fichas del morado', (_, tabla) => {
      for (const { fila, col } of tabla) board[Number(fila)][Number(col)] = P1;
    });
    Then('con solo cuatro fichas el morado aún no tiene una línea de 5', () => {
      expect(checkWin(board, 7, 6, P1)).toBeNull();
    });
    And('al colocar el morado en la fila {int} columna {int} se forma una línea de 5', (_, r, c) => {
      expect(checkWin(board, r, c, P1)).not.toBeNull();
    });
  });

  Scenario('Una línea con un hueco no cuenta como cinco', ({ When, Then, And }) => {
    When('coloco estas fichas del morado', (_, tabla) => {
      for (const { fila, col } of tabla) board[Number(fila)][Number(col)] = P1;
    });
    Then('al colocar el morado en la fila {int} columna {int} se rellena el hueco y se forma una línea de 5', (_, r, c) => {
      expect(checkWin(board, r, c, P1)).not.toBeNull();
    });
    And('al colocar el morado en la fila {int} columna {int} no se forma una línea de 5', (_, r, c) => {
      expect(checkWin(board, r, c, P1)).toBeNull();
    });
  });

  Scenario('Un tablero completamente ocupado se considera lleno (empate)', ({ When, Then }) => {
    When('se ocupan todas las casillas del tablero', () => {
      const n = board.length;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) board[r][c] = (r + c) % 2 ? P1 : P2;
    });
    Then('el tablero se considera lleno', () => {
      expect(isFull(board)).toBe(true);
    });
  });

  Scenario('Un tablero con una casilla libre no está lleno', ({ When, Then }) => {
    When('se ocupan todas las casillas del tablero salvo la fila {int} columna {int}', (_, hr, hc) => {
      const n = board.length;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        if (r === hr && c === hc) continue;
        board[r][c] = (r + c) % 2 ? P1 : P2;
      }
    });
    Then('el tablero no se considera lleno', () => {
      expect(isFull(board)).toBe(false);
    });
  });
});
