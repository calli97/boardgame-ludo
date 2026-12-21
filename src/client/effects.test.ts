import { test } from "node:test";
import assert from "node:assert/strict";
import type { View } from "../logic/game.ts";
import { BASE_CELLS, cellOf } from "./board.ts";
import { planEffect } from "./effects.ts";

const view = (o: Partial<View>): View => ({
  order: ["p1", "p2"], quadrant: { p1: 0, p2: 2 }, tokens: { p1: [-1, -1, -1, -1], p2: [-1, -1, -1, -1] },
  turn: "p1", phase: "tirar", roll: null, sixes: 0, finished: [], rules: { threeSixes: true, untilEnd: false },
  last: null, log: [], movable: [], ...o,
});

test("tirar anima el dado del que tiró, aunque pierda el turno", () => {
  const next = view({ turn: "p2", last: { player: "p1", roll: 3, text: "sacó 3 y no puede mover" } });
  assert.deepEqual(planEffect(view({}), next), { type: "dado", player: "p1", roll: 3 });
});

test("sacar una ficha es un solo salto", () => {
  const e = planEffect(view({ phase: "mover", roll: 6 }), view({ tokens: { p1: [-1, 0, -1, -1], p2: [-1, -1, -1, -1] } }));
  assert.deepEqual(e, { type: "ficha", player: "p1", token: 1, path: [BASE_CELLS[0]![1], cellOf(0, 0, 1)], captured: [] });
});

test("mover pasa por cada casillero y devuelve a casa a la comida", () => {
  // p2 (cuadrante 2) en progreso 30 está en el casillero 56 % 52 = 4.
  const prev = view({ phase: "mover", roll: 3, tokens: { p1: [1, -1, -1, -1], p2: [-1, 30, -1, -1] } });
  const e = planEffect(prev, view({ turn: "p2", tokens: { p1: [4, -1, -1, -1], p2: [-1, -1, -1, -1] } }));
  assert.ok(e?.type === "ficha");
  assert.deepEqual(e.path, [1, 2, 3, 4].map((p) => cellOf(0, p, 0)));
  assert.deepEqual(e.captured, [{ player: "p2", token: 1, from: cellOf(0, 4, 0), to: BASE_CELLS[2]![1] }]);
});

test("llegar a la meta termina en el centro", () => {
  const e = planEffect(view({ phase: "mover", roll: 1, tokens: { p1: [55, -1, -1, -1], p2: [-1, -1, -1, -1] } }), view({ tokens: { p1: [56, -1, -1, -1], p2: [-1, -1, -1, -1] } }));
  assert.ok(e?.type === "ficha");
  assert.deepEqual(e.path, [cellOf(0, 55, 0), [7, 7]]);
});
