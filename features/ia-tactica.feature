# language: es
Característica: Comportamiento táctico de la IA de Connect 5
  La IA usa atajos tácticos antes del minimax: si puede ganar, gana;
  si el rival gana en la próxima jugada, bloquea. En dificultad difícil
  no hay azar, así que su jugada es determinista.

  Antecedentes:
    Dado un tablero vacío de 15 por 15

  Escenario: La IA remata cuando ya tiene cuatro en línea
    Dado que el cian tiene cuatro fichas consecutivas en la fila 7 desde la columna 3
    Cuando la IA calcula la mejor jugada para el cian
    Entonces la jugada elegida gana la partida de inmediato
    Y la IA justifica su jugada como jugada ganadora

  Escenario: La IA bloquea el cuatro del rival
    Dado que el morado tiene cuatro fichas consecutivas en la fila 7 desde la columna 3
    Cuando la IA calcula la mejor jugada para el cian
    Entonces la jugada elegida impide que el morado gane
    Y la IA justifica su jugada como un bloqueo

  Escenario: Ganar tiene prioridad sobre bloquear
    Dado que el cian tiene cuatro fichas consecutivas en la fila 7 desde la columna 3
    Y que el morado tiene cuatro fichas consecutivas en la fila 9 desde la columna 3
    Cuando la IA calcula la mejor jugada para el cian
    Entonces la jugada elegida gana la partida de inmediato

  Escenario: En el tablero vacío la IA juega al centro
    Cuando la IA calcula la mejor jugada para el cian
    Entonces la jugada elegida es la casilla central de la fila 7 columna 7
