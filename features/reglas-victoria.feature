# language: es
Característica: Reglas de victoria y empate en Connect 5
  Como jugador de cinco en línea (Gomoku)
  quiero que el juego detecte las líneas de 5 fichas y el tablero lleno
  para que cada partida termine exactamente cuando debe.

  Antecedentes:
    Dado un tablero vacío de 15 por 15

  Esquema del escenario: Alinear cinco fichas iguales es victoria
    Cuando el morado alinea cuatro fichas en dirección <direccion> desde la fila 7 columna 3
    Entonces colocar la quinta ficha del morado cierra una línea ganadora

    Ejemplos:
      | direccion            |
      | horizontal           |
      | vertical             |
      | diagonal-descendente |
      | diagonal-ascendente  |

  Escenario: Cuatro fichas seguidas todavía no ganan, la quinta sí
    Cuando coloco estas fichas del morado
      | fila | col |
      | 7    | 3   |
      | 7    | 4   |
      | 7    | 5   |
      | 7    | 6   |
    Entonces con solo cuatro fichas el morado aún no tiene una línea de 5
    Y al colocar el morado en la fila 7 columna 7 se forma una línea de 5

  Escenario: Una línea con un hueco no cuenta como cinco
    Cuando coloco estas fichas del morado
      | fila | col |
      | 7    | 3   |
      | 7    | 4   |
      | 7    | 6   |
      | 7    | 7   |
    Entonces al colocar el morado en la fila 7 columna 5 se rellena el hueco y se forma una línea de 5
    Y al colocar el morado en la fila 7 columna 8 no se forma una línea de 5

  Escenario: Un tablero completamente ocupado se considera lleno (empate)
    Cuando se ocupan todas las casillas del tablero
    Entonces el tablero se considera lleno

  Escenario: Un tablero con una casilla libre no está lleno
    Cuando se ocupan todas las casillas del tablero salvo la fila 0 columna 0
    Entonces el tablero no se considera lleno
