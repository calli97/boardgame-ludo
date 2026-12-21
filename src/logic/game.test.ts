import { test } from "node:test";
import assert from "node:assert/strict";
import { playRandom, TestMatch } from "@boardgames/testing";
import game, { absolute, GOAL, HOME, SAFE, type Move, type State, type View } from "./game.ts";

type M = TestMatch<State, Move, View>;

function patch(m: M, f: (s: State) => void) {
  const s = m.state;
  f(s);
  m.setState(s);
}

/** Fuerza la próxima tirada: busca una semilla del generador que la dé. */
function rollUntil(m: M, player: string, want: number) {
  for (let i = 0; i < 200; i++) {
    const snap = m.random.snapshot();
    const s = m.state;
    m.play(player, { type: "tirar" });
    if (m.state.last!.roll === want) return;
    m.setState(s);
    m.random.restore(snap);
    m.random.int(7); // avanza el generador y prueba otra vez
  }
  throw new Error("no salió " + want);
}

test("salir de casa necesita un 6 y el 6 da otra tirada", () => {
  const m = new TestMatch(game, { players: 2, seed: "s" });
  assert.deepEqual(m.state.quadrant, { p1: 0, p2: 2 });
  m.reject("p2", { type: "tirar" }, "turno");
  m.reject("p1", { type: "mover", token: 0 }, "falta_tirar");
  rollUntil(m, "p1", 3);
  assert.deepEqual(m.active(), ["p2"]); // sin fichas afuera, pasa solo
  rollUntil(m, "p2", 6);
  assert.equal(m.state.phase, "mover");
  assert.deepEqual(m.view(null).movable, [0, 1, 2, 3]);
  m.reject("p2", { type: "tirar" }, "ya_tiro");
  m.play("p2", { type: "mover", token: 1 });
  assert.deepEqual(m.state.tokens.p2, [HOME, 0, HOME, HOME]);
  assert.deepEqual(m.active(), ["p2"]); // tira de nuevo
  rollUntil(m, "p2", 4);
  m.reject("p2", { type: "mover", token: 0 }, "no_puede");
  m.play("p2", { type: "mover", token: 1 });
  assert.equal(m.state.tokens.p2![1], 4);
  assert.deepEqual(m.active(), ["p1"]);
});

test("tres 6 seguidos pierden el turno (opción)", () => {
  const m = new TestMatch(game, { players: 2, seed: "t" });
  patch(m, (s) => { s.tokens.p1 = [10, HOME, HOME, HOME]; });
  for (let k = 0; k < 2; k++) {
    rollUntil(m, "p1", 6);
    m.play("p1", { type: "mover", token: 0 });
  }
  rollUntil(m, "p1", 6);
  assert.deepEqual(m.active(), ["p2"]);
  assert.match(m.state.last!.text, /tres 6/);
  const n = new TestMatch(game, { players: 2, seed: "t", options: { tresSeis: false } });
  patch(n, (s) => { s.tokens.p1 = [10, HOME, HOME, HOME]; });
  for (let k = 0; k < 3; k++) {
    rollUntil(n, "p1", 6);
    n.play("p1", { type: "mover", token: 0 });
  }
  assert.deepEqual(n.active(), ["p1"]);
});

test("comer manda a casa, salvo en casilleros seguros", () => {
  const m = new TestMatch(game, { players: 2, seed: "c" });
  // p1 (cuadrante 0) en el 20; p2 (cuadrante 2) en el absoluto 23 = progreso 49.
  patch(m, (s) => { s.tokens.p1 = [20, HOME, HOME, HOME]; s.tokens.p2 = [49, HOME, HOME, HOME]; });
  assert.equal(absolute(2, 49), 23);
  rollUntil(m, "p1", 3);
  m.play("p1", { type: "mover", token: 0 });
  assert.equal(m.state.tokens.p2![0], HOME);
  assert.match(m.state.last!.text, /comió/);
  // En la estrella (absoluto 21) no se come.
  const n = new TestMatch(game, { players: 2, seed: "c2" });
  patch(n, (s) => { s.tokens.p1 = [18, HOME, HOME, HOME]; s.tokens.p2 = [47, HOME, HOME, HOME]; });
  assert.ok(SAFE.includes(absolute(2, 47)!));
  rollUntil(n, "p1", 3);
  n.play("p1", { type: "mover", token: 0 });
  assert.equal(n.state.tokens.p2![0], 47);
});

test("la meta necesita el número justo y gana el primero (o hasta el final)", () => {
  const m = new TestMatch(game, { players: 3, seed: "g" });
  patch(m, (s) => { s.tokens.p1 = [GOAL, GOAL, GOAL, 53]; });
  rollUntil(m, "p1", 5); // se pasa: no puede mover, pasa el turno
  assert.deepEqual(m.active(), ["p2"]);
  patch(m, (s) => { s.turn = "p1"; s.phase = "tirar"; });
  rollUntil(m, "p1", 3);
  m.play("p1", { type: "mover", token: 3 });
  assert.ok(m.isOver());
  const st = m.status();
  assert.ok(st.phase === "over");
  assert.deepEqual(st.ranking[0], ["p1"]);

  const n = new TestMatch(game, { players: 3, seed: "g", options: { hastaElFinal: true } });
  patch(n, (s) => { s.tokens.p1 = [GOAL, GOAL, GOAL, 53]; });
  rollUntil(n, "p1", 3);
  n.play("p1", { type: "mover", token: 3 });
  assert.ok(!n.isOver());
  assert.deepEqual(n.active(), ["p2"]);
});

const choose = (v: View, _p: string, _st: unknown, rng: { int(n: number): number }): Move =>
  v.phase === "mover" ? { type: "mover", token: v.movable[rng.int(v.movable.length)]! } : { type: "tirar" };

test("partidas al azar terminan y son reproducibles", () => {
  for (let i = 0; i < 16; i++) {
    const m = playRandom(game, {
      players: 2 + (i % 3), seed: "azar" + i, options: { hastaElFinal: i % 2 === 1 }, choose, maxMoves: 20000,
      after: (mm) => {
        for (const ts of Object.values(mm.state.tokens)) for (const t of ts) assert.ok(t >= HOME && t <= GOAL);
      },
    });
    const st = m.status();
    assert.ok(st.phase === "over");
    if (i % 2 === 1) assert.equal(st.ranking.flat().length, 2 + (i % 3));
    m.checkDeterministic(game);
  }
});
