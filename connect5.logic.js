/* ============================================================================
   CONNECT 5 / GOMOKU  —  LÓGICA PURA (reglas + IA)
   ----------------------------------------------------------------------------
   Este archivo contiene SOLO lógica determinista, sin dependencias del DOM,
   de `localStorage` ni del objeto de estado `G`. Todas las funciones reciben
   el `board` (matriz NxN) como argumento.

   Doble uso (una sola fuente de verdad):
     · En el navegador se carga como <script src="connect5.logic.js"> ANTES del
       script principal de connect5.html; sus `function`/`const` de nivel
       superior quedan disponibles como globales para el resto del juego.
     · En Node / Vitest se importa mediante `module.exports` (ver el pie).

   Convenciones:  EMPTY=0 · P1=1 (morado) · P2=2 (cian).
   ========================================================================== */

'use strict';

// ---------- constantes del juego ----------
const EMPTY = 0, P1 = 1, P2 = 2;
const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]]; // horizontal, vertical, dos diagonales

// pesos de patrones para la heurística (ventana de 5 sin piezas rivales)
const W = { 1: 1, 2: 18, 3: 160, 4: 2200, 5: 1000000 };

// configuración de la IA por dificultad: profundidad de búsqueda y "ruido"
const DIFF_CFG = {
  easy:   { depth: 1, noise: 0.45, label: 'FÁCIL'   },
  medium: { depth: 2, noise: 0.12, label: 'MEDIANO' },
  hard:   { depth: 3, noise: 0.0,  label: 'DIFÍCIL' },
  insane: { depth: 4, noise: 0.0,  label: 'INSANO'  },
};

// contador de nodos/podas de la última búsqueda (para métricas)
let aiStats = { nodes: 0, prunes: 0 };

// ---------- tablero ----------
function newBoard(n) {
  return Array.from({ length: n }, () => new Array(n).fill(EMPTY));
}

// ============================================================================
//  REGLAS: detección de victoria / empate
// ============================================================================

// Devuelve las 5 casillas de la línea ganadora al colocar `p` en (r,c), o null.
function checkWin(board, r, c, p) {
  const n = board.length;
  for (const [dr, dc] of DIRS) {
    const cells = [[r, c]];
    for (const s of [1, -1]) {
      let nr = r + dr * s, nc = c + dc * s;
      while (nr >= 0 && nc >= 0 && nr < n && nc < n && board[nr][nc] === p) {
        cells.push([nr, nc]);
        nr += dr * s; nc += dc * s;
      }
    }
    if (cells.length >= 5) return cells.slice(0, 5); // primeras 5 que forman la línea
  }
  return null;
}

function isFull(board) {
  return board.every((row) => row.every((v) => v !== EMPTY));
}

// ¿colocar `p` en (r,c) gana de inmediato? (restaura el tablero al salir)
function winsAt(board, r, c, p) {
  const n = board.length;
  board[r][c] = p;
  let win = false;
  for (const [dr, dc] of DIRS) {
    let cnt = 1;
    for (const s of [1, -1]) {
      let nr = r + dr * s, nc = c + dc * s;
      while (nr >= 0 && nc >= 0 && nr < n && nc < n && board[nr][nc] === p) { cnt++; nr += dr * s; nc += dc * s; }
    }
    if (cnt >= 5) { win = true; break; }
  }
  board[r][c] = EMPTY;
  return win;
}

// versión sin restaurar (el llamador ya puso la ficha en (r,c))
function winsAt2(board, r, c, p) {
  const n = board.length;
  for (const [dr, dc] of DIRS) {
    let cnt = 1;
    for (const s of [1, -1]) {
      let nr = r + dr * s, nc = c + dc * s;
      while (nr >= 0 && nc >= 0 && nr < n && nc < n && board[nr][nc] === p) { cnt++; nr += dr * s; nc += dc * s; }
    }
    if (cnt >= 5) return true;
  }
  return false;
}

