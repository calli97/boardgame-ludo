// Qué animar en cada jugada, comparando la vista de antes con la de después.
import { GOAL, HOME, type View } from "../logic/game.ts";
import { cellOf } from "./board.ts";

export type Cell = [number, number];

export type Effect =
  | { type: "dado"; player: string; roll: number }
  | {
      type: "ficha";
      player: string;
      token: number;
      /** Celdas por las que pasa, desde donde estaba. */
      path: Cell[];
      /** Fichas comidas, que vuelven a su casa. */
      captured: { player: string; token: number; from: Cell; to: Cell }[];
    };

const CENTER: Cell = [7, 7];

export function planEffect(prev: View, next: View): Effect | null {
  const player = prev.turn;
  if (prev.phase === "tirar" && next.last) return { type: "dado", player, roll: next.last.roll };
  if (prev.phase !== "mover") return null;

  const cell = (p: string, progress: number, token: number) => cellOf(prev.quadrant[p]!, progress, token) ?? CENTER;
  const before = prev.tokens[player]!;
  const after = next.tokens[player]!;
  const token = before.findIndex((p, i) => p !== after[i]);
  if (token < 0) return null;
  const from = before[token]!;
  const to = after[token]!;
  const path = [cell(player, from, token)];
  for (let p = from === HOME ? 0 : from + 1; p <= Math.min(to, GOAL); p++) path.push(cell(player, p, token));

  const captured = prev.order
    .filter((p) => p !== player)
    .flatMap((p) =>
      prev.tokens[p]!.flatMap((progress, t) =>
        progress !== HOME && next.tokens[p]![t] === HOME ? [{ player: p, token: t, from: cell(p, progress, t), to: cell(p, HOME, t) }] : [],
      ),
    );
  return { type: "ficha", player, token, path, captured };
}
