const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

/** Cara de un dado, centrada en (0, 0) y de 60 de lado. Va dentro de un <svg>. */
export function DieFace({ n }: { n: number }) {
  return (
    <g>
      <rect x={-30} y={-26} width={60} height={60} rx={12} fill="#c9c2b2" />
      <rect x={-30} y={-30} width={60} height={60} rx={12} fill="#fffdf6" stroke="#4a4238" strokeWidth={2} />
      {PIPS[n]!.map(([x, y], i) => (
        <circle key={i} cx={x * 15} cy={y * 15} r={n === 1 ? 7.5 : 5.5} fill={n === 1 ? "#d32f2f" : "#2b2620"} />
      ))}
    </g>
  );
}

export function Die({ n }: { n: number }) {
  return (
    <svg viewBox="-33 -33 66 70" role="img" aria-label={`dado: ${n}`}>
      <DieFace n={n} />
    </svg>
  );
}