// longitud de la mayor línea que se forma al poner `p` en (r,c)
function maxRunAt(board, r, c, p) {
  const n = board.length;
  board[r][c] = p;
  let mx = 1;
  for (const [dr, dc] of DIRS) {
    let cnt = 1;
    for (const s of [1, -1]) {
      let nr = r + dr * s, nc = c + dc * s;
      while (nr >= 0 && nc >= 0 && nr < n && nc < n && board[nr][nc] === p) { cnt++; nr += dr * s; nc += dc * s; }
    }
    mx = Math.max(mx, cnt);
  }
  board[r][c] = EMPTY;
  return mx;
}

// ¿existe una jugada que dé la victoria inmediata a `p`? (cuatro abierto)
function hasOpenFour(board, p) {
  const n = board.length;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (board[r][c] === EMPTY) { if (winsAt(board, r, c, p)) return true; }
  }
  return false;
}

// ============================================================================
//  INTELIGENCIA ARTIFICIAL
// ============================================================================

// genera casillas vacías a distancia <= rad de alguna ficha
function genCandidates(board, rad = 2) {
  const n = board.length, seen = new Set(), out = [];
  let any = false;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (board[r][c] !== EMPTY) {
    any = true;
    for (let dr = -rad; dr <= rad; dr++) for (let dc = -rad; dc <= rad; dc++) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nc >= 0 && nr < n && nc < n && board[nr][nc] === EMPTY) {
        const k = nr * n + nc;
        if (!seen.has(k)) { seen.add(k); out.push({ r: nr, c: nc }); }
      }
    }
  }
  if (!any) { const m = Math.floor(n / 2); return [{ r: m, c: m }]; }
  return out;
}

// heurística global: potencial de `me` menos el del rival (la defensa pesa algo más)
function evaluate(board, me) {
  const opp = me === P1 ? P2 : P1;
  const n = board.length;
  let score = 0;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    for (const [dr, dc] of DIRS) {
      const er = r + dr * 4, ec = c + dc * 4;
      if (er < 0 || ec < 0 || er >= n || ec >= n) continue;   // la ventana de 5 no cabe
      let cm = 0, co = 0;
      for (let k = 0; k < 5; k++) { const v = board[r + dr * k][c + dc * k]; if (v === me) cm++; else if (v === opp) co++; }
      if (cm && co) continue;                                  // ventana mixta: no sirve a nadie
      if (cm) score += W[cm];
      else if (co) score -= W[co] * 1.15;                      // defensa pesa un poco más
    }
  }
  return score;
}

// puntúa una jugada concreta a 1 nivel (para heatmap, pista y orden de candidatos)
function moveValue(board, r, c, me) {
  const opp = me === P1 ? P2 : P1;
  board[r][c] = me;  const atk = evaluate(board, me);
  board[r][c] = opp; const def = evaluate(board, me);          // si el rival jugara aquí, cuánto me duele
  board[r][c] = EMPTY;
  return atk + Math.abs(def - evaluate(board, me)) * 0.0;      // atk principal; def aproxima amenazas
}

function orderMoves(cands, board, p) {
  return cands.map((m) => ({ ...m, s: moveValue(board, m.r, m.c, p) })).sort((a, b) => b.s - a.s);
}

// minimax con poda alfa-beta
function minimax(board, depth, alpha, beta, me, current) {
  aiStats.nodes++;
  if (depth === 0) return evaluate(board, me);
  const cands = orderMoves(genCandidates(board, 1), board, current).slice(0, 10);
  if (!cands.length) return evaluate(board, me);
  if (current === me) { // MAX
    let best = -Infinity;
    for (const m of cands) {
      board[m.r][m.c] = current;
      const won = winsAt2(board, m.r, m.c, current);
      const val = won ? 900000 - (4 - depth) * 1000 : minimax(board, depth - 1, alpha, beta, me, me === P1 ? P2 : P1);
      board[m.r][m.c] = EMPTY;
      best = Math.max(best, val); alpha = Math.max(alpha, best);
      if (beta <= alpha) { aiStats.prunes++; break; }
    }
    return best;
  } else { // MIN
    let best = Infinity;
    for (const m of cands) {
      board[m.r][m.c] = current;
      const won = winsAt2(board, m.r, m.c, current);
      const val = won ? -900000 + (4 - depth) * 1000 : minimax(board, depth - 1, alpha, beta, me, me);
      board[m.r][m.c] = EMPTY;
      best = Math.min(best, val); beta = Math.min(beta, best);
      if (beta <= alpha) { aiStats.prunes++; break; }
    }
    return best;
  }
}

