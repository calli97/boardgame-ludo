// Ludo. Ver README para las reglas tal como están implementadas. Corre en el
// host con goja: los dados son ctx.random.
import { accept, defineGame, nextPlayer, reject, seatOrder, type PlayerID } from "@boardgames/logic";

/** Casilleros del recorrido común. */
export const TRACK = 52;
/** Progreso: -1 en casa, 0..50 en el recorrido, 51..55 pasillo final, 56 meta. */
export const HOME = -1;
export const LAST_TRACK = 50;
export const GOAL = 56;
export const TOKENS = 4;
/** Casilleros seguros (salidas y estrellas), en coordenada absoluta. */
export const SAFE = [0, 8, 13, 21, 26, 34, 39, 47];

export interface State {
  order: PlayerID[];
  /** Cuadrante del tablero de cada jugador (0..3): define su salida. */
  quadrant: Record<PlayerID, number>;
  tokens: Record<PlayerID, number[]>;
  turn: PlayerID;
  phase: "tirar" | "mover" | "fin";
  roll: number | null;
  /** Seises seguidos en este turno. */
  sixes: number;
  finished: PlayerID[];
  rules: { threeSixes: boolean; untilEnd: boolean };
  last: { player: PlayerID; roll: number; text: string } | null;
  log: string[];
}

export type Move = { type: "tirar" } | { type: "mover"; token: number };

export interface View extends State {
  /** Fichas que puede mover el de turno con la tirada actual. */
  movable: number[];
}

/** Casillero absoluto (0..51) de una ficha en el recorrido, o null si no está en él. */
export function absolute(quadrant: number, progress: number): number | null {
  if (progress < 0 || progress > LAST_TRACK) return null;
  return (quadrant * 13 + progress) % TRACK;
}

export function target(progress: number, roll: number): number | null {
  if (progress === HOME) return roll === 6 ? 0 : null;
  if (progress >= GOAL) return null;
  const t = progress + roll;
  return t > GOAL ? null : t;
}

export function movable(s: State, player: PlayerID, roll: number): number[] {
  const out: number[] = [];
  s.tokens[player]!.forEach((p, i) => {
    if (target(p, roll) !== null) out.push(i);
  });
  return out;
}

const playing = (s: State) => (id: PlayerID) => s.finished.indexOf(id) < 0;

function addLog(s: State, line: string): string[] {
  return s.log.concat([line]).slice(-10);
}

/** Pasa el turno al siguiente que sigue jugando. */
function pass(s: State): State {
  return { ...s, turn: nextPlayer(s.order, s.turn, playing(s)) ?? s.turn, phase: "tirar", roll: null, sixes: 0 };
}

function ended(s: State): boolean {
  if (s.finished.length === 0) return false;
  if (!s.rules.untilEnd) return true;
  return s.order.length - s.finished.length <= 1;
}

