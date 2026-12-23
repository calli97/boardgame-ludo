import { LazyMotion, domAnimation } from "motion/react";
import { GOAL, HOME, SAFE, type Move, type View } from "../logic/game.ts";
import { useAnimated, useMotionOn } from "./animated.ts";
import { BASE_AREA, BASE_CELLS, HOME_CELLS, TRACK_CELLS, cellOf, colorOf } from "./board.ts";
import { DiceThrow } from "./DiceThrow.tsx";
import { Die } from "./Die.tsx";
import { useDrawn } from "./drawing.ts";
import { planEffect, type Effect } from "./effects.ts";
import { MotionButton } from "./MotionButton.tsx";
import { TokenMove } from "./TokenMove.tsx";

export function App() {
  const g = useDrawn(useAnimated<View, Move, Effect>(planEffect));
  const animated = useMotionOn();
  const v = g.view;
  if (!g.ready || !v) return <p className="pad">Cargando…</p>;
  const name = g.nameOf;
  const color = (p: string) => colorOf(g.players.find((x) => x.id === p)?.color, v.quadrant[p]!);
  const quadColor = (q: number) => {
    const p = v.order.find((x) => v.quadrant[x] === q);
    return p ? color(p) : "#bbb";
  };
  const anim = g.animation;
  const fx = anim?.effect;
  // Las fichas que se están animando se dibujan aparte, encima del tablero.
  const moving = (p: string, t: number) =>
    fx?.type === "ficha" && ((p === fx.player && t === fx.token) || fx.captured.some((c) => c.player === p && c.token === t));
  const myTurn = g.myTurn;
  const canMove = myTurn && v.phase === "mover";

  // Fichas agrupadas por celda.
  const byCell = new Map<string, { player: string; token: number }[]>();
  for (const p of v.order) {
    v.tokens[p]!.forEach((prog, t) => {
      if (moving(p, t)) return;
      const c = cellOf(v.quadrant[p]!, prog, t);
      if (!c) return;
      const k = c.join(",");
      byCell.set(k, [...(byCell.get(k) ?? []), { player: p, token: t }]);
    });
  }
  const trackIndex = new Map(TRACK_CELLS.map((c, i) => [c.join(","), i]));
  const spots = new Set(BASE_CELLS.flat().map((c) => c.join(",")));
  const centerQ: Record<string, number> = { "7,6": 0, "6,7": 1, "7,8": 2, "8,7": 3 };
  const homeOf = new Map<string, number>();
  HOME_CELLS.forEach((cells, q) => cells.forEach((c) => homeOf.set(c.join(","), q)));

  const cells = [];
  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const k = `${r},${c}`;
      const ti = trackIndex.get(k);
      const hq = homeOf.get(k);
      const baseQ = BASE_AREA.findIndex(([br, bc]) => r >= br && r < br + 6 && c >= bc && c < bc + 6);
      const center = r >= 6 && r <= 8 && c >= 6 && c <= 8;
      let cls = "cell";
      let bg: string | undefined;
      if (ti !== undefined) {
        cls += " track";
        if (ti % 13 === 0) bg = quadColor(ti / 13);
        if (SAFE.includes(ti)) cls += " safe";
      } else if (hq !== undefined) {
        cls += " lane";
        bg = quadColor(hq);
      } else if (baseQ >= 0) {
        cls += spots.has(k) ? " spot" : " base";
        if (!spots.has(k)) bg = quadColor(baseQ);
      } else if (center) {
        cls += " center";
        if (centerQ[k] !== undefined) bg = quadColor(centerQ[k]!);
        if (k === "7,7") cls += " goal";
      }
      const here = byCell.get(k) ?? [];
      cells.push(
        <div key={k} className={cls} style={bg ? { background: bg } : undefined}>
          {SAFE.includes(ti ?? -1) && ti! % 13 !== 0 && <span className="star">★</span>}
          {here.map(({ player, token }, i) => {
            const mine = player === g.me && player === v.turn;
            const can = canMove && !g.busy && mine && v.movable.includes(token);
            return (
              <button
                key={player + token}
                className={"token" + (can ? " can" : "") + (here.length > 1 ? " stacked" : "")}
                style={{ background: color(player), ["--i" as string]: i }}
                disabled={!can || g.busy}
                aria-label={`ficha ${token + 1} de ${name(player)}`}
                onClick={() => g.sendMove({ type: "mover", token })}
              />
            );
          })}
        </div>,
      );
    }
  }

  const done = (p: string) => v.tokens[p]!.filter((t) => t === GOAL).length;
  const out = (p: string) => v.tokens[p]!.filter((t) => t !== HOME && t !== GOAL).length;

  return (
    <LazyMotion features={domAnimation} strict>
    <main className={animated ? undefined : "still"}>
      <ul className="players">
        {v.order.map((p) => (
          <li key={p} className={v.turn === p && v.phase !== "fin" ? "turn" : ""}>
            <span className="dot" style={{ background: color(p) }} />
            <span className="who">{name(p)}{p === g.me ? " (vos)" : ""}</span>
            <span className="small">🏁{done(p)} · 🎲{out(p)}</span>
          </li>
        ))}
      </ul>
      <div className="board">
        {cells}
        {anim && fx?.type === "ficha" && <TokenMove key={anim.id} effect={fx} color={color} onEnd={anim.done} />}
        {anim && fx?.type === "dado" && <DiceThrow key={anim.id} roll={fx.roll} name={name(fx.player)} color={color(fx.player)} onEnd={anim.done} />}
      </div>
      <section className="controls">
        <div className="die" aria-live="polite">{v.last && fx?.type !== "dado" ? <Die n={v.last.roll} /> : "🎲"}</div>
        <div className="msg">
          {v.last && <p><b>{name(v.last.player)}</b> {v.last.text}</p>}
          {v.phase === "fin" ? (
            <p className="big">🏆 Ganó {name(v.finished[0]!)}</p>
          ) : myTurn ? (
            v.phase === "tirar" ? (
              <button onClick={() => g.sendMove({ type: "tirar" })} disabled={g.busy}>Tirar el dado</button>
            ) : (
              <p className="hint">Tocá una ficha que titila para mover {v.roll}</p>
            )
          ) : (
            <p className="small">Juega {name(v.turn)}{!g.me ? " · estás mirando" : ""}</p>
          )}
          {g.lastError && <p className="error">{g.lastError.message}</p>}
        </div>
      </section>
      <MotionButton />
    </main>
    </LazyMotion>
  );
}
