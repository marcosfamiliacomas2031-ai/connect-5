/**
 * Definiciones de steps (Gherkin) para features/ia-tactica.feature
 *
 * Ejercitan el motor de la IA (connect5.logic.js):
 *   · aiMove(board, jugador, dificultad) → { move, reason, ... }
 *   · winsAt(board, r, c, jugador)        → ¿esa jugada gana de inmediato?
 *
 * Se usa dificultad 'difícil' (hard) porque tiene ruido 0: la jugada es
 * determinista y las aserciones son estables.
 */
import { loadFeature, describeFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { newBoard, aiMove, winsAt, P1, P2 } from '../connect5.logic.js';

const feature = await loadFeature('features/ia-tactica.feature', { language: 'es' });

const jugadorDe = (nombre) => (nombre === 'morado' ? P1 : P2);

describeFeature(feature, ({ Background, Scenario }) => {
  let board;
  let resultado;

  Background(({ Given }) => {
    Given('un tablero vacío de {int} por {int}', (_, n) => {
      board = newBoard(n);
    });
  });

  Scenario('La IA remata cuando ya tiene cuatro en línea', ({ Given, When, Then, And }) => {
    Given('que el {word} tiene cuatro fichas consecutivas en la fila {int} desde la columna {int}', (_, quien, fila, col) => {
      const p = jugadorDe(quien);
      for (let k = 0; k < 4; k++) board[fila][col + k] = p;
    });
    When('la IA calcula la mejor jugada para el cian', () => {
      resultado = aiMove(board, P2, 'hard');
    });
    Then('la jugada elegida gana la partida de inmediato', () => {
      expect(resultado.move).toBeTruthy();
      expect(winsAt(board, resultado.move.r, resultado.move.c, P2)).toBe(true);
    });
    And('la IA justifica su jugada como jugada ganadora', () => {
      expect(resultado.reason.toLowerCase()).toContain('ganadora');
    });
  });

  Scenario('La IA bloquea el cuatro del rival', ({ Given, When, Then, And }) => {
    Given('que el {word} tiene cuatro fichas consecutivas en la fila {int} desde la columna {int}', (_, quien, fila, col) => {
      const p = jugadorDe(quien);
      for (let k = 0; k < 4; k++) board[fila][col + k] = p;
    });
    When('la IA calcula la mejor jugada para el cian', () => {
      resultado = aiMove(board, P2, 'hard');
    });
    Then('la jugada elegida impide que el morado gane', () => {
      // La IA ocupa justo la casilla donde el morado habría hecho cinco.
      expect(resultado.move).toBeTruthy();
      expect(winsAt(board, resultado.move.r, resultado.move.c, P1)).toBe(true);
    });
    And('la IA justifica su jugada como un bloqueo', () => {
      expect(resultado.reason.toLowerCase()).toContain('bloque');
    });
  });

  Scenario('Ganar tiene prioridad sobre bloquear', ({ Given, And, When, Then }) => {
    Given('que el {word} tiene cuatro fichas consecutivas en la fila {int} desde la columna {int}', (_, quien, fila, col) => {
      const p = jugadorDe(quien);
      for (let k = 0; k < 4; k++) board[fila][col + k] = p;
    });
    And('que el {word} tiene cuatro fichas consecutivas en la fila {int} desde la columna {int}', (_, quien, fila, col) => {
      const p = jugadorDe(quien);
      for (let k = 0; k < 4; k++) board[fila][col + k] = p;
    });
    When('la IA calcula la mejor jugada para el cian', () => {
      resultado = aiMove(board, P2, 'hard');
    });
    Then('la jugada elegida gana la partida de inmediato', () => {
      expect(resultado.move).toBeTruthy();
      expect(winsAt(board, resultado.move.r, resultado.move.c, P2)).toBe(true);
    });
  });

  Scenario('En el tablero vacío la IA juega al centro', ({ When, Then }) => {
    When('la IA calcula la mejor jugada para el cian', () => {
      resultado = aiMove(board, P2, 'hard');
    });
    Then('la jugada elegida es la casilla central de la fila {int} columna {int}', (_, r, c) => {
      expect(resultado.move.r).toBe(r);
      expect(resultado.move.c).toBe(c);
    });
  });
});
