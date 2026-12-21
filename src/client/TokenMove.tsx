// La ficha saltando casillero por casillero, y las comidas volviendo a casa.
import * as m from "motion/react-m";
import type { Cell, Effect } from "./effects.ts";

const STEP = 0.17;
const FLY = 0.5;
const pct = (n: number) => `${(n * 100) / 15}%`;
const left = (c: Cell) => pct(c[1]);
const top = (c: Cell) => pct(c[0]);

export function TokenMove({ effect, color, onEnd }: { effect: Extract<Effect, { type: "ficha" }>; color: (player: string) => string; onEnd: () => void }) {
  const { path, captured } = effect;
  const jumps = path.length - 1;
  // Salir de casa es un salto largo; el resto, uno corto por casillero.
  const walk = jumps === 1 ? 0.35 : jumps * STEP;
  const start = path[0]!;
  return (
    <div className="pieces" aria-hidden="true">
      {captured.map((c) => (
        <m.div
          key={c.player + c.token} className="piece"
          initial={{ left: left(c.from), top: top(c.from), scale: 1, rotate: 0 }}
          animate={{ left: left(c.to), top: top(c.to), scale: [1, 1.7, 1], rotate: 360 }}
          transition={{ delay: walk, duration: FLY, ease: "easeInOut" }}
        >
          <span className="token" style={{ background: color(c.player) }} />
        </m.div>
      ))}
      <m.div
        className="piece" initial={{ left: left(start), top: top(start) }}
        animate={{ left: path.map(left), top: path.map(top) }}
        transition={{ duration: walk, ease: "linear" }}
        onAnimationComplete={captured.length ? undefined : onEnd}
      >
        <m.span
          className="token" style={{ background: color(effect.player) }}
          animate={{ y: ["0%", "-45%", "0%"], scale: [1, 1.2, 1] }}
          transition={{ duration: walk / jumps, repeat: jumps - 1, ease: "easeInOut" }}
        />
      </m.div>
      {captured.length > 0 && (
        <m.i initial={{ opacity: 0 }} animate={{ opacity: 0.01 }} transition={{ duration: walk + FLY }} onAnimationComplete={onEnd} />
      )}
    </div>
  );
}