// describe por qué jugó (analiza patrones creados/bloqueados)
function reasonFor(board, m, me) {
  if (!m) return 'Sin jugadas disponibles.';
  const opp = me === P1 ? P2 : P1;
  const myRun = maxRunAt(board, m.r, m.c, me);
  const oppRun = maxRunAt(board, m.r, m.c, opp);
  if (myRun >= 4) return 'Creando un cuatro: amenaza de victoria inmediata.';
  if (oppRun >= 4) return 'Bloqueando un cuatro del rival.';
  if (myRun === 3 && oppRun === 3) return 'Jugada doble: ataco y defiendo un tres a la vez.';
  if (oppRun === 3) return 'Defendiendo un tres abierto del rival.';
  if (myRun === 3) return 'Construyendo un tres abierto (doble amenaza potencial).';
  if (myRun === 2) return 'Extendiendo mis líneas y ganando territorio central.';
  return 'Maximizando el valor posicional según la heurística.';
}

function finishAI(move, score, depth, t0, board, me, reason) {
  const ms = Math.round((typeof performance !== 'undefined' ? performance.now() : 0) - t0);
  // `heat` (mapa de calor) es responsabilidad de la capa de presentación (buildHeat en el HTML).
  return { move, score, depth, ms, nodes: aiStats.nodes, prunes: aiStats.prunes, heat: null, reason };
}

// punto de entrada de la IA: devuelve {move, score, depth, ms, nodes, prunes, reason}
function aiMove(board, me, diff) {
  const cfg = DIFF_CFG[diff] || DIFF_CFG.medium;
  const opp = me === P1 ? P2 : P1;
  aiStats = { nodes: 0, prunes: 0 };
  const t0 = (typeof performance !== 'undefined' ? performance.now() : 0);
  const cands = genCandidates(board, 2);

  // 1) ¿gano ya?
  for (const m of cands) { if (winsAt(board, m.r, m.c, me)) return finishAI(m, Infinity, cfg.depth, t0, board, me, '¡Tengo cinco en línea! Jugada ganadora.'); }
  // 2) ¿el rival gana al siguiente? -> bloquear
  for (const m of cands) { if (winsAt(board, m.r, m.c, opp)) return finishAI(m, 90000, cfg.depth, t0, board, me, 'Bloqueando: el rival tenía cuatro y ganaría aquí.'); }

  // 3) búsqueda minimax alfa-beta
  const ordered = orderMoves(cands, board, me).slice(0, diff === 'insane' ? 12 : 10);
  let best = null, bestVal = -Infinity;
  const scored = [];
  for (const m of ordered) {
    board[m.r][m.c] = me;
    let val = winsAt2(board, m.r, m.c, me) ? 900000 : minimax(board, cfg.depth - 1, -Infinity, Infinity, me, opp);
    board[m.r][m.c] = EMPTY;
    scored.push({ ...m, val });
    if (val > bestVal) { bestVal = val; best = m; }
  }
  // 4) ruido por dificultad: a veces elige entre las mejores opciones
  if (cfg.noise > 0 && Math.random() < cfg.noise && scored.length > 1) {
    scored.sort((a, b) => b.val - a.val);
    const top = scored.slice(0, Math.min(4, scored.length));
    best = top[Math.floor(Math.random() * top.length)];
    bestVal = best.val;
  }
  return finishAI(best, bestVal, cfg.depth, t0, board, me, reasonFor(board, best, me));
}

// ---------------------------------------------------------------------------
//  Exportación para Node / Vitest (en el navegador `module` no existe y se
//  omite este bloque; las funciones ya quedaron como globales del <script>).
// ---------------------------------------------------------------------------
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    EMPTY, P1, P2, DIRS, W, DIFF_CFG,
    newBoard, checkWin, isFull, winsAt, winsAt2, maxRunAt, hasOpenFour,
    genCandidates, evaluate, moveValue, orderMoves, minimax, reasonFor, finishAI, aiMove,
  };
}
