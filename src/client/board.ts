// Coordenadas (fila, columna) del tablero de 15x15.

/** Recorrido común, desde la salida del cuadrante 0 (izquierda) en sentido horario. */
export const TRACK_CELLS: [number, number][] = [];
{
  const push = (cells: [number, number][]) => TRACK_CELLS.push(...cells);
  const range = (a: number, b: number) => {
    const out: number[] = [];
    if (a <= b) for (let i = a; i <= b; i++) out.push(i);
    else for (let i = a; i >= b; i--) out.push(i);
    return out;
  };
  push(range(1, 5).map((c) => [6, c]));
  push(range(5, 0).map((r) => [r, 6]));
  push([[0, 7]]);
  push(range(0, 5).map((r) => [r, 8]));
  push(range(9, 14).map((c) => [6, c]));
  push([[7, 14]]);
  push(range(14, 9).map((c) => [8, c]));
  push(range(9, 14).map((r) => [r, 8]));
  push([[14, 7]]);
  push(range(14, 9).map((r) => [r, 6]));
  push(range(5, 0).map((c) => [8, c]));
  push([[7, 0]]);
  push([[6, 0]]);
}

/** Pasillo final (5 casilleros) de cada cuadrante. */
export const HOME_CELLS: [number, number][][] = [
  [1, 2, 3, 4, 5].map((c) => [7, c] as [number, number]),
  [1, 2, 3, 4, 5].map((r) => [r, 7] as [number, number]),
  [13, 12, 11, 10, 9].map((c) => [7, c] as [number, number]),
  [13, 12, 11, 10, 9].map((r) => [r, 7] as [number, number]),
];

/** Lugares de las 4 fichas en casa, por cuadrante. */
export const BASE_CELLS: [number, number][][] = [
  [[1, 1], [1, 4], [4, 1], [4, 4]],
  [[1, 10], [1, 13], [4, 10], [4, 13]],
  [[10, 10], [10, 13], [13, 10], [13, 13]],
  [[10, 1], [10, 4], [13, 1], [13, 4]],
];

/** Zona de casa de cada cuadrante: fila y columna de arriba a la izquierda (6x6). */
export const BASE_AREA: [number, number][] = [[0, 0], [0, 9], [9, 9], [9, 0]];

export const DEFAULT_COLORS = ["#d32f2f", "#2e7d32", "#f9a825", "#1565c0"];

const NAMED: Record<string, string> = { rojo: "#d32f2f", verde: "#2e7d32", amarillo: "#f9a825", azul: "#1565c0" };

export function colorOf(name: string | undefined, quadrant: number): string {
  return (name && NAMED[name]) || DEFAULT_COLORS[quadrant]!;
}

/** Celda de una ficha según su progreso (null = meta). */
export function cellOf(quadrant: number, progress: number, token: number): [number, number] | null {
  if (progress < 0) return BASE_CELLS[quadrant]![token]!;
  if (progress <= 50) return TRACK_CELLS[(quadrant * 13 + progress) % 52]!;
  if (progress <= 55) return HOME_CELLS[quadrant]![progress - 51]!;
  return null;
}
