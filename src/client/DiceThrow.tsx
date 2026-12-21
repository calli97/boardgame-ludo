// La mano que sacude el vaso y tira el dado. Todo en SVG: una escena de
// 400x400 sobre el tablero, con una sola línea de tiempo de DURATION segundos.
import { useEffect, useState } from "react";
import * as m from "motion/react-m";
import { DieFace } from "./Die.tsx";

const DURATION = 2.7;
/** Momento (0..1) en que el dado sale del vaso y en que queda quieto. */
const OUT = 0.41;
const REST = 0.68;
// Los giros son alrededor del (0, 0) de cada grupo, no del centro del dibujo.
const PIVOT = { transformBox: "view-box", originX: "0px", originY: "0px" } as const;

const SKIN = "#f2c29b";
const SKIN_LINE = "#a86f48";

/** Mano con vaso. El (0, 0) es el agarre; la boca del vaso mira hacia arriba. */
function CupHand({ sleeve }: { sleeve: string }) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M52 -22 L104 -26 L104 34 L52 28 Z" fill={SKIN} stroke={SKIN_LINE} strokeWidth={2.5} />
      <path d="M96 -36 L420 -56 L420 66 L96 44 Q90 4 96 -36 Z" fill={sleeve} stroke="#0006" strokeWidth={2.5} />
      <path d="M96 -36 Q90 4 96 44 L112 45 Q106 4 112 -37 Z" fill="#fff" stroke="#0004" strokeWidth={2} />
      <path d="M66 -30 Q20 -44 6 -20 L8 40 Q40 52 66 34 Z" fill={SKIN} stroke={SKIN_LINE} strokeWidth={2.5} />
      {/* vaso */}
      <path d="M-46 -62 L-34 58 Q0 70 34 58 L46 -62 Z" fill="#8a4b2a" stroke="#4b2614" strokeWidth={3} />
      <path d="M-46 -62 L-34 58 Q-24 62 -16 63 L-24 -56 Z" fill="#fff" opacity={0.14} />
      <path d="M-37 34 Q0 46 37 34" fill="none" stroke="#e0b15a" strokeWidth={4} />
      <ellipse cx={0} cy={-62} rx={46} ry={13} fill="#3a1c0e" stroke="#4b2614" strokeWidth={3} />
      <path d="M-46 -62 A46 13 0 0 0 46 -62" fill="none" stroke="#b06a3f" strokeWidth={4} />
      {/* dedos, por delante del vaso */}
      {[-26, -7, 12, 30].map((y, i) => (
        <rect key={y} x={-14 + Math.abs(i - 1) * 5} y={y} width={76 - Math.abs(i - 1) * 5} height={19} rx={9.5} fill={SKIN} stroke={SKIN_LINE} strokeWidth={2.5} />
      ))}
      <path d="M57 -22 L78 -22 L78 28 L57 40 Z" fill={SKIN} />
    </g>
  );
}

/** Cara que se ve: va cambiando mientras rueda y termina en la que salió. */
function useRollingFace(roll: number): number {
  const [n, setN] = useState((roll % 6) + 1);
  useEffect(() => {
    const spin = setInterval(() => setN((x) => (x % 6) + 1), 90);
    const stop = setTimeout(() => {
      clearInterval(spin);
      setN(roll);
    }, DURATION * (REST - 0.05) * 1000);
    return () => {
      clearInterval(spin);
      clearTimeout(stop);
    };
  }, [roll]);
  return n;
}

export function DiceThrow({ roll, name, color, onEnd }: { roll: number; name: string; color: string; onEnd: () => void }) {
  const face = useRollingFace(roll);
  const all = { duration: DURATION, ease: "easeInOut" as const };
  return (
    <m.div className="scene" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0] }} transition={{ duration: DURATION, times: [0, 0.06, 0.95, 1] }} onAnimationComplete={onEnd}>
      <svg viewBox="0 -50 400 400" aria-hidden="true">
        <m.ellipse
          cx={150} cy={238} rx={34} ry={8} fill="#0005"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25, delay: DURATION * (OUT + 0.04) }}
        />
        {/* dado: cae, pica dos veces y se frena */}
        <m.g
          style={PIVOT}
          initial={{ x: 222, y: 128, rotate: 0, opacity: 0, scale: 0.7 }}
          animate={{
            x: [222, 222, 192, 172, 158, 150, 150],
            y: [128, 128, 206, 160, 206, 188, 206],
            rotate: [0, 0, -190, -330, -470, -620, -720],
            opacity: [0, 1, 1, 1, 1, 1, 1],
            scale: [0.7, 0.8, 1, 1, 1, 1, 1],
          }}
          transition={{ duration: DURATION * (REST - OUT), delay: DURATION * OUT, times: [0, 0.02, 0.32, 0.5, 0.7, 0.85, 1], ease: "linear" }}
        >
          <DieFace n={face} />
        </m.g>
        {/* mano: entra, sacude, vuelca y se va */}
        <m.g
          style={PIVOT}
          initial={{ x: 520, y: 60, rotate: 0 }}
          animate={{
            x: [520, 270, 258, 282, 258, 282, 268, 272, 272, 560],
            y: [60, 130, 108, 142, 108, 142, 124, 104, 104, 10],
            rotate: [0, 0, -12, 10, -12, 10, 0, -112, -112, -60],
          }}
          transition={{ ...all, times: [0, 0.1, 0.16, 0.2, 0.24, 0.28, 0.33, OUT, 0.48, 0.63] }}
        >
          <CupHand sleeve={color} />
        </m.g>
        <m.g initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: DURATION * REST, duration: 0.2 }}>
          <text className="scene-text" x={200} y={284} textAnchor="middle">{name} sacó {roll}</text>
        </m.g>
      </svg>
    </m.div>
  );
}