export default defineGame<State, Move, View>({
  setup(ctx) {
    if (ctx.players.length < 2 || ctx.players.length > 4) throw new Error("el ludo es de 2 a 4 jugadores");
    const order = seatOrder(ctx.players);
    const quadrant: Record<PlayerID, number> = {};
    const tokens: Record<PlayerID, number[]> = {};
    // Con 2 jugadores, enfrentados.
    order.forEach((p, i) => {
      quadrant[p] = order.length === 2 ? i * 2 : i;
      tokens[p] = [HOME, HOME, HOME, HOME];
    });
    const o = ctx.options;
    return {
      order, quadrant, tokens, turn: order[0]!, phase: "tirar", roll: null, sixes: 0, finished: [],
      rules: { threeSixes: o.tresSeis === undefined ? true : !!o.tresSeis, untilEnd: !!o.hastaElFinal },
      last: null, log: [],
    };
  },

  move(s, player, m, ctx) {
    if (!m || typeof m !== "object") return reject("jugada", "jugada inválida");
    if (s.phase === "fin") return reject("terminado", "la partida terminó");
    if (player !== s.turn) return reject("turno", "no es tu turno");

    if (m.type === "tirar") {
      if (s.phase !== "tirar") return reject("ya_tiro", "ya tiraste: mové una ficha");
      const roll = ctx.random.die(6);
      const sixes = roll === 6 ? s.sixes + 1 : 0;
      if (sixes === 3 && s.rules.threeSixes) {
        const text = "sacó tres 6 seguidos y pierde el turno";
        return accept(pass({ ...s, last: { player, roll, text }, log: addLog(s, `${player} ${text}`) }));
      }
      const can = movable(s, player, roll);
      if (can.length === 0) {
        const text = `sacó ${roll} y no puede mover`;
        const base = { ...s, last: { player, roll, text }, log: addLog(s, `${player} ${text}`) };
        // Con un 6 vuelve a tirar aunque no haya podido mover.
        if (roll === 6) return accept<State>({ ...base, phase: "tirar", roll: null, sixes });
        return accept(pass(base));
      }
      return accept<State>({ ...s, phase: "mover", roll, sixes, last: { player, roll, text: `sacó ${roll}` }, log: addLog(s, `${player} sacó ${roll}`) });
    }

    if (m.type === "mover") {
      if (s.phase !== "mover" || s.roll === null) return reject("falta_tirar", "primero tirá el dado");
      const i = m.token;
      if (typeof i !== "number" || i < 0 || i >= TOKENS || i % 1 !== 0) return reject("ficha", "ficha inválida");
      const from = s.tokens[player]![i]!;
      const to = target(from, s.roll);
      if (to === null) {
        return reject("no_puede", from === HOME ? "para salir hace falta un 6" : from >= GOAL ? "esa ficha ya llegó" : "con esa tirada te pasás de la meta");
      }
      const tokens: Record<PlayerID, number[]> = {};
      for (const p of s.order) tokens[p] = s.tokens[p]!.slice();
      tokens[player]![i] = to;
      let text = from === HOME ? "sacó una ficha" : to === GOAL ? "llegó a la meta con una ficha" : "movió";
      // Captura: en el recorrido, fuera de los seguros, las fichas rivales en ese casillero vuelven a casa.
      const abs = absolute(s.quadrant[player]!, to);
      let captured = 0;
      if (abs !== null && SAFE.indexOf(abs) < 0) {
        for (const p of s.order) {
          if (p === player) continue;
          tokens[p] = tokens[p]!.map((q) => {
            if (absolute(s.quadrant[p]!, q) === abs) {
              captured++;
              return HOME;
            }
            return q;
          });
        }
      }
      if (captured) text += captured > 1 ? ` y comió ${captured} fichas` : " y comió una ficha";
      let finished = s.finished;
      if (tokens[player]!.every((q) => q === GOAL)) {
        finished = finished.concat([player]);
        text += " ¡y terminó!";
      }
      let next: State = {
        ...s, tokens, finished, last: { player, roll: s.roll, text }, log: addLog(s, `${player} ${text}`),
      };
      if (ended(next)) return accept<State>({ ...next, phase: "fin", roll: null });
      // Con 6 vuelve a tirar (si no terminó); si no, pasa el turno.
      if (s.roll === 6 && finished.indexOf(player) < 0) next = { ...next, phase: "tirar", roll: null };
      else next = pass(next);
      return accept(next);
    }
    return reject("jugada", "jugada desconocida");
  },

  // En el ludo no hay información oculta.
  view(s) {
    return { ...s, movable: s.phase === "mover" && s.roll !== null ? movable(s, s.turn, s.roll) : [] };
  },

  status(s) {
    if (s.phase === "fin") {
      const progress = (p: PlayerID) => s.tokens[p]!.reduce((a, q) => a + (q === HOME ? 0 : q + 1), 0);
      const rest = s.order.filter(playing(s)).sort((a, b) => progress(b) - progress(a));
      const ranking: PlayerID[][] = s.finished.map((p) => [p]);
      for (const p of rest) {
        const prev = ranking[ranking.length - 1];
        if (prev && rest.indexOf(prev[0]!) >= 0 && progress(prev[0]!) === progress(p)) prev.push(p);
        else ranking.push([p]);
      }
      return { phase: "over", ranking, label: "Fin de la partida" };
    }
    return { phase: "playing", activePlayers: [s.turn], label: s.phase === "mover" ? `Sacó ${s.roll}: mover` : "Tirar el dado" };
  },
});
